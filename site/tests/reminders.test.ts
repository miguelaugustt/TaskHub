import { test } from "node:test";
import assert from "node:assert/strict";
import type { Task } from "../src/types";
import {
  activeReminder,
  reminderTime,
  reminderMinutes,
} from "../src/utils/reminders";
import { diff, overlay, type CloudSnapshot } from "../src/services/cloudStore";

const task: Task = {
  id: "t1",
  title: "Reunião",
  createdAt: "2026-12-20",
  dueDate: "2027-01-01",
  dueTime: "00:10",
  priority: "media",
  status: "pendente",
  category: "Trabalho",
};
const timed = { ...task, reminder: reminderTime(task, 30) };

test("o lembrete usa a hora local e atravessa a virada do ano", () => {
  assert.equal(
    activeReminder(timed)?.when,
    new Date(2026, 11, 31, 23, 40).getTime(),
  );
  assert.equal(reminderMinutes(timed), 30);
  assert.equal(
    reminderTime({ ...timed, dueTime: "12:00" }, reminderMinutes(timed)),
    new Date(2027, 0, 1, 11, 30).toISOString(),
  );
});

test("sem data, hora ou antecedência e em tarefas encerradas não há alarme", () => {
  assert.equal(reminderTime({ dueDate: task.dueDate }, 5), undefined);
  assert.equal(reminderTime({ dueTime: task.dueTime }, 5), undefined);
  assert.equal(reminderTime(task, 0), undefined);
  assert.equal(activeReminder(task), null);
  assert.equal(activeReminder({ ...timed, reminder: "inválido" }), null);
  assert.equal(activeReminder({ ...timed, status: "cancelada" }), null);
  assert.equal(activeReminder({ ...timed, status: "concluida" }), null);
});

test("a fila offline preserva o aviso e envia null ao removê-lo", () => {
  const before: CloudSnapshot = {
    tasks: [task],
    devices: [],
    automations: [],
    preferences: null,
    syncHistory: [],
  };
  const after = { ...before, tasks: [timed] };
  const add = diff("u", before, after);
  assert.equal(overlay("u", before, add).tasks[0].reminder, timed.reminder);
  const remove = diff("u", after, before);
  assert.deepEqual(remove[0].fields, { reminder: null });
  assert.equal(overlay("u", after, remove).tasks[0].reminder, undefined);
});
