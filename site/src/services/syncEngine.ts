import {
  CloudTransport,
  diff,
  type Change,
  type CloudSnapshot,
  type SyncMode,
} from "./cloudStore";
import { commitReplica, enqueue, readCache } from "./syncCache";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface SyncStatus {
  mode: SyncMode;
  state: "idle" | "syncing" | "offline" | "retry" | "storage";
  pending: number;
  realtime: boolean;
  requests: number;
  received: number;
  failures: number;
  lastSuccess?: string;
}
export const idleStatus: SyncStatus = {
  mode: "checking",
  state: "idle",
  pending: 0,
  realtime: false,
  requests: 0,
  received: 0,
  failures: 0,
};

export class SyncEngine {
  private controller = new AbortController();
  private transport: CloudTransport;
  private status = { ...idleStatus };
  private revision = 0;
  private writing = Promise.resolve();
  private unsaved: Change[] = [];
  private running?: Promise<boolean>;
  private again = false;
  private auto = true;
  private failures = 0;
  private timeout?: number;
  private poll?: number;
  private lastCheck = 0;
  private wasConnected = false;
  private unsubscribe?: () => void;
  private channel?: BroadcastChannel;

  constructor(
    private user: string,
    db: SupabaseClient,
    private initial: CloudSnapshot,
    private render: (view: CloudSnapshot) => void,
    private report: (status: SyncStatus) => void,
    private ensureSession?: () => Promise<void>,
  ) {
    this.transport = new CloudTransport(db, user, this.controller.signal);
  }

  private get closed() {
    return this.controller.signal.aborted;
  }
  private publish(patch: Partial<SyncStatus>) {
    if (this.closed) return;
    this.status = {
      ...this.status,
      mode: this.transport.mode,
      requests: this.transport.requests,
      received: this.transport.received,
      ...patch,
    };
    this.report(this.status);
  }

  async start() {
    try {
      const cached = await readCache(this.user, this.initial);
      if (this.closed) return;
      this.auto = cached.view.preferences?.autoSync ?? true;
      this.render(cached.view);
      this.publish({
        pending: cached.changes.length,
        lastSuccess: cached.base.lastSuccess,
      });
    } catch {
      if (this.closed) return;
      this.render(this.initial);
      this.publish({ state: "storage" });
    }
    const options = { signal: this.controller.signal };
    window.addEventListener(
      "online",
      () => {
        if (this.auto || this.status.pending || !this.lastCheck)
          this.schedule(50);
        else this.publish({ state: "idle" });
      },
      options,
    );
    window.addEventListener(
      "offline",
      () => this.publish({ state: "offline" }),
      options,
    );
    const resume = () => {
      if (
        document.visibilityState === "visible" &&
        (this.status.pending ||
          (this.auto && Date.now() - this.lastCheck > 30000))
      )
        this.schedule(350);
    };
    document.addEventListener("visibilitychange", resume, options);
    window.addEventListener("focus", resume, options);
    if (typeof BroadcastChannel !== "undefined") {
      try {
        this.channel = new BroadcastChannel("taskhub:" + this.user);
        this.channel.onmessage = () => {
          void this.refreshCache();
        };
      } catch {
        /* O armazenamento pode estar particionado pelo navegador. */
      }
    }
    this.poll = window.setInterval(() => {
      if (document.hidden || !navigator.onLine) return;
      if (this.status.realtime && this.transport.mode === "legacy") return;
      const interval = this.status.realtime ? 900000 : 120000;
      if (this.auto && Date.now() - this.lastCheck >= interval)
        this.schedule(1000);
    }, 60000);
    if (!navigator.onLine) this.publish({ state: "offline" });
    this.schedule(0);
  }

  private async refreshCache() {
    const revision = this.revision;
    try {
      const cache = await readCache(this.user, this.initial);
      if (this.closed || revision !== this.revision || this.unsaved.length)
        return;
      if (cache.changes.length && !this.running) this.schedule(1500);
      this.render(cache.view);
      this.enable(cache.view.preferences?.autoSync ?? true);
      this.publish({
        pending: cache.changes.length,
        lastSuccess: cache.base.lastSuccess,
      });
    } catch {
      this.publish({ state: "storage" });
    }
  }

  private enable(auto: boolean) {
    this.auto = auto;
    if (!auto) {
      this.unsubscribe?.();
      this.unsubscribe = undefined;
      this.publish({ realtime: false });
    } else if (!this.unsubscribe && this.transport.mode !== "checking") {
      this.unsubscribe = this.transport.subscribe(
        () => this.schedule(500),
        (connected) => {
          this.publish({ realtime: connected });
          // Cobre mudanças entre a leitura inicial e a assinatura do canal.
          if (
            connected &&
            (this.transport.mode === "incremental" ||
              this.wasConnected ||
              this.failures)
          )
            this.schedule(250);
          if (connected) this.wasConnected = true;
        },
      );
    }
  }

  save(before: CloudSnapshot, after: CloudSnapshot) {
    if (this.closed) return;
    const changes = diff(this.user, before, after);
    if (!changes.length) return;
    this.revision++;
    this.unsaved.push(...changes);
    this.publish({ pending: this.status.pending + changes.length });
    this.enable(after.preferences?.autoSync ?? true);
    void this.persist();
    this.schedule(260);
  }

  private persist() {
    this.writing = this.writing.then(async () => {
      if (!this.unsaved.length) return;
      const batch = this.unsaved.slice();
      try {
        await enqueue(this.user, batch);
        this.unsaved.splice(0, batch.length);
        if (!this.closed) this.channel?.postMessage("pending");
      } catch {
        this.publish({ state: "storage" });
      }
    });
    return this.writing;
  }

  private schedule(delay: number) {
    if (this.closed) return;
    window.clearTimeout(this.timeout);
    this.timeout = window.setTimeout(() => void this.sync(), delay);
  }

  sync(): Promise<boolean> {
    if (this.closed) return Promise.resolve(false);
    if (this.running) {
      this.again = true;
      return this.running;
    }
    window.clearTimeout(this.timeout);
    const run = async () => {
      if (this.closed) return false;
      try {
        await this.persist();
        if (this.unsaved.length) throw new Error("storage");
        if (!navigator.onLine) {
          this.publish({ state: "offline" });
          return false;
        }
        this.publish({ state: "syncing" });
        const epoch = this.revision;
        const cache = await readCache(this.user, this.initial);
        if (this.closed) return false;
        if (this.revision !== epoch) {
          this.again = true;
          return false;
        }
        await this.ensureSession?.();
        if (this.closed) return false;
        await this.transport.send(cache.changes);
        const replica = await this.transport.pull(cache.base);
        if (this.closed) return false;
        replica.lastSuccess = new Date().toISOString();
        const changed =
          cache.through !== 0 || cache.base.snapshot !== replica.snapshot;
        if (changed || !cache.base.lastSuccess)
          await commitReplica(this.user, replica, cache.through);
        if (this.closed) return false;
        this.failures = 0;
        this.lastCheck = Date.now();
        if (changed) this.channel?.postMessage("updated");
        if (this.revision === epoch) {
          if (changed) {
            const latest = await readCache(this.user, this.initial);
            if (this.closed) return false;
            if (this.revision !== epoch) {
              this.again = true;
              return false;
            }
            this.render(latest.view);
            this.enable(latest.view.preferences?.autoSync ?? true);
            this.publish({ pending: latest.changes.length });
          } else this.enable(this.auto);
          this.publish({ state: "idle", lastSuccess: replica.lastSuccess });
        } else this.again = true;
        return !this.status.pending && this.revision === epoch;
      } catch (error) {
        if (this.closed) return false;
        this.failures++;
        const storage =
          this.unsaved.length > 0 ||
          (error instanceof DOMException && error.name !== "AbortError");
        this.publish({
          state: storage ? "storage" : navigator.onLine ? "retry" : "offline",
          failures: this.status.failures + 1,
        });
        this.schedule(
          Math.min(120000, 2000 * 2 ** Math.min(6, this.failures - 1)) +
            Math.random() * 900,
        );
        return false;
      }
    };
    const locked = async () => {
      if (!navigator.locks) return run();
      try {
        return await navigator.locks.request("taskhub:" + this.user, run);
      } catch {
        // Algumas WebViews restringem Web Locks mesmo com IndexedDB ativo.
        return run();
      }
    };
    this.running = locked().finally(() => {
      this.running = undefined;
      if (this.again) {
        this.again = false;
        this.schedule(400);
      }
    });
    return this.running;
  }

  stop() {
    this.controller.abort();
    this.channel?.close();
    this.unsubscribe?.();
    window.clearInterval(this.poll);
    window.clearTimeout(this.timeout);
  }
}
