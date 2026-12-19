import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const context = { window: {} };
vm.runInNewContext(await readFile(new URL("../plan-data.js", import.meta.url), "utf8"), context);
const data = context.window.IELTS_PLANNER_DATA;
const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
const migration = app.slice(app.indexOf("  function migratePlanState("), app.indexOf("  function defaultPhdTracker("));
const migrate = vm.runInNewContext(migration + "; migratePlanState", { data, structuredClone });

function items(rows, date) {
  return Array.from(rows.find((r) => r.date === date).trainingItems);
}

test("weekend restart fits every remaining full test before the exam without changing rest days", () => {
  const { mainPlan, autoPlan, testBank } = data;
  assert.deepEqual(items(mainPlan, "2026-12-19").map((i) => i.cambridge), ["C13T2", "C13T3"]);
  assert.deepEqual(items(mainPlan, "2026-12-20").map((i) => i.kind), ["full", "review", "review"]);
  assert.equal(items(mainPlan, "2026-12-20")[0].cambridge, "C13T4");
  for (const date of ["2026-12-25", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-04"]) {
    assert.equal(items(mainPlan, date).length, 0, date);
  }
  for (const date of ["2026-12-26", "2026-12-27"]) {
    assert.deepEqual(items(mainPlan, date).map((i) => i.kind), ["review", "review"]);
  }
  assert.ok(mainPlan.every((row) => row.trainingItems.filter((i) => i.kind === "full").length <= 2));
  assert.equal(autoPlan.endDate, "2027-01-14");
  assert.equal(autoPlan.examDate, "2027-01-15");
  assert.equal(mainPlan.at(-1).trainingItems.at(-1).cambridge, "C21T4");
  assert.equal(testBank.remainingCodes.length, 0);
});

for (const version of ["2026-12-08-resume-v53", "2026-12-07-rest-v52"]) {
  test(`weekend migration from ${version} preserves explicit progress and unrelated data`, () => {
    const planRows = structuredClone(data.buildPriorPlan());
    const [done, pending] = items(planRows, "2026-12-08");
    done.status = "已完成";
    pending.note = "keep with the test";
    const listening = items(planRows, "2026-12-09")[0];
    listening.status = "已完成";
    const state = {
      planVersion: version, planRows, ieltsMoves: [],
      planningTasks: [{ id: "application-task" }],
      vocabularyCards: { keep: true }, modulePlans: { keep: true },
      schedule: { "2026-12-08": {
        8: { taskId: `2026-12-08:ielts:${done.id}` },
        9: { taskId: `2026-12-08:ielts:${pending.id}` },
        10: { taskId: "application-task" },
      } },
      savedSlots: { "2026-12-08": { 8: true, 9: true, 10: true } },
    };
    const preserved = JSON.stringify([state.planningTasks, state.vocabularyCards, state.modulePlans]);
    migrate(state);
    assert.equal(state.planVersion, data.planVersion);
    assert.deepEqual(items(state.planRows, "2026-12-08").map((i) => i.cambridge), ["C13T2"]);
    assert.equal(items(state.planRows, "2026-12-08")[0].status, "已完成");
    assert.equal(items(state.planRows, "2026-12-09")[0].status, "已完成");
    assert.deepEqual(items(state.planRows, "2026-12-19").map((i) => i.cambridge), ["C13T3", "C13T4"]);
    assert.equal(items(state.planRows, "2026-12-19")[0].note, "keep with the test");
    assert.equal(state.schedule["2026-12-08"][8].taskId, `2026-12-08:ielts:${done.id}`);
    assert.equal(state.schedule["2026-12-08"][9], undefined);
    assert.equal(state.schedule["2026-12-08"][10].taskId, "application-task");
    assert.deepEqual(state.savedSlots["2026-12-08"], { 8: true, 10: true });
    assert.equal(JSON.stringify([state.planningTasks, state.vocabularyCards, state.modulePlans]), preserved);
    const once = JSON.stringify(state);
    migrate(state);
    assert.equal(JSON.stringify(state), once);
  });
}
