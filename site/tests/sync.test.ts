import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import {
  CloudTransport,
  diff,
  overlay,
  type CloudSnapshot,
} from "../src/services/cloudStore";
import {
  readCache,
  enqueue,
  commitReplica,
  forgetAccount,
} from "../src/services/syncCache";
import { SyncEngine } from "../src/services/syncEngine";
const empty: CloudSnapshot = {
  tasks: [],
  automations: [],
  devices: [],
  preferences: null,
  syncHistory: [],
};
const first: CloudSnapshot = {
  ...empty,
  tasks: [
    {
      id: "a",
      title: "Uma",
      status: "pendente",
      priority: "alta",
      category: "Pessoal",
      createdAt: "2026-01-01",
    },
  ],
};
const edited: CloudSnapshot = {
  ...first,
  tasks: [{ ...first.tasks[0], title: "Outra" }],
};
test("fila persistente por usuário e confirmação parcial durante edição", async () => {
  await enqueue("a", diff("a", empty, first));
  const before = await readCache("a", empty);
  assert.equal(before.view.tasks[0].title, "Uma");
  await enqueue("a", diff("a", first, edited));
  await enqueue("b", diff("b", empty, first));
  await commitReplica("a", { snapshot: first, cursor: 7 }, before.through);
  const cached = await readCache("a", empty);
  assert.equal(cached.base.cursor, 7);
  assert.equal(cached.view.tasks[0].title, "Outra");
  assert.deepEqual(cached.changes[0].fields, { title: "Outra" });
  assert.equal((await readCache("b", empty)).view.tasks[0].title, "Uma");
  await enqueue("a", diff("a", edited, empty));
  assert.equal((await readCache("a", empty)).view.tasks.length, 0);
  await forgetAccount("a");
  assert.equal((await readCache("a", empty)).changes.length, 0);
  assert.equal((await readCache("b", empty)).changes.length, 1);
});
test("edição preserva outros campos e não recria tarefa removida", () => {
  const changes = diff("a", first, edited);
  const other = {
    ...first,
    tasks: [{ ...first.tasks[0], notes: "Outro dispositivo" }],
  };
  assert.equal(
    overlay("a", other, changes).tasks[0].notes,
    "Outro dispositivo",
  );
  assert.equal(overlay("a", empty, changes).tasks.length, 0);
});

function fixture(total = 0) {
  const tasks = Array.from({ length: total }, (_, i) => ({
    id: String(i).padStart(5, "0"),
    title: "Task " + i,
    user_id: "u",
    created_at: "2026-01-01",
    description: "x".repeat(120),
  }));
  const events: { collection: string; record_id: string; revision: number }[] =
    [];
  const calls: string[] = [];
  const state = { legacy: false, fail: false };
  const db = createClient("https://test.invalid", "fake", {
    auth: {
      storageKey: crypto.randomUUID(),
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: async (input, init) => {
        const url = new URL(String(input)),
          table = url.pathname.split("/").at(-1)!;
        const query = url.searchParams;
        calls.push(table);
        if (init?.method === "POST") {
          if (state.fail)
            return Response.json(
              { code: "42501", message: "Falha simulada" },
              { status: 403 },
            );
          if (table === "tasks") {
            const row = JSON.parse(String(init.body));
            if (!tasks.some((t) => t.id === row.id)) tasks.push(row);
          }
          return new Response(null, { status: 201 });
        }
        assert.equal(query.get("user_id"), "eq.u");
        if (table === "taskhub_changes") {
          if (state.legacy)
            return Response.json(
              { code: "PGRST205", message: "missing" },
              { status: 404 },
            );
          if (!query.has("revision")) return Response.json(events.slice(-1));
          return Response.json(
            events
              .filter(
                (e) => e.revision > Number(query.get("revision")!.slice(3)),
              )
              .slice(0, 100),
          );
        }
        if (table === "tasks") {
          const filters = query.getAll("id");
          return Response.json(
            tasks
              .filter((t) =>
                filters.every((f) =>
                  f.startsWith("gt.") ? t.id > f.slice(3) : f.includes(t.id),
                ),
              )
              .slice(0, 100),
          );
        }
        return Response.json([]);
      },
    },
  });
  return {
    tasks,
    events,
    calls,
    state,
    db,
    transport: new CloudTransport(db, "u", new AbortController().signal),
  };
}
test("1.205 tarefas, leitura vazia, alteração, exclusão e recuperação de lacuna", async () => {
  const { tasks, events, calls, transport } = fixture(1205);
  let base = await transport.pull({ snapshot: empty, cursor: null });
  assert.equal(base.snapshot.tasks.length, 1205);
  const initial = transport.received;
  calls.length = 0;
  base = await transport.pull(base);
  assert.deepEqual(calls, ["taskhub_changes"]);
  assert.equal(transport.received - initial, 2);
  tasks[0].title = "Novo";
  events.push({ collection: "tasks", record_id: tasks[0].id, revision: 1 });
  base = await transport.pull(base);
  assert.equal(
    base.snapshot.tasks.find((t) => t.id === "00000")?.title,
    "Novo",
  );
  console.log(
    "JSON em bytes, carga inicial / sem alteração / edição",
    initial,
    2,
    transport.received - initial - 2,
  );
  const removed = tasks.shift()!;
  events.push({ collection: "tasks", record_id: removed.id, revision: 2 });
  base = await transport.pull(base);
  assert.equal(base.snapshot.tasks.length, 1204);
  tasks[0].title = "Recuperada";
  events.push({ collection: "tasks", record_id: "00001", revision: 300 });
  base = await transport.pull(base);
  assert.equal(base.cursor, 300);
  assert.equal(base.snapshot.tasks[0].title, "Recuperada");
});
test("modo compatível usa paginação sem a tabela nova", async () => {
  const { transport, state } = fixture(215);
  state.legacy = true;
  assert.equal(
    (await transport.pull({ snapshot: empty, cursor: null })).snapshot.tasks
      .length,
    215,
  );
  assert.equal(transport.mode, "legacy");
});
test("sem internet, reinício, erro do servidor e reenvio após reconectar", async () => {
  Object.defineProperty(globalThis, "window", {
    value: Object.assign(new EventTarget(), {
      setTimeout,
      clearTimeout,
      setInterval,
      clearInterval,
    }),
  });
  Object.defineProperty(globalThis, "document", { value: new EventTarget() });
  Object.defineProperty(navigator, "onLine", {
    value: false,
    configurable: true,
  });
  const { db, state } = fixture();
  state.legacy = true;
  db.channel = () =>
    ({
      on() {
        return this;
      },
      subscribe() {
        return this;
      },
    }) as never;
  db.removeChannel = async () => "ok";
  let view = empty;
  let authenticated = false;
  const start = async () => {
    const session = new SyncEngine(
      "u",
      db,
      empty,
      (s) => {
        view = s;
      },
      () => {},
      async () => {
        if (!authenticated) throw new Error("Sessão não renovada");
      },
    );
    await session.start();
    return session;
  };
  let session = await start();
  try {
    session.save(empty, first);
    assert.equal(await session.sync(), false);
    session.stop();
    session = await start();
    assert.equal(view.tasks[0].title, "Uma");
    Object.defineProperty(navigator, "onLine", { value: true });
    assert.equal(await session.sync(), false);
    assert.equal((await readCache("u", empty)).changes.length, 1);
    authenticated = true;
    state.fail = true;
    assert.equal(await session.sync(), false);
    assert.equal((await readCache("u", empty)).changes.length, 1);
    state.fail = false;
    assert.equal(await session.sync(), true);
    const cached = await readCache("u", empty);
    assert.equal(cached.changes.length, 0);
    assert.equal(cached.view.tasks.length, 1);
  } finally {
    session.stop();
  }
});

test("Realtime filtra por conta e encerra a inscrição nos dois modos", () => {
  for (const mode of ["incremental", "legacy"] as const) {
    let removed = false;
    let changes = 0;
    const connections: boolean[] = [];
    const channel = {
      on(kind: string, options: object, notify: () => void) {
        assert.equal(kind, "postgres_changes");
        assert.deepEqual(options, {
          schema: "public",
          event: mode === "incremental" ? "INSERT" : "*",
          table: mode === "incremental" ? "taskhub_changes" : "user_preferences",
          filter: "user_id=eq.alice",
        });
        notify();
        return channel;
      },
      subscribe(report: (state: string) => void) {
        report("SUBSCRIBED");
        report("CHANNEL_ERROR");
        return channel;
      },
    };
    const client = {
      channel: () => channel,
      removeChannel(value: unknown) {
        assert.equal(value, channel);
        removed = true;
      },
    } as unknown as ReturnType<typeof createClient>;
    const transport = new CloudTransport(client, "alice", new AbortController().signal);
    transport.mode = mode;
    const stop = transport.subscribe(
      () => changes++,
      (connected) => connections.push(connected),
    );
    assert.deepEqual(connections, [true, false]);
    assert.equal(changes, 1);
    stop();
    assert.equal(removed, true);
  }
});
