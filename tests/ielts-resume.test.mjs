import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

test("December 8 resume preserves history, notes and non-IELTS state", async () => {
  const source = (await readFile(new URL("../plan-data.js", import.meta.url), "utf8"))
    .replace("= buildPlan();", "= buildPlan(new Set(), false);")
    .replace("2026-12-19-weekend-v54", "2026-12-08-resume-v53");
  const current = { window: {} }, previous = { window: {} };
  vm.runInNewContext(source, current);
  vm.runInNewContext(source.replace('"2026-12-07": 0', '"2026-12-07": 2'), previous);
  const data = current.window.IELTS_PLANNER_DATA;
  const state = {
    planVersion: "2026-12-07-rest-v52",
    planRows: structuredClone(previous.window.IELTS_PLANNER_DATA.mainPlan),
    ieltsMoves: [], schedule: {}, savedSlots: {},
    planningTasks: [{ id: "advisor", dates: ["2027-01-05"] }],
    vocabularyCards: { history: [{ word: "test", starred: true }] },
    modulePlans: { experiment: "keep" },
  };
  const old = state.planRows.find((r) => r.date === "2026-12-07").trainingItems[0];
  old.note = "my notes";
  const full = state.planRows.find((r) => r.date === "2026-12-08").trainingItems[0];
  full.status = "已完成";
  const listening = state.planRows.find((r) => r.date === "2026-12-09").trainingItems[0];
  listening.status = "已完成";
  state.schedule["2026-12-07"] = { 8: { taskId: `2026-12-07:ielts:${old.id}` }, 15: { taskId: "research" } };
  state.savedSlots["2026-12-07"] = { 8: true, 15: true };
  state.ieltsMoves = [{ itemId: old.id }, { itemId: listening.id, to: "2026-12-09" }];
  const before = JSON.stringify(state.planRows.filter((r) => r.date < "2026-12-07"));
  const unrelated = JSON.stringify([state.planningTasks, state.vocabularyCards, state.modulePlans]);
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const body = app.slice(app.indexOf("  function migratePlanState("), app.indexOf("  function defaultPhdTracker("));
  const migrate = vm.runInNewContext(body + "; migratePlanState", { data, structuredClone });
  migrate(state);
  assert.equal(state.planVersion, "2026-12-08-resume-v53");
  assert.equal(JSON.stringify(state.planRows.filter((r) => r.date < "2026-12-07")), before);
  assert.equal(state.planRows.find((r) => r.date === "2026-12-07").trainingItems.length, 0);
  const resumed = state.planRows.find((r) => r.date === "2026-12-08");
  assert.deepEqual(Array.from(resumed.trainingItems, (t) => t.cambridge), ["C13T2", "C13T3"]);
  assert.equal(resumed.trainingItems[0].note, "my notes");
  assert.equal(state.planRows.find((r) => r.date === "2026-12-10").trainingItems[0].status, "已完成");
  assert.equal(state.planRows.find((r) => r.date === "2026-12-09").trainingItems[0].status, "已完成");
  assert.deepEqual(state.schedule["2026-12-07"], { 15: { taskId: "research" } });
  assert.deepEqual(state.savedSlots["2026-12-07"], { 15: true });
  assert.deepEqual(state.ieltsMoves.map((m) => m.itemId), [listening.id]);
  assert.equal(JSON.stringify([state.planningTasks, state.vocabularyCards, state.modulePlans]), unrelated);
  assert.equal(state.planRows.at(-1).date, "2027-01-07");
  const once = JSON.stringify(state);
  migrate(state);
  assert.equal(JSON.stringify(state), once);
});
