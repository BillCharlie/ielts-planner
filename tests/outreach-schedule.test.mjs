import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
const scheduling = app.slice(app.indexOf("  const FRANCE_APPLICATIONS"), app.indexOf("  const GATE_GANTT_MONTHS"));
const migration = app.slice(app.indexOf("  function migrateOutreachGroups"), app.indexOf("  function normalizeVocabularyCards"));
const context = vm.createContext({ window: {}, structuredClone });
vm.runInContext(await readFile(new URL("../planning-tasks.js", import.meta.url), "utf8"), context);
const api = vm.runInContext(scheduling + migration + `
  const ROADMAP_MONTHS = [];
  const PHD_ADVISOR_SEEDS = [];
  ({ roster: ACTIVE_OUTREACH, tasks: APPLICATION_MILESTONES, sendId, migrateOutreachGroups });
`, context);

test("approved mail dates, travel pause, early Taiwan contact and separate Chalmers submission", () => {
  const expected = {
    "2026-12-10": ["Martin Kuball", "Andrzej Taube"],
    "2026-12-13": ["Kevin J. Chen", "Yi Zhang"],
    "2026-12-16": ["Charlotte Le Royer", "Frédéric Morancho"],
    "2026-12-19": ["Farid Medjdoub", "Frédéric Richardeau"],
    "2026-12-22": ["Matteo Meneghini", "Edward Wasige"],
    "2027-01-05": ["黄敬源", "吴添立"],
    "2027-01-06": ["李义明", "吴肇欣"],
    "2027-01-07": ["Niklas Rorsman"],
    "2027-01-10": ["Ray Hueting", "Samaneh Sharbati"],
    "2027-01-13": ["Xavier Perpiñà", "Enrique Maset"],
  };
  assert.equal(api.roster.length, Object.values(expected).flat().length);
  for (const [date, names] of Object.entries(expected)) {
    const rows = api.roster.filter((row) => row.date === date);
    assert.equal(rows.length, names.length, date);
    for (const name of names) assert.ok(rows.some((row) => row.who.startsWith(name)), name);
  }
  for (const task of api.tasks.filter((t) => t.id.startsWith("outreach-prep:"))) {
    if (task.date >= "2026-12-25" && task.date <= "2027-01-04") {
      assert.ok(["2026-12-28", "2026-12-29", "2026-12-30"].includes(task.date), task.date);
    }
  }
  const submission = api.tasks.find((t) => t.id === "eu:chalmers-fr3-submit-v1");
  assert.equal(submission.date, "2027-01-05");
  assert.match(submission.text, /Christian Fager/);
  const meetings = api.tasks.find((t) => t.id === "tw:meeting-window-v1");
  assert.equal(meetings.dates[0], "2027-01-13");
  assert.equal(meetings.dates.at(-1), "2027-01-20");
});

test("version 1 migration moves unfinished tasks only and is stable after reload", () => {
  const row = api.roster.find((r) => r.advisors[0] === "tw-adv-nthu-kywong");
  const send = api.sendId(row);
  const prep = `outreach-prep:${row.advisors[0]}:1`;
  const deletedRow = api.roster.find((r) => r.advisors[0] === "eu-adv-nl-ray-hueting");
  const deleted = api.sendId(deletedRow);
  const doneRow = api.roster.find((r) => r.advisors[0] === "eu-adv-pl-andrzej-taube");
  const doneId = api.sendId(doneRow);
  const task = (id, date, done = false) => ({ id, dates: [date], text: "old", module: "application", done, note: "keep" });
  const state = {
    outreachPlanVersion: 1,
    planningTasks: [task(send, "2027-02-08"), task(prep, "2027-02-07"), task(doneId, "2026-12-08", true), task("custom", "2026-12-28")],
    seededMilestones: [send, prep, doneId, deleted],
    phdTracker: { regions: [] },
    schedule: { "2027-02-08": { 8: { taskId: `2027-02-08:planning:${send}` }, 9: { taskId: "ielts-keep" } } },
    savedSlots: { "2027-02-08": { 8: true, 9: true } },
    vocabularyCards: { keep: [{ word: "preserved" }] },
    planRows: [{ id: "ielts-keep", status: "done" }],
  };
  const unrelated = JSON.stringify([state.planRows, state.vocabularyCards]);
  api.migrateOutreachGroups(state);
  context.PlanningTasks.seedMilestones(state, api.tasks);
  assert.equal(state.outreachPlanVersion, 2);
  assert.deepEqual(Array.from(state.planningTasks.find((t) => t.id === send).dates), ["2027-01-05"]);
  assert.deepEqual(Array.from(state.planningTasks.find((t) => t.id === prep).dates), ["2026-12-28"]);
  assert.deepEqual(Array.from(state.planningTasks.find((t) => t.id === doneId).dates), ["2026-12-08"]);
  assert.equal(state.planningTasks.some((t) => t.id === deleted), false);
  assert.equal(state.schedule["2027-02-08"][8], undefined);
  assert.equal(state.savedSlots["2027-02-08"][8], undefined);
  assert.equal(state.schedule["2027-02-08"][9].taskId, "ielts-keep");
  assert.equal(state.savedSlots["2027-02-08"][9], true);
  assert.equal(state.planningTasks.find((t) => t.id === send).note, "keep");
  assert.equal(JSON.stringify([state.planRows, state.vocabularyCards]), unrelated);
  assert.equal(new Set(state.planningTasks.map((t) => t.id)).size, state.planningTasks.length);
  const once = JSON.stringify(state);
  api.migrateOutreachGroups(state);
  context.PlanningTasks.seedMilestones(state, api.tasks);
  assert.equal(JSON.stringify(state), once);
});
