import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

test("PostgreSQL local: políticas por conta, histórico limitado e cascata", async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  const a = "00000000-0000-4000-8000-000000000001",
    b = "00000000-0000-4000-8000-000000000002";
  try {
    await db.exec(`create role authenticated; create role anon;
    create schema auth; grant usage on schema auth to authenticated;
    create table auth.users(id uuid primary key, email text,raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as
      $$select current_setting('request.jwt.claim.sub',true)::uuid$$;
    alter default privileges in schema public grant select,insert,update,delete on tables to authenticated;
    create publication supabase_realtime;`);
    const script = (file: string) =>
      readFile(new URL("../../supabase/" + file, import.meta.url), "utf8");
    await db.exec(await script("schema.sql"));
    const migrate = await script("migrations/20261215_incremental_sync.sql");
    await db.exec(migrate);
    await db.exec(migrate);
    await db.exec(await script("usage.sql"));
    await db.exec(
      `insert into auth.users(id) values ('${a}'),('${b}'); set role authenticated;`,
    );
    for (const [i, user] of [a, b].entries()) {
      await db.exec(`set request.jwt.claim.sub='${user}';
        insert into tasks (id,user_id,title) values('task${i}',auth.uid(),'teste');
        insert into automations (id,user_id,name,file_path) values('auto${i}',auth.uid(),'teste','teste');
        insert into devices (id,user_id,name) values('device${i}',auth.uid(),'teste');
        insert into sync_logs (id,user_id) values('log${i}',auth.uid());`);
    }
    for (const table of [
      "tasks",
      "automations",
      "devices",
      "user_preferences",
      "sync_logs",
      "profiles",
      "taskhub_changes",
    ]) {
      const key = table === "profiles" ? "id" : "user_id";
      const result = await db.query(
        `select distinct ${key} as owner from ${table}`,
      );
      assert.deepEqual(result.rows, [{ owner: b }]);
    }
    await assert.rejects(
      db.exec(
        `insert into tasks (id,user_id,title) values ('x','${a}','teste')`,
      ),
      /row-level security/i,
    );
    await assert.rejects(
      db.exec("delete from taskhub_changes"),
      /permission denied/i,
    );
    assert.equal(
      (
        await db.query(
          "update tasks set title='outra conta' where id='task0' returning id",
        )
      ).rows.length,
      0,
    );
    assert.equal(
      (await db.query("delete from tasks where id='task0' returning id")).rows
        .length,
      0,
    );
    await db.exec(
      "insert into tasks(id,user_id,title) select 'p'||i,auth.uid(),'t' from generate_series(1,350) i; delete from tasks where id='task1'",
    );
    const feed = await db.query<{ revision: number; record_id: string }>(
      "select * from taskhub_changes order by revision",
    );
    assert.ok(feed.rows.length >= 256 && feed.rows.length < 320);
    assert.equal(feed.rows.at(-1)?.record_id, "task1");
    assert.equal(
      Number(feed.rows.at(-1)?.revision) - Number(feed.rows[0].revision) + 1,
      feed.rows.length,
    );
    await db.exec("select delete_account(); reset role");
    assert.deepEqual(
      (await db.query("select distinct user_id from taskhub_changes")).rows,
      [{ user_id: a }],
    );
  } finally {
    await db.close();
  }
});
