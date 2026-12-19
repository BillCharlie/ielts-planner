import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

async function previousPlan() {
  const source = await readFile(new URL("../plan-data.js", import.meta.url), "utf8");
  const context = { window: {} };
  vm.runInNewContext(source, context);
  const data = context.window.IELTS_PLANNER_DATA;
  return { ...data, planVersion: "2026-12-08-resume-v53", mainPlan: data.buildPriorPlan() };
}

test("continues IELTS from November 29 with staged weekday pacing and holiday exceptions", async () => {
  const data = await previousPlan();
  assert.equal(data.planVersion, "2026-12-08-resume-v53");
  assert.equal(data.recordStartDate, "2026-11-29");
  assert.equal(data.resetFromDate, "2026-11-30");
  assert.equal(data.mainPlan[0].date, "2026-11-29");
  assert.equal(data.mainPlan.at(-1).date, "2027-01-07");
  assert.equal(data.mainPlan.at(-1).trainingItems.at(-1).cambridge, "C21T4");
  assert.equal(data.autoPlan.examDate, "2027-01-15");
  assert.equal(data.autoPlan.routineStartDate, "2026-10-27", "研究阶段不应跟着 IELTS 重置");
  assert.deepEqual(Array.from(data.autoPlan.weeklyPaperCounts), [2, 1, 1, 0, 1, 2, 2]);
  assert.equal(data.autoPlan.fullPaceStartDate, "2026-12-21");
  assert.deepEqual(Array.from(data.autoPlan.fullPaceWeeklyPaperCounts), [2, 2, 2, 1, 2, 2, 2]);
  assert.ok(data.mainPlan.at(-1).date < data.autoPlan.examDate);
  assert.equal(data.mainPlan.every((row) => row.trainingItems.filter((item) => item.kind === "full").length <= 2), true);
  assert.equal(data.autoPlan.minDailyPapers, 0);
  assert.equal(data.autoPlan.maxDailyPapers, 2);
  const excluded = Array.from({ length: 8 }, (_, index) => `C${9 + Math.floor(index / 4)}T${index % 4 + 1}`);
  const expectedCodes = Array.from({ length: 52 }, (_, index) => `C${9 + Math.floor(index / 4)}T${index % 4 + 1}`)
    .filter((code) => !excluded.includes(code));
  assert.equal(expectedCodes.length, 44);
  const papers = Array.from(data.mainPlan).flatMap((row) => Array.from(row.trainingItems));
  assert.deepEqual(papers.filter((item) => item.kind === "full").map((item) => item.cambridge), expectedCodes);
  const catchUp = data.mainPlan.find((row) => row.date === "2026-12-06");
  assert.deepEqual(Array.from(catchUp.trainingItems, (item) => item.cambridge), ["C11T3", "C11T4", "C12T3", "C12T4", "C13T1"]);
  assert.ok(catchUp.trainingItems.every((item) => item.kind === "mixed" && !item.optional && !item.module.includes("阅读")));
  assert.match(catchUp.ieltsModule, /12小时35分钟/);
  assert.deepEqual(Array.from(catchUp.trainingItems.filter((item) => item.module.includes("听力")), (item) => item.cambridge), ["C11T3", "C12T4"]);
  assert.equal(data.testBank.scheduledSlots, papers.length);
  assert.equal(data.testBank.scheduled, 44);
  assert.equal(data.testBank.total, 44);
  assert.equal(data.testBank.remainingCodes.length, 0);
  assert.deepEqual(Array.from(data.testBank.excludedCodes), excluded);
  assert.equal(papers.some((item) => excluded.includes(item.cambridge)), false, "已做过的真题不可再被排入");

  const byDate = new Map(data.mainPlan.map((row) => [row.date, row]));
  for (const [day, parts] of [["09", [["C11T4", "Part 1–4"], ["C12T3", "Part 1–2"]]], ["16", [["C12T3", "Part 3–4"], ["C13T1", "Part 1–4"]]]]) {
    const items = byDate.get("2026-12-" + day).trainingItems;
    assert.deepEqual(Array.from(items, (i) => [i.cambridge, i.label.match(/Part \d–\d/)[0]]), parts);
    assert.equal(items.reduce((sum, i) => sum + i.durationMinutes, 0), 120);
  }
  for (const day of ["13", "20", "26", "27"]) {
    const items = byDate.get("2026-12-" + day).trainingItems;
    assert.deepEqual(Array.from(items.filter((i) => i.kind === "review"), (i) => i.title), ["作文笔记整理背诵", "GPT口语整理复习"]);
    assert.equal(items.filter((i) => i.kind === "full").length, Number(day < "26"));
  }
  for (const [date, expected] of [
    ["2026-11-29", [["C11T1", null]]],
    ["2026-11-30", [["C11T2", null]]],
    ["2026-12-01", [["C11T3", null], ["C11T4", null]]],
    ["2026-12-02", [["C12T1", null]]],
    ["2026-12-03", []],
    ["2026-12-04", [["C12T2", null], ["C12T3", null]]],
    ["2026-12-07", []],
    ["2026-12-08", [["C13T2", null], ["C13T3", null]]],
    ["2026-12-10", [["C13T4", null]]],
    ["2026-12-15", [["C15T3", null]]],
    ["2026-12-21", [["C17T2", null], ["C17T3", null]]],
    ["2026-12-25", []],
    ["2026-12-28", [["C19T1", null], ["C19T2", null]]],
    ["2026-12-29", [["C19T3", null], ["C19T4", null]]],
    ["2026-12-30", [["C20T1", null], ["C20T2", null]]],
    ["2026-12-31", []],
    ["2027-01-01", []],
    ["2027-01-02", []],
    ["2027-01-03", [["C20T3", null]]],
    ["2027-01-04", []],
    ["2027-01-05", [["C20T4", null], ["C21T1", null]]],
    ["2027-01-06", [["C21T2", null]]],
    ["2027-01-07", [["C21T3", null], ["C21T4", null]]],
  ]) {
    const row = byDate.get(date);
    assert.deepEqual(Array.from(row.trainingItems, (item) => [item.cambridge, item.preferredHour]), expected, date);
    if (expected.length) assert.match(row.limits, /预留(?:4|8)小时/, date);
    else assert.match(row.limits, /当日不排 IELTS/, date);
  }

  assert.deepEqual(
    Object.fromEntries(Object.entries(data.autoPlan.dailyPaperCounts)),
    {
      "2026-11-29": 1, "2026-11-30": 1,
      "2026-12-01": 2, "2026-12-02": 1, "2026-12-03": 0,
      "2026-12-06": 0, "2026-12-07": 0, "2026-12-08": 2,
      "2026-12-13": 1, "2026-12-20": 1, "2026-12-25": 0, "2026-12-26": 0, "2026-12-27": 0, "2026-12-30": 2,
      "2026-12-31": 0, "2027-01-01": 0, "2027-01-02": 0, "2027-01-03": 1, "2027-01-04": 0,
    },
  );

  // 旅行历史保留在元数据中，但新计划从旅行结束后才开始。
  assert.deepEqual(
    { s: data.autoPlan.travelPeriod.startDate, e: data.autoPlan.travelPeriod.endDate },
    { s: "2026-11-10", e: "2026-11-14" },
  );
  assert.equal(data.mainPlan.some((row) => row.dayType === "旅行"), false);

  for (const row of data.mainPlan) {
    const weekday = new Date(`${row.date}T00:00:00Z`).getUTCDay();
    const weeklyCounts = row.date >= data.autoPlan.fullPaceStartDate
      ? data.autoPlan.fullPaceWeeklyPaperCounts
      : data.autoPlan.weeklyPaperCounts;
    const configured = data.autoPlan.dailyPaperCounts[row.date] ?? weeklyCounts[weekday];
    if (row !== data.mainPlan.at(-1)) assert.equal(row.trainingItems.filter((item) => item.kind === "full").length, configured, row.date);
    else assert.ok(row.trainingItems.length <= configured, `${row.date} 题库见底后不可超排`);
    const expectedHours = data.autoPlan.dailyPreferredHours[row.date]
      || Array(row.trainingItems.length).fill(null);
    assert.deepEqual(
      Array.from(row.trainingItems, (item) => item.preferredHour),
      Array.from(expectedHours),
      row.date,
    );
    if (weekday === 3) {
      assert.equal(row.projectType, "学务", row.date);
      assert.match(row.projectPlan, /中午坐车回中央/);
      assert.match(row.projectPlan, configured ? new RegExp("IELTS " + configured + "份（任意时段）") : row.trainingItems.length ? /仅听力/ : /当日不排 IELTS/);
    }
    if ([2, 5].includes(weekday)) assert.equal(row.projectType, "");
    if ([1, 4, 6, 0].includes(weekday)) {
      assert.equal(row.projectType, "实验专案");
      assert.ok(data.projectCatalog.some((item) => item.id === row.projectItemId));
      assert.match(row.projectPlan,
        row === catchUp ? /5份补练/ : configured >= 2 ? /IELTS 2份/ : configured === 1 ? /IELTS 1份/ : row.trainingItems.length ? /仅作文与口语复习/ : /当日不排 IELTS/,
        row.date);
    }
  }
  for (const item of papers) {
    if (item.kind === "full" || item.kind === "mixed") {
      assert.equal(item.durationMinutes, item.kind === "full" ? 235 : item.module.includes("听力") ? 175 : 135);
      assert.match(item.module, /整理60分钟/);
    }
    assert.equal(item.blockHours, Math.ceil(item.durationMinutes / 60));
    if (Number.isInteger(item.preferredHour)) {
      assert.doesNotMatch(item.module, /任意时段/);
    } else if (item.preferredPeriod) {
      assert.match(item.label, new RegExp(item.preferredPeriod));
      assert.match(item.module, new RegExp(`^${item.preferredPeriod}`));
    } else {
      assert.match(item.label, /任意时段/);
      assert.match(item.module, /^任意时段/);
    }
  }
  assert.equal(data.mainPlan.some((row) => row.projectPhase === "EBeam Fin 实验"), false);
  assert.deepEqual(
    Array.from(data.researchPhases, ({ name, startDate, endDate, activeDays }) => ({ name, startDate, endDate, activeDays })),
    [
      { name: "Raith 学习", startDate: "2026-10-27", endDate: "2026-11-02", activeDays: 7 },
      { name: "EBeam Fin 实验", startDate: "2026-11-03", endDate: "2026-11-28", activeDays: 21 },
    ],
  );
});

test("plan migration preserves November 29 completion while rebuilding later dates", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const data = await previousPlan();
  const functionSource = app.slice(app.indexOf("  function migratePlanState("), app.indexOf("  function defaultPhdTracker("));
  const migrate = vm.runInNewContext(`${functionSource}; migratePlanState`, {
    data, structuredClone, ensureAcademicCatalog() {}, defaultRoadmapState: () => ({ tasks: {}, gates: {}, monthly: {} }),
  });
  const candidate = {
    planVersion: "old", planRows: [
      { id: "old-history", date: "2026-11-27", cambridge: "C13T4", trainingItems: [] },
      { id: "today", date: "2026-11-28", cambridge: "C14T1", trainingItems: [] },
      { id: "stale", date: "2026-11-29", cambridge: "C14T2", trainingItems: [] },
      { id: "future", date: "2026-11-30", cambridge: "C14T3", trainingItems: [] },
    ], moduleCatalog: { 制程: [{ id: "custom", name: "My experiment" }] },
    modulePlans: { "2026-09-06": { itemId: "custom" }, "2026-11-28": { itemId: "routine-ebeam-fin" }, "2026-11-29": { itemId: "routine-experiment" } },
    schedule: { "2026-09-06": { 8: "completed" }, "2026-11-28": { 18: "old" }, "2026-11-29": { 18: "completed C11T1" }, "2026-11-30": { 18: "stale future" } },
    planOverrides: { "2026-11-28": { title: "old" }, "2026-11-29": { title: "today" }, "2026-11-30": { title: "future" } },
    savedSlots: { "2026-11-28": { 18: "old" }, "2026-11-29": { 18: "today" }, "2026-11-30": { 18: "future" } },
    optionalPools: { "2026-11-28": [{ id: "old-pool" }], "2026-11-29": [{ id: "today-pool" }], "2026-11-30": [{ id: "future-pool" }] },
    ieltsMoves: [{ id: "mv", itemId: "full-C9T3", code: "C9T3", from: "2026-09-11", to: "2026-09-20" }],
    vocabularyCards: { saved: true }, phdTracker: { saved: true }, roadmap: { tasks: { saved: true } },
  };
  migrate(candidate);
  assert.deepEqual(Object.keys(candidate.schedule), ["2026-11-29"], "只保留11/29当天完成记录");
  assert.equal(candidate.schedule["2026-11-29"][18], "completed C11T1");
  assert.deepEqual(Object.keys(candidate.planOverrides), ["2026-11-29"]);
  assert.deepEqual(Object.keys(candidate.savedSlots), ["2026-11-29"]);
  assert.deepEqual(Object.keys(candidate.optionalPools), ["2026-11-29"]);
  assert.equal(candidate.ieltsMoves.length, 0, "regenerated plan must not keep stale reschedules");
  assert.equal(candidate.planRows.some((row) => ["old-history", "today", "stale", "future"].includes(row.id)), false, "旧总体计划行应全部替换");
  assert.equal(candidate.planRows[0].date, "2026-11-29", "11/28当天不安排训练");
  assert.equal(candidate.planRows.find((row) => row.date === "2026-11-29").cambridge, "C11T1");
  assert.equal(candidate.modulePlans["2026-09-06"], undefined);
  assert.equal(candidate.modulePlans["2026-11-28"], undefined, "11/28当天不保留旧实验安排");
  assert.equal(candidate.modulePlans["2026-11-29"].itemId, "routine-experiment");
  assert.equal(candidate.modulePlans["2026-09-24"], undefined);
  assert.equal(candidate.vocabularyCards.saved, true);
  assert.equal(candidate.phdTracker.saved, true);
  assert.equal(candidate.roadmap.tasks.saved, true);
  assert.equal(candidate.moduleCatalog.制程[0].id, "custom");
  const snapshot = JSON.stringify(candidate);
  migrate(candidate);
  assert.equal(JSON.stringify(candidate), snapshot);

  const oldId = "full-2026-12-06-C13T2";
  const current = {
    ...candidate, planVersion: "2026-11-29-c11t1-done-v49",
    planRows: data.mainPlan.map((row) => row.date === "2026-12-06"
      ? { ...row, actual: "我的笔记", trainingItems: [{ id: oldId }] } : { ...row }),
    schedule: { "2026-12-06": { 9: { taskId: `2026-12-06:ielts:${oldId}` }, 18: "实验" } },
    savedSlots: { "2026-12-06": { 9: true, 18: true } },
    ieltsMoves: [{ itemId: oldId }, { itemId: "unrelated" }],
  };
  const history = JSON.stringify(current.planRows.filter((row) => row.date < "2026-12-06"));
  migrate(current);
  assert.equal(JSON.stringify(current.planRows.filter((row) => row.date < "2026-12-06")), history);
  const sunday = current.planRows.find((row) => row.date === "2026-12-06");
  assert.equal(sunday.actual, "我的笔记");
  assert.equal(sunday.trainingItems.length, 5);
  assert.deepEqual(current.schedule["2026-12-06"], { 18: "实验" });
  assert.deepEqual(current.savedSlots["2026-12-06"], { 18: true });
  assert.deepEqual(current.ieltsMoves.map((move) => move.itemId), ["unrelated"]);

  const from50 = structuredClone(current);
  from50.planVersion = "2026-12-06-catchup-v50";
  from50.planRows = from50.planRows.filter((row) => row.date < "2027-01-01");
  const first = from50.planRows.find((row) => row.date === "2026-12-06");
  const oldItem = first.trainingItems.find((item) => item.cambridge === "C11T4");
  Object.assign(oldItem, { module: "旧听说写", status: "已完成" });
  from50.schedule[first.date][9] = { taskId: first.date + ":ielts:" + oldItem.id, text: "旧听说写" };
  from50.savedSlots[first.date][9] = true;
  migrate(from50);
  assert.ok(!first.trainingItems.find((item) => item.id === oldItem.id).module.includes("听力"));
  assert.equal(first.trainingItems.find((item) => item.id === oldItem.id).status, "已完成");
  assert.match(from50.schedule[first.date][9].text, /口语15分钟/);
  assert.equal(from50.savedSlots[first.date][9], true);
  assert.equal(from50.planRows.at(-1).cambridge, "C21T3 + C21T4");
  const from51 = structuredClone(from50);
  from51.planVersion = "2026-12-07-listening-v51";
  from51.planRows.pop();
  const eve = from51.planRows.find((row) => row.date === "2026-12-31");
  const id = "full-2026-12-31-C21T1";
  eve.trainingItems = [{ id }];
  from51.schedule[eve.date] = { 8: { taskId: eve.date + ":ielts:" + id }, 18: "实验" };
  from51.savedSlots[eve.date] = { 8: true, 18: true };
  migrate(from51);
  assert.equal(eve.trainingItems.length, 0);
  assert.deepEqual(from51.schedule[eve.date], { 18: "实验" });
  assert.deepEqual(from51.savedSlots[eve.date], { 18: true });
  assert.equal(from51.planRows.at(-1).cambridge, "C21T3 + C21T4");
});

test("migrates the advisor tracker to fixed overseas and Taiwan targets", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const france = app.slice(app.indexOf("  const FRANCE_APPLICATIONS"), app.indexOf("  const OUTREACH_ROSTER"));
  const constants = france + app.slice(app.indexOf("  const PHD_REGION_PRESETS"), app.indexOf("  const PHD_ADVISOR_PAPERS"));
  const functions = app.slice(app.indexOf("  function defaultPhdTracker("), app.indexOf("  function defaultRoadmapState("));
  const api = vm.runInNewContext(`(() => {
    ${constants}
    const PHD_APPLICATION_STATUSES = ["研究中", "准备联系", "已联系", "待回复", "准备申请", "已送出", "面试", "Offer", "暂停"];
    const PHD_ADVISOR_PAPERS = {};
    const PHD_ADVISOR_NO_PAPERS = {};
    const PHD_ADVISOR_CONTENT_REVISIONS = {};
    ${functions}
    return { defaultPhdTracker, migratePhdTargetPortfolio, seedPhdAdvisors };
  })()`);

  const candidate = {
    phdTracker: api.defaultPhdTracker(), seededAdvisors: [], advisorDataVersions: {}, phdTargetPortfolioVersion: 0,
  };
  const hk = candidate.phdTracker.regions.find((region) => region.id === "hk");
  hk.schools.push({ id: "legacy-hku", name: "HKU", advisors: [{ id: "hk-adv-hku-yuhao", name: "old seed" }] });
  hk.schools.find((school) => school.name === "HKUST").advisors.push({
    id: "hk-adv-hkust-kevin", name: "Kevin J. Chen", email: "", cvDone: true, status: "已联系",
  });
  hk.schools.push({ id: "custom-school", name: "自定义学校", advisors: [{ id: "custom-advisor", name: "个人新增", cvDone: false, status: "研究中" }] });
  const tw = candidate.phdTracker.regions.find((region) => region.id === "tw");
  tw.schools.find((school) => school.name === "NTU").advisors.push(
    { id: "tw-adv-ntu-vphu", name: "old seed" },
    { id: "custom-tw-advisor", name: "个人新增台湾导师", cvDone: false, status: "研究中" },
  );
  tw.schools.find((school) => school.name === "NYCU").advisors.push({
    id: "tw-adv-nycu-tlwu", name: "吴添立", email: "", cvDone: true, status: "已联系",
  });

  api.seedPhdAdvisors(api.migratePhdTargetPortfolio(candidate));
  const seededByRegion = Object.fromEntries(candidate.phdTracker.regions.map((region) => [
    region.id,
    region.schools.flatMap((school) => school.advisors.map((advisor) => advisor.id)),
  ]));
  assert.deepEqual(Array.from(seededByRegion.hk).filter((id) => id.startsWith("hk-adv-")), ["hk-adv-hkust-kevin", "hk-adv-polyu-yizhang"]);
  assert.deepEqual(Array.from(seededByRegion.eu).sort(), [
    "eu-adv-be-bakeroot", "eu-adv-ch-matioli", "eu-adv-dk-samaneh-sharbati", "eu-adv-es-enrique-maset",
    "eu-adv-es-xavier-perpina", "eu-adv-fr-cea-leti", "eu-adv-fr-farid-medjdoub", "eu-adv-fr-laas-morancho",
    "eu-adv-fr-laplace-richardeau", "eu-adv-it-meneghini", "eu-adv-nl-ray-hueting", "eu-adv-pl-andrzej-taube",
    "eu-adv-se-niklas-rorsman", "eu-adv-uk-david-moran", "eu-adv-uk-edward-wasige",
    "eu-adv-uk-martin-kuball", "eu-adv-uk-matthew-smith",
  ]);
  assert.deepEqual(Array.from(seededByRegion.tw).filter((id) => id.startsWith("tw-adv-")).sort(), [
    "tw-adv-nthu-kywong", "tw-adv-ntu-chwu", "tw-adv-nycu-tlwu", "tw-adv-nycu-ymli",
  ]);
  assert.equal(seededByRegion.hk.includes("hk-adv-hku-yuhao"), false);
  assert.equal(seededByRegion.hk.includes("custom-advisor"), true, "个人新增导师应保留");
  assert.equal(seededByRegion.tw.includes("tw-adv-ntu-vphu"), false);
  assert.equal(seededByRegion.tw.includes("custom-tw-advisor"), true, "个人新增台湾导师应保留");
  const kevin = hk.schools.flatMap((school) => school.advisors).find((advisor) => advisor.id === "hk-adv-hkust-kevin");
  assert.equal(kevin.cvDone, true);
  assert.equal(kevin.status, "已联系");
  const tianLi = tw.schools.flatMap((school) => school.advisors).find((advisor) => advisor.id === "tw-adv-nycu-tlwu");
  assert.equal(tianLi.cvDone, true);
  assert.equal(tianLi.status, "已联系");
  const bakeroot = candidate.phdTracker.regions.find((region) => region.id === "eu").schools
    .flatMap((school) => school.advisors).find((advisor) => advisor.id === "eu-adv-be-bakeroot");
  assert.equal(bakeroot.status, "已送出");
  assert.equal(candidate.phdTargetPortfolioVersion, 5);
  const eu = candidate.phdTracker.regions.find((r) => r.id === "eu");
  const french = eu.schools.flatMap((s) => s.advisors).filter((a) => a.id.startsWith("eu-adv-fr-"));
  assert.equal(french.length, 4);
  assert.ok(french.every((a) => a.cvDone && a.status === "准备联系"));
  const lille = eu.schools.find((s) => s.name.includes("IEMN"));
  lille.advisors = [];
  candidate.phdTargetPortfolioVersion = 4;
  api.seedPhdAdvisors(api.migratePhdTargetPortfolio(candidate));
  assert.equal(lille.advisors.length, 1, "Lille returns once even if the earlier radar seed was retired");
  lille.advisors = [];
  api.seedPhdAdvisors(api.migratePhdTargetPortfolio(candidate));
  assert.equal(lille.advisors.length, 0, "a later manual deletion must persist");
});

test("each French application has one outreach day and a separate conditional follow-up", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const scheduling = app.slice(app.indexOf("  const FRANCE_APPLICATIONS"), app.indexOf("  const GATE_GANTT_MONTHS"));
  const { roster, tasks } = vm.runInNewContext(scheduling + "; ({ roster: OUTREACH_ROSTER, tasks: APPLICATION_MILESTONES })");
  for (const [suffix, date, follow] of [
    ["farid-medjdoub", "2026-12-19", "2027-01-15"], ["laplace-richardeau", "2026-12-19", "2027-01-16"],
    ["cea-leti", "2026-12-16", "2026-12-23"], ["laas-morancho", "2026-12-16", "2027-01-14"],
  ]) {
    const id = "eu-adv-fr-" + suffix;
    assert.deepEqual(Array.from(roster.filter((r) => r.advisors.includes(id)), (r) => r.date), [date]);
    assert.ok(tasks.some((t) => t.id.startsWith("roster9:") && t.id.endsWith(id) && t.date === date && !t.done));
    assert.ok(tasks.some((t) => t.id === `follow:${id}:v1` && t.date === follow));
  }
});

test("outreach uses holiday preparation exceptions and at most two primary recipients per day", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const scheduling = app.slice(app.indexOf("  const FRANCE_APPLICATIONS"), app.indexOf("  const GATE_GANTT_MONTHS"));
  const { roster, tasks, sendId, outreachPrepDate } = vm.runInNewContext(scheduling + "; ({ roster: ACTIVE_OUTREACH, tasks: APPLICATION_MILESTONES, sendId, outreachPrepDate })");
  const dates = new Map();
  function book(date, id) {
    if (!dates.has(date)) dates.set(date, new Set());
    dates.get(date).add(id);
    // Tremouilles is copied on the same LAPLACE message, not a separate outreach.
  }
  for (const r of roster) {
    const id = r.advisors[0];
    for (const offset of [0, 1, 2]) {
      const expected = offset ? outreachPrepDate(r, offset) : r.date;
      const matches = tasks.filter((t) => t.id === (offset ? `outreach-prep:${id}:${offset}` : sendId(r)));
      assert.equal(matches.length, 1);
      assert.equal(matches[0].date, expected);
      book(expected, id);
    }
  }
  for (const t of tasks.filter((t) => t.id.startsWith("follow:"))) book(t.date, t.id.split(":")[1]);
  for (const [date, people] of dates) assert.ok(people.size <= 2, date + ": " + [...people]);
});

test("renders all merged planning surfaces and persists roadmap state", async () => {
  const [html, app, styles, xlsx, sw] = await Promise.all([
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../app.js", import.meta.url), "utf8"),
    readFile(new URL("../styles.css", import.meta.url), "utf8"),
    readFile(new URL("../xlsx-export.js", import.meta.url), "utf8"),
    readFile(new URL("../sw.js", import.meta.url), "utf8"),
  ]);

  for (const id of ["roadmapView", "roadmapGateGroups", "roadmapResearchGateGrid", "roadmapApplicationGateGrid", "roadmapTimelineBody", "roadmapTaskGroups"]) {
    assert.match(html, new RegExp(`id=["']${id}["']`));
  }
  for (const id of ["taskDateDialog", "taskDatePickerGrid", "taskDatePickerApply", "taskDatePickerClear"]) {
    assert.match(html, new RegExp(`id=["']${id}["']`));
  }
  for (const id of ["navPhd", "phdView", "phdSchoolCount", "phdAdvisorCount", "phdCvCount", "phdActiveCount"]) {
    assert.match(html, new RegExp(`id=["']${id}["']`));
  }
  for (const region of ["hk", "tw", "eu"]) {
    assert.match(html, new RegExp(`data-region-slot=["']${region}["']`));
  }
  assert.doesNotMatch(app, /phdRegionList/);
  assert.match(html, /id="hkApplicationTimelineTitle"/);
  // 香港严格收敛为两位；欧洲保留原五位，并加入八位新增教授。
  assert.match(html, /HK 提醒：[\s\S]*TW 提醒：/);
  assert.match(html, /香港只保留两位目标[\s\S]*Kevin J\. Chen[\s\S]*Yi Zhang/);
  const hkPanel = html.slice(html.indexOf('<section class="hk-application-panel"'), html.indexOf('<section class="hk-application-panel tw-application-panel"'));
  assert.match(hkPanel, /香港科技大学 HKUST/);
  assert.match(hkPanel, /香港理工大学 PolyU/);
  assert.doesNotMatch(hkPanel, /香港大学 HKU|香港中文大学 CUHK|香港城市大学 CityU/);
  assert.match(app, /FOREIGN_TARGET_ADVISOR_IDS[\s\S]*hk-adv-hkust-kevin[\s\S]*hk-adv-polyu-yizhang/);
  assert.match(app, /function migratePhdTargetPortfolio/);
  assert.match(app, /function seedPhdAdvisors/);
  // 欧洲原定五位与新增八位都必须显示，且官方／预计时间清楚区分。
  for (const advisor of [
    "Elison Matioli", "Matteo Meneghini", "Matthew Smith", "Martin Kuball", "Benoit Bakeroot",
    "David Moran", "Edward Wasige", "Ray J. E. Hueting", "Andrzej Taube", "Samaneh Sharbati",
    "Enrique Maset Sancho", "Niklas Rorsman", "Xavier Perpiñà",
  ]) {
    assert.match(html, new RegExp(advisor));
  }
  assert.match(html, /2026\/11\/24 · DONE[\s\S]*EPFL 已寄出/);
  assert.match(html, /2026\/12\/15[\s\S]*Ghent 硬截止确认/);
  assert.doesNotMatch(html, /EPFL EDEE 第二轮/);
  assert.match(html, /预计 2027\/05\/20[\s\S]*正式简章/);
  assert.match(app, /eu-adv-ch-matioli[\s\S]*eu-adv-it-meneghini[\s\S]*eu-adv-uk-matthew-smith[\s\S]*eu-adv-uk-martin-kuball[\s\S]*eu-adv-be-bakeroot/);
  // 通用欧洲雷达仍保留为备查，不会扩充申请名单。
  assert.match(html, /<script src="eu-radar\.js/);
  for (const id of ["euGroups", "euSystems", "euJobs", "euSources", "euSearchMatrix", "euTriage"]) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(app, /function renderEuropePanel/);
  // 排班是唯一来源：甘特「导师研究」与日历节点都由 OUTREACH_ROSTER 产生。
  assert.match(app, /const OUTREACH_ROSTER = \[/);
  assert.match(app, /const rosterId = /);
  assert.match(app, /本月导师研究 · 按截止排序/);
  // 旧版 roster id 必须一次退役，否则新旧并存。
  assert.match(app, /const LEGACY_ROSTER_IDS = \[/);
  assert.match(app, /"roster", "roster2", "roster3", "roster4", "roster5", "roster6", "roster7", "roster8"/);
  assert.match(app, /function rosterSupersedes/);
  assert.match(app, /function outreachRosterMarkup/);
  // 排班里的老师可点击跳到 PhD 页对应那一栏并高亮。
  assert.match(app, /function focusAdvisor/);
  assert.match(app, /data-goto-advisor=/);
  assert.match(app, /advisors: \["hk-adv-hkust-kevin"\]/);
  assert.match(app, /advisors: \["hk-adv-polyu-yizhang"\]/);
  assert.match(app, /advisors: \["eu-adv-ch-matioli"\]/);
  assert.match(app, /advisors: \["eu-adv-be-bakeroot"\]/);
  assert.match(app, /advisors: \["eu-adv-uk-martin-kuball"\]/);
  assert.match(app, /advisors: \["tw-adv-nycu-tlwu"\]/);
  assert.match(app, /advisors: \["tw-adv-ntu-chwu"\]/);
  assert.match(styles, /advisor-flash/);
  // 这个 scroller 是 scroll-snap ＋ scroll-behavior:smooth，必须用 instant 覆盖，
  // 也不能用 scrollIntoView（会把横向位置一起冲掉）。
  assert.match(app, /scroller\.scrollTo\(\{ left: index \* step, behavior: "instant" \}\)/);
  const focusStart = app.indexOf("function focusAdvisor");
  const focusBody = app.slice(focusStart, app.indexOf("  function ", focusStart + 20));
  assert.doesNotMatch(focusBody, /\.scrollIntoView\(/, "focusAdvisor 不可呼叫 scrollIntoView：会把横向位置一起冲掉");
  assert.match(app, /track === "application" \? outreachRosterMarkup\(month\)/);
  // 台湾四位依指定优先顺序推进；海外排班只指向固定目标。
  assert.match(app, /date: "2027-01-05"[\s\S]{0,130}who: "黄敬源/);
  assert.match(app, /date: "2027-01-05"[\s\S]{0,130}who: "吴添立/);
  assert.match(app, /date: "2027-01-06"[\s\S]{0,130}who: "李义明/);
  assert.match(app, /date: "2027-01-06"[\s\S]{0,130}who: "吴肇欣/);
  assert.match(app, /date: "2026-11-24"[\s\S]{0,100}who: "Elison Matioli"[\s\S]{0,180}done: true/);
  assert.match(app, /date: "2026-11-29"[\s\S]{0,100}who: "Benoit Bakeroot"[\s\S]{0,180}done: true/);
  assert.match(app, /date: "2026-12-10"[\s\S]{0,100}who: "Martin Kuball/);
  assert.doesNotMatch(app, /date: "2026-12-10"[\s\S]{0,100}who: "Matthew Smith/);
  assert.match(app, /date: "2026-12-13"[\s\S]{0,130}who: "Kevin J\. Chen/);
  assert.match(app, /date: "2026-12-13"[\s\S]{0,130}who: "Yi Zhang/);
  assert.match(app, /date: "2026-12-22"[\s\S]{0,100}who: "Matteo Meneghini/);
  assert.match(app, /date: "2026-12-02"[\s\S]{0,100}who: "David Moran/);
  assert.match(app, /date: "2027-01-10"[\s\S]{0,130}who: "Ray Hueting/);
  assert.match(app, /date: "2026-12-10"[\s\S]{0,100}who: "Andrzej Taube/);
  assert.match(app, /date: "2026-12-22"[\s\S]{0,100}who: "Edward Wasige/);
  assert.match(app, /date: "2027-01-10"[\s\S]{0,130}who: "Samaneh Sharbati/);
  assert.match(app, /date: "2027-01-13"[\s\S]{0,130}who: "Enrique Maset/);
  assert.match(app, /date: "2027-01-07"[\s\S]{0,130}who: "Niklas Rorsman/);
  assert.match(app, /date: "2027-01-13"[\s\S]{0,130}who: "Xavier Perpiñà/);
  assert.match(app, /Edward Wasige[\s\S]{0,350}条件备选/);
  assert.match(app, /eu:glasgow-scholarship-deadline-v1[\s\S]{0,180}date: "2027-01-31"/);
  assert.match(app, /id: "eu:epfl-sent-v2"[\s\S]{0,180}done: true[\s\S]{0,220}replaces: \["eu:epfl-round1-v1", "eu:epfl-round2-v1"\]/);
  assert.match(app, /id: "eu:dc6-sent-v3"[\s\S]{0,180}done: true/);
  assert.match(app, /id: "eu:bristol-kuball-submit-v1"[\s\S]{0,180}date: "2026-12-10"/);
  assert.doesNotMatch(app, /id: "eu:bristol-smith-submit-v2"[\s\S]{0,180}date: "2026-12-10"/);
  assert.match(app, /id: "hk:email-kevin-v2"[\s\S]{0,180}date: "2026-12-13"/);
  assert.match(app, /id: "hk:email-yi-v2"[\s\S]{0,180}date: "2026-12-13"/);
  assert.match(app, /schools: \["EPFL", "University of Padua", "University of Bristol", "Ghent University", "University of Glasgow", "University of Twente", "Lukasiewicz-IMiF"/);
  assert.match(sw, /eu-radar\.js/);
  // 台湾默认名单严格限为四位，并按 NTHU → NYCU → NTU 显示学校。
  assert.match(app, /schools: \["NTHU", "NYCU", "NTU"\]/);
  assert.match(app, /seed\.region \|\| "hk"/);
  assert.match(app, /TAIWAN_TARGET_ADVISOR_IDS[\s\S]*tw-adv-nthu-kywong[\s\S]*tw-adv-nycu-tlwu[\s\S]*tw-adv-nycu-ymli[\s\S]*tw-adv-ntu-chwu/);
  assert.match(app, /tw-adv-nthu-kywong[\s\S]*region: "tw"[\s\S]*school: "NTHU"/);
  assert.match(app, /tw-adv-nycu-tlwu[\s\S]*region: "tw"[\s\S]*school: "NYCU"/);
  assert.match(app, /tw-adv-nycu-ymli[\s\S]*region: "tw"/);
  assert.match(app, /tw-adv-ntu-yrwu[\s\S]*region: "tw"[\s\S]*school: "NTU"/);
  assert.match(app, /tw-adv-ntu-jjhuang[\s\S]*school: "NTU"/);
  // 台大两位的匹配度明显低于 NYCU，备注必须保留「应用面不对口」与指导资格提醒。
  assert.match(app, /tw-adv-ntu-yrwu[\s\S]*方法论极强但应用面不对口/);
  assert.match(app, /tw-adv-ntu-yrwu[\s\S]*光电所 GIPO/);
  assert.match(app, /tw-adv-ntu-jjhuang[\s\S]*光电所 GIPO/);
  // 两位 Si-TCAD：刘致为挂电子所 GIEE（指导资格最稳），胡璧合的「璧」字易写错。
  assert.match(app, /tw-adv-ntu-cwliu[\s\S]*TCAD-Si[\s\S]*电子所 GIEE/);
  assert.match(app, /tw-adv-ntu-vphu[\s\S]*胡璧合[\s\S]*不是「胡壁合」/);
  assert.match(app, /"tw-adv-ntu-vphu": \[[\s\S]*10\.1038\/s41565-024-01693-3/);
  assert.match(app, /tw-adv-ntu-chwu[\s\S]*school: "NTU"[\s\S]*compact model／双通道 Fin/);
  assert.match(app, /tw-adv-ntu-chwu[\s\S]*chaohsinwu@ntu\.edu\.tw[\s\S]*small-signal／compact model/);
  assert.match(app, /"tw-adv-ntu-chwu": \[[\s\S]*10\.6342\/NTU202400440[\s\S]*10\.6342\/NTU202304349[\s\S]*10\.1109\/IFEEC47410\.2019\.9014673/);
  assert.match(app, /PHD_ADVISOR_CONTENT_REVISIONS[\s\S]*2026-11-24-tw-four-v1/);
  assert.match(app, /paper\.doi \? `https:\/\/doi\.org\/\$\{paper\.doi\}` : paper\.url/);
  // ★N 紧挨「N 位导师」会被误读成人数，必须写明是论文。
  assert.match(app, /★ 必读论文 \$\{keyCount\} 篇/);
  assert.doesNotMatch(app, /★\$\{keyCount\} 篇必读/);
  // 吴添立的 p-GaN gate 可靠性与 AI 辅助建模是与研究链的重叠点。
  assert.match(app, /"tw-adv-nycu-tlwu": \[[\s\S]*10\.1109\/ted\.2024\.3412095[\s\S]*10\.1038\/s41598-024-58112-9/);
  // 学校可折叠，且展开状态必须在重绘前从 DOM 读回（toggle 事件是异步的）。
  assert.match(app, /<details class="phd-school"/);
  // 拖拽横向滚动会 setPointerCapture，把随后的 click 改派到容器上；
  // summary/details 必须排除在外，否则折叠点不开（看起来像没反应）。
  assert.match(app, /closest\("input, select, textarea, button, a, label, summary, details, \.hk-timeline-scroll"\)/);
  assert.match(app, /function captureOpenSchools/);
  assert.match(app, /captureOpenSchools\(\);[\s\S]*regions\.forEach/);
  assert.doesNotMatch(app, /addEventListener\("toggle"/);
  // 中文校名都要带英文缩写。
  for (const [zh, en] of [["香港科技大学", "HKUST"], ["香港理工大学", "PolyU"], ["清华大学", "NTHU"], ["台湾大学", "NTU"], ["阳明交通大学", "NYCU"]]) {
    assert.match(html, new RegExp(`${zh}[^<]*${en}`), `${zh} 缺少英文缩写`);
  }
  // DOI 一律写成 10.xxxx/... 的真实格式，且不可重复。
  const dois = Array.from(app.matchAll(/doi: "([^"]+)"/g), (m) => m[1]);
  assert.ok(dois.length >= 30, `期望至少 30 个 DOI，实际 ${dois.length}`);
  assert.deepEqual(dois.filter((doi) => !/^10\.\d{4,9}\/\S+$/.test(doi)), [], "DOI 格式不合法");
  assert.equal(new Set(dois).size, dois.length, "DOI 不可重复");
  // 查不到可靠清单的三位必须留说明，不可编造条目。
  assert.match(app, /PHD_ADVISOR_NO_PAPERS[\s\S]*hk-adv-hkust-weijia[\s\S]*hk-adv-cityu-tan[\s\S]*hk-adv-hkust-yancheng/);
  for (const id of ["hk-adv-hkust-weijia", "hk-adv-cityu-tan", "hk-adv-hkust-yancheng"]) {
    assert.equal(app.includes(`"${id}": [`), false, `${id} 不应有伪造的论文清单`);
  }
  assert.match(html, /阶段一 · NOW—2027\/01[\s\S]*阶段二 · 2027\/01—06/);
  assert.match(html, /只保留两位[\s\S]*Kevin J\. Chen[\s\S]*Yi Zhang/);
  assert.match(html, /GaN FinFET/);
  assert.match(html, /Plan A \/ Plan B/);
  assert.doesNotMatch(html, /现在先做什么|focus-board/);
  assert.match(html, /老师沟通节点[\s\S]*HK／欧洲推荐信[\s\S]*台湾本土推荐信[\s\S]*关键 Gate/);
  assert.match(html, /NOV · STAGE 1[\s\S]*HK／欧洲推荐信/);
  assert.match(html, /研究 Gate[\s\S]*申请 Gate/);
  assert.doesNotMatch(html, /两项投稿均已接受|已投中并接受/);
  assert.doesNotMatch(html, /ieltsExamCountdown|iedmsCountdown|iwnCountdown/);
  assert.match(html, /id="vocabularyButton"/);
  assert.match(html, /id="vocabularyPanel"/);
  assert.match(html, /id="vocabularyInput"/);
  assert.match(html, /id="vocabularyTranslationInput"/);
  assert.match(html, /id="exportVocabularyButton"/);
  assert.match(html, /id="weeklyVocabularyCount"/);
  assert.match(html, /id="weeklyVocabularyGroups"/);
  assert.match(html, /id="testBankProgress"/);
  // 甘特格原本 display:flex 没设方向，泳道横着并排被压成竖排文字。
  assert.match(styles, /\.vertical-gantt-cell \{[\s\S]*?flex-direction: column/);
  // IELTS 栏没有宽度下限时，table-layout:auto 会把它压到几十 px，标题变一字一行。
  assert.match(styles, /\.ielts-cell \{[\s\S]*?min-width: 260px/);
  assert.match(app, /class="ielts-cell"/);
  // 标题独占一行，才不会被 nowrap 的 kind/duration 挤成一字一行。
  assert.match(styles, /"title title"/);
  // 日计划新增 PhD 申请栏，表头合并栏位要跟着加宽。
  assert.match(html, /<th data-track="external">会议 \/ 论文<\/th>[\s\S]*<th data-track="application">PhD 申请<\/th>[\s\S]*<th data-track="ielts">IELTS \/ 模块<\/th>/);
  // 模块色只在 :root 定义一次，日计划表与月度甘特都从 data-track 取用。
  assert.match(styles, /--track-research:/);
  assert.match(styles, /\[data-track="ielts"\]/);
  assert.match(styles, /\.vertical-gantt-cell\.ielts \{[\s\S]*?var\(--track-ielts\)/);
  assert.match(app, /data-track="research"[\s\S]*data-track="external"[\s\S]*data-track="application"[\s\S]*data-track="ielts"/);
  assert.match(html, /<th colspan="8">/);
  // 原定目标与新增队列的里程碑都要同时供月计划与日计划使用。
  assert.match(app, /APPLICATION_MILESTONES[\s\S]*eu:dc6-deadline-v1[\s\S]*date: "2026-12-11"/);
  assert.match(app, /APPLICATION_MILESTONES[\s\S]*hk:hkust-deadline-v2[\s\S]*date: "2027-06-01"/);
  assert.match(app, /sharedDayMarkup\(item\.date, "application"\)/);
  assert.match(app, /2027\/1\/15|2027-01-15/);
  assert.doesNotMatch(app, /VOCABULARY_BANK|vocabularyForDate/);
  assert.match(app, /vocabularyCards: normalizeVocabularyCards\(parsed\.vocabularyCards\)/);
  assert.match(app, /function addVocabularyCard/);
  assert.match(app, /function deleteVocabularyCard/);
  assert.match(app, /function toggleVocabularyStar/);
  assert.match(app, /function toggleVocabularyFace/);
  assert.match(app, /function toggleVocabularyPanel/);
  assert.match(app, /function normalizeVocabularyCards/);
  assert.match(app, /data-flip-vocabulary/);
  assert.match(app, /data-star-vocabulary/);
  assert.match(app, /flipped: Boolean\(card\.flipped\)/);
  assert.match(app, /allCards\.filter\(\(card\) => card\.starred\)\.reverse\(\)/);
  assert.match(app, /starred-vocabulary-date/);
  for (const id of ["starredVocabularyButton", "starredVocabulary", "starredVocabularyCount", "starredVocabularyGrid"]) {
    assert.match(html, new RegExp(`id=["']${id}["']`));
  }
  assert.match(app, /function hydrateMissingVocabularyTranslations/);
  assert.match(app, /card\.date <= selectedDate/);
  assert.match(app, /cardsByWeek/);
  assert.match(app, /WEEK OF/);
  assert.doesNotMatch(app, /THIS WEEK|LAST WEEK|TWO WEEKS AGO/);
  assert.match(xlsx, /application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet/);
  assert.match(app, /scheduleCalendarDateRefresh/);
  assert.match(app, /classList\.toggle\("paper-day"/);
  assert.doesNotMatch(app, /const monthMeta|const projectMeta/);
  assert.match(styles, /\.day-cell\.paper-day/);
  assert.match(app, /roadmap:\s*\{/);
  assert.match(app, /candidate\.roadmap = candidate\.roadmap \|\| defaultRoadmapState\(\)/);
  assert.match(app, /RESEARCH_GATES[\s\S]*APPLICATION_GATES/);
  assert.match(app, /Immediate EU Deadlines[\s\S]*HK Target Pair[\s\S]*Europe Target Portfolio[\s\S]*Taiwan PhD Ready/);
  assert.match(app, /HK Target Pair[\s\S]*date: "2027-06-01"/);
  // 四条申请条带不可重叠在同一泳道。
  assert.match(app, /gateId: "a4"[\s\S]*lane: 1/);
  assert.match(app, /gateId: "a3"[\s\S]*lane: 3/);
  assert.match(app, /gateId: "a1", start: "2026-11-24", end: "2026-12-15", lane: 1/);
  assert.doesNotMatch(app, /HK 11\/15 启动|HK 主申请至 12\/31/);
  assert.match(app, /GATE_GANTT_MONTHS[\s\S]*2026-09[\s\S]*2026-10[\s\S]*2026-11[\s\S]*2026-12[\s\S]*2027-01[\s\S]*2027-02[\s\S]*2027-03[\s\S]*2027-04[\s\S]*2027-05/);
  assert.match(app, /RESEARCH_GANTT_BARS[\s\S]*APPLICATION_GANTT_BARS/);
  assert.match(app, /function renderGanttLane/);
  assert.match(app, /function ganttPosition/);
  assert.match(app, /gantt-milestone/);
  assert.match(html, /roadmap-gantt-axis[\s\S]*SEP[\s\S]*OCT[\s\S]*NOV[\s\S]*DEC[\s\S]*JAN[\s\S]*FEB[\s\S]*MAR[\s\S]*APR[\s\S]*MAY[\s\S]*JUN/);
  assert.match(html, /roadmap-vertical-gantt[\s\S]*Plan A／B[\s\S]*研究主线[\s\S]*IELTS[\s\S]*会议／论文[\s\S]*PhD 申请/);
  assert.match(html, /id="roadmapTaskGroups"[\s\S]*id="roadmapTimelineBody"/);
  assert.match(html, /03—04[\s\S]*月度甘特任务表/);
  assert.doesNotMatch(html, /研究任务看板/);
  assert.doesNotMatch(html, /IELTS 与会议|IELTS · RETAKE|conference-column/);
  assert.doesNotMatch(html, /class="roadmap-table"/);
  assert.match(app, /vertical-gantt-row/);
  assert.match(app, /vertical-gantt-time/);
  assert.match(app, /renderVerticalGanttCell\(row\[0\], "research"/);
  assert.match(app, /year-boundary/);
  assert.match(app, /function renderVerticalGanttCell/);
  assert.match(app, /state\.planningTasks/);
  assert.match(app, /monthly: parsed\.roadmap\?\.monthly \|\| \{\}/);
  assert.match(app, /return \{ tasks: \{\}, gates: \{\}, monthly: \{\} \}/);
  assert.doesNotMatch(app, /function renderRoadmapTasks/);
  assert.doesNotMatch(html, /id="planBoardBody"|月度计划板/);
  assert.doesNotMatch(app, /ROADMAP_TASKS|data-roadmap-monthly|data-roadmap-task/);
  assert.match(html, /planning-tasks\.js[\s\S]*app\.js/);
  assert.match(app, /data-shared-done/);
  assert.match(app, /PlanningTasks\.migrate/);
  assert.match(app, /PlanningTasks\.setDates/);
  assert.match(app, /data-task-date-picker/);
  assert.match(app, /fields\.getAll\("lanes"\)/);
  assert.match(app, /data-shared-lane-option/);
  assert.match(app, /PlanningTasks\.inLane\(task, lane\)/);
  assert.match(app, /id: "hk:ielts-exam-v2"[\s\S]{0,100}date: "2027-01-15"/);
  assert.match(app, /id: "hk:score-and-submit-v1"[\s\S]{0,100}date: "2027-01-29"/);
  assert.match(styles, /\.shared-add-regions/);
  assert.match(styles, /\.shared-region-picker/);
  assert.match(app, /ensurePlanningTaskRegionCompatibility/);
  assert.match(app, /updateViaCache: "none"/);
  assert.match(app, /serviceWorkerReloading/);
  assert.match(html, /口语常用词汇/);
  assert.match(html, /planning-tasks\.js\?v=20261206-ielts/);
  assert.match(html, /xlsx-export\.js\?v=20261206-ielts/);
  assert.match(html, /app\.js\?v=20261219-ielts-weekend/);
  assert.match(html, /ielts-moves\.js\?v=20261206-ielts/);
  assert.match(sw, /ielts-moves\.js/);
  for (const id of ["ieltsReschedulePanel", "rescheduleToggle", "rescheduleBody", "reschedulePendingCount"]) {
    assert.match(html, new RegExp(`id=["']${id}["']`));
  }
  assert.match(sw, /planner-notebook-v135-ielts-weekend/);
  assert.doesNotMatch(app, /ieltsExamCountdown|iedmsCountdown|iwnCountdown|function countdownLabel/);
  assert.match(html, /台湾四位导师申请时间线[\s\S]*2027\/03\/15/);
  const taiwanPanel = html.slice(html.indexOf('<section class="hk-application-panel tw-application-panel"'), html.indexOf('<section class="hk-application-panel eu-application-panel"'));
  assert.doesNotMatch(taiwanPanel, /预留 10\/01|支持 10 月申请|个人执行以 11\/20/);
  assert.match(app, /PHD_REGION_PRESETS[\s\S]*code: "HK"[\s\S]*code: "TW"[\s\S]*code: "EU"/);
  assert.match(app, /phdTracker: normalizePhdTracker\(parsed\.phdTracker\)/);
  assert.match(app, /function addPhdSchool/);
  assert.match(app, /function addPhdAdvisor/);
  assert.match(app, /data-phd-advisor-field="email"/);
  assert.match(app, /data-phd-advisor-cv="true"/);
  assert.match(app, /data-phd-advisor-status="true"/);
  assert.doesNotMatch(html, /id="roadmapApplicationBody"/);
  assert.match(styles, /\.roadmap-gate-groups/);
  assert.match(styles, /\.roadmap-gantt/);
  assert.match(styles, /\.roadmap-gantt-track/);
  assert.match(styles, /\.gantt-gate-bar/);
  assert.match(styles, /\.gantt-milestone/);
  assert.match(styles, /\.roadmap-vertical-gantt/);
  assert.match(styles, /\.vertical-gantt-row/);
  assert.match(styles, /\.vertical-gantt-cell/);
  assert.match(styles, /\.vertical-gantt-checklist/);
  assert.match(styles, /\.vertical-gantt-task/);
  assert.match(styles, /\.vertical-gantt-summary-check/);
  assert.match(styles, /\.vertical-gantt-summary-box/);
  assert.doesNotMatch(styles, /\.conference-column-title|\.ielts-reset-panel|\.split-roadmap-section/);
  assert.match(styles, /\.phd-region-list/);
  assert.match(styles, /\.phd-advisor-row/);
  assert.match(styles, /\.hk-application-timeline/);
  assert.match(styles, /\.hk-school-deadlines/);
  assert.match(styles, /\.word-card-star/);
  assert.match(styles, /\.word-card\.is-starred/);
  assert.match(styles, /\.starred-vocabulary-button/);
  assert.match(styles, /\.starred-vocabulary-grid/);
});

test("builds a real Excel workbook with cards and weekly summary", async () => {
  const source = await readFile(new URL("../xlsx-export.js", import.meta.url), "utf8");
  const context = { window: {}, Blob, TextEncoder, Uint8Array, DataView, Date, Math, Number, Intl };
  vm.runInNewContext(source, context);
  const blob = context.window.VocabularyXlsx.buildVocabularyWorkbook([
    { date: "2026-08-16", text: "take into account", translation: "考虑到", starred: false, createdAt: "2026-08-16T01:00:00.000Z" },
    { date: "2026-08-15", text: "cause & effect", translation: "因果", starred: true, createdAt: "2026-08-15T01:00:00.000Z" },
  ]);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = new TextDecoder().decode(bytes);

  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(view.getUint32(bytes.length - 22, true), 0x06054b50);
  assert.match(text, /xl\/worksheets\/sheet1\.xml/);
  assert.match(text, /Weekly Summary/);
  assert.match(text, /take into account/);
  assert.match(text, /cause &amp; effect/);
  assert.match(text, /Chinese Translation/);
  assert.match(text, /考虑到/);
  assert.match(text, /★ 口语常用词汇/);
  assert.match(text, /口语常用词汇数/);
  assert.match(text, /r="A2"[^>]*s="2"/);
});
