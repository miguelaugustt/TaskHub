import { openDB, type DBSchema } from "idb";
import {
  overlay,
  type Replica,
  type Change,
  type CloudSnapshot,
} from "./cloudStore";

interface Batch {
  user: string;
  changes: Change[];
  key?: number;
}
interface Cache extends DBSchema {
  replica: { key: string; value: Replica };
  outbox: { key: number; value: Batch; indexes: { user: string } };
}

let storage: ReturnType<typeof openDB<Cache>> | undefined;
function open() {
  return (storage ??= openDB<Cache>("taskhub-sync", 1, {
    upgrade(db) {
      db.createObjectStore("replica");
      db.createObjectStore("outbox", {
        keyPath: "key",
        autoIncrement: true,
      }).createIndex("user", "user");
    },
  }));
}

export async function enqueue(user: string, changes: Change[]) {
  const db = await open();
  await db.add("outbox", { user, changes });
}

export async function readCache(user: string, initial: CloudSnapshot) {
  const db = await open();
  const tx = db.transaction(["replica", "outbox"]);
  const [saved, batches] = await Promise.all([
    tx.objectStore("replica").get(user),
    tx.objectStore("outbox").index("user").getAll(user),
  ]);
  await tx.done;
  const base = saved ?? { snapshot: initial, cursor: null };
  const changes = batches.flatMap((b) => b.changes);
  return {
    base,
    changes,
    through: batches.at(-1)?.key ?? 0,
    view: overlay(user, base.snapshot, changes),
  };
}

// A confirmação e a nova posição no histórico são uma única transação.
// Uma edição feita durante o download permanece na fila.
export async function commitReplica(
  user: string,
  replica: Replica,
  through: number,
) {
  const db = await open();
  const tx = db.transaction(["replica", "outbox"], "readwrite");
  const outbox = tx.objectStore("outbox");
  await tx.objectStore("replica").put(replica, user);
  if (through) {
    for (const key of await outbox.index("user").getAllKeys(user)) {
      if (key <= through) await outbox.delete(key);
    }
  }
  await tx.done;
}

export async function forgetAccount(user: string) {
  const db = await open();
  const tx = db.transaction(["replica", "outbox"], "readwrite");
  await tx.objectStore("replica").delete(user);
  const outbox = tx.objectStore("outbox");
  for (const key of await outbox.index("user").getAllKeys(user))
    await outbox.delete(key);
  await tx.done;
}
