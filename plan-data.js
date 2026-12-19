(function () {
  const startDate = "2026-11-29";
  const weekendStart = "2026-12-19";
  const carryoverFrom = "2026-12-08";
  const examDate = "2027-01-15";
  const routineStartDate = "2026-10-27";
  // 11/29 已完成 C11T1；保留当天记录，11/30 起按顺延后的队列重建。
  const recordStartDate = "2026-11-29";
  const resetFromDate = "2026-11-30";
  // 11/10–11/14 人在日本：雅思与实验都停。
  const travelPeriod = { startDate: "2026-11-10", endDate: "2026-11-14", label: "日本行程" };
  // 12/20 前沿用较轻节奏：周一／二／四各1份，周三不排，周五／六／日各2份。
  const weeklyPaperCounts = [2, 1, 1, 0, 1, 2, 2];
  // 12/16 所在周结束后提速：12/21 起周三1份，其余每天2份。
  const fullPaceStartDate = "2026-12-21";
  const fullPaceWeeklyPaperCounts = [2, 2, 2, 1, 2, 2, 2];
  const catchUpDate = "2026-12-06";
  const catchUpCodes = ["C11T3", "C11T4", "C12T3", "C12T4", "C13T1"];
  const listeningDays = {
    "2026-12-09": [["C11T4", "Part 1–4", 40], ["C12T3", "Part 1–2", 20]],
    "2026-12-16": [["C12T3", "Part 3–4", 20], ["C13T1", "Part 1–4", 40]],
  };
  const movedListening = new Set(Object.values(listeningDays).flat().map(([code]) => code));
  const reviewDates = new Set(["2026-12-13", "2026-12-20", "2026-12-26", "2026-12-27"]);
  const dailyPaperCounts = {
    "2026-11-29": 1,
    "2026-11-30": 1,
    "2026-12-01": 2,
    "2026-12-02": 1,
    "2026-12-03": 0,
    [catchUpDate]: 0, // 补练另排，不推进完整真题队列。
    "2026-12-07": 0,
    "2026-12-08": 2,
    "2026-12-13": 1,
    "2026-12-20": 1,
    "2026-12-25": 0,
    "2026-12-26": 0,
    "2026-12-27": 0,
    "2026-12-30": 2,
    "2026-12-31": 0,
    "2027-01-01": 0,
    "2027-01-02": 0,
    "2027-01-03": 1,
    "2027-01-04": 0,
  };
  const dailyPreferredHours = {};
  const dailyPreferredPeriods = {};
  // C9-C10 已完成；新队列从 C11T1 开始。
  const excludedCodes = [];
  for (let book = 9; book <= 10; book += 1) {
    for (let test = 1; test <= 4; test += 1) excludedCodes.push(`C${book}T${test}`);
  }
  const projectCatalog = [
    { id: "routine-raith", module: "制程", name: "Raith 学习（1周）", days: "" },
    { id: "routine-ebeam-fin", module: "制程", name: "EBeam Fin 实验（3周，旅行顺延）", days: "" },
    { id: "routine-experiment", module: "制程", name: "实验预留", days: "" },
  ];
  const testBank = [];
  for (let book = 9; book <= 21; book += 1) {
    for (let test = 1; test <= 4; test += 1) {
      const code = `C${book}T${test}`;
      if (excludedCodes.includes(code)) continue;
      testBank.push({ code, title: `Cambridge ${book} Test ${test}` });
    }
  }

  function addDays(iso, days) {
    const date = new Date(`${iso}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }

  function buildPlan(completed = new Set(), restart = true) {
    const resumeIndex = testBank.findIndex(({ code }) => code === "C13T2");
    const queue = restart ? testBank.filter(({ code }, index) => index < resumeIndex || !completed.has(code)) : testBank;
    const mainPlan = [];
    let nextTest = 0;
    // Raith / EBeam 阶段仍从 10/27 起算；11/29 新队列前已有 28 个非旅行日计入。
    let activeDays = 28;
    for (let date = startDate; nextTest < queue.length && date < examDate; date = addDays(date, 1)) {
      const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
      const traveling = date >= travelPeriod.startDate && date <= travelPeriod.endDate;
      const weeklyCounts = date >= fullPaceStartDate ? fullPaceWeeklyPaperCounts : weeklyPaperCounts;
      const deferred = restart && date >= carryoverFrom && date < weekendStart;
      const count = traveling || deferred ? 0 : dailyPaperCounts[date] ?? weeklyCounts[weekday];
      const row = {
        id: `auto-${date}`, date,
        weekday: ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][weekday],
        dayType: traveling ? "旅行" : "正常",
        ieltsPriority: count ? "固定" : "暂停",
        ieltsPlan: count ? "" : traveling ? travelPeriod.label : "当日不排 IELTS",
        ieltsModule: count ? "" : traveling ? "不排雅思真题" : "休息／其他事务",
        cambridge: "", trainingItems: [],
        projectType: "", projectPlan: "", projectModule: "",
        limits: "", status: "未开始", actual: "",
      };
      // 题库见底时，最后一天的实际份数可能少于该星期的标准份数。
      const placed = Math.min(count, queue.length - nextTest);

      if (!traveling) {
        activeDays += 1;
        row.projectPhase = activeDays <= 7 ? "Raith 学习" : activeDays <= 28 ? "EBeam Fin 实验" : "实验预留";
        row.projectWeek = activeDays <= 7 ? 1 : activeDays <= 28 ? Math.ceil((activeDays - 7) / 7) : null;
        if ([1, 4, 6, 0].includes(weekday)) {
          row.projectType = "实验专案";
          row.projectModule = "制程";
          row.projectItemId = activeDays <= 7 ? "routine-raith" : activeDays <= 28 ? "routine-ebeam-fin" : "routine-experiment";
          const periodPlan = dailyPreferredPeriods[date]?.length
            ? dailyPreferredPeriods[date].join("、")
            : "任意时段";
          row.projectPlan = placed >= 2
              ? `${row.projectPhase}${row.projectWeek ? ` · 第${row.projectWeek}周` : ""}；当日 IELTS 2份（${periodPlan}），实验按进度安排`
              : placed === 1
                ? `${row.projectPhase}${row.projectWeek ? ` · 第${row.projectWeek}周` : ""}；${Number.isInteger(dailyPreferredHours[date]?.[0]) ? `${String(dailyPreferredHours[date][0]).padStart(2, "0")}:00 开始 IELTS` : "IELTS 1份（任意时段）"}`
                : `${row.projectPhase}${row.projectWeek ? ` · 第${row.projectWeek}周` : ""}；当日不排 IELTS`;
        } else if (weekday === 3) {
          row.projectType = "学务";
          row.projectModule = "书报课程";
          row.projectPlan = placed >= 2
            ? "IELTS 2份（任意时段）；中午坐车回中央；书报讨论；晚上返回"
            : placed === 1
              ? "IELTS 1份（任意时段）；中午坐车回中央；书报讨论；晚上返回"
              : "中午坐车回中央；书报讨论；晚上返回；当日不排 IELTS";
        }
      }

      // 题库见底时实际份数可能少于周规则；时段要按实际份数决定，
      // 否则最后一天只剩 1 套也会被当成「两份日的上午场」排到 08:00。
      for (let index = 0; index < placed; index += 1) {
        const paper = queue[nextTest++];
        // 只有用户明确指定的日期才带具体小时；其余训练均保持任意时段。
        const preferredHour = Number.isInteger(dailyPreferredHours[date]?.[index])
          ? dailyPreferredHours[date][index]
          : null;
        const preferredPeriod = dailyPreferredPeriods[date]?.[index] || "";
        const timeLabel = Number.isInteger(preferredHour)
          ? `${String(preferredHour).padStart(2, "0")}:00–${preferredHour + 4}:00`
          : preferredPeriod || "任意时段";
        const periodLabel = Number.isInteger(preferredHour)
          ? preferredHour < 12 ? "上午" : preferredHour < 17 ? "下午" : "晚上"
          : preferredPeriod || "任意时段";
        row.trainingItems.push({
          id: `full-${date}-${paper.code}`, order: index + 1, kind: "full",
          label: `完整真题 · ${periodLabel}`,
          title: paper.title, cambridge: paper.code, full: paper.title,
          module: `${timeLabel}｜听力40分钟 + 阅读60分钟 + 写作60分钟 + 口语15分钟 + 整理60分钟`,
          duration: "3小时55分钟（预留4小时）",
          detail: "完整计时175分钟，完成后独立留1小时整理；剩余5分钟缓冲",
          preferredHour, preferredPeriod, blockHours: 4, durationMinutes: 235, status: "未开始",
        });
      }
      if (row.trainingItems.length) {
        row.ieltsPlan = row.trainingItems.map((item) => `${item.label} ${item.cambridge}`).join("；");
        row.ieltsModule = `每套听读写说175分钟 + 整理60分钟；当日 IELTS 总时间：${row.trainingItems.length * 235}分钟，预留${row.trainingItems.length * 4}小时`;
        row.cambridge = row.trainingItems.map((item) => item.cambridge).join(" + ");
      }
      row.limits = traveling
        ? `${travelPeriod.label}：不排雅思与实验`
        : count === 0
          ? "当日不排 IELTS"
          : count >= 2
          ? dailyPreferredPeriods[date]?.length
            ? `当日2份：${dailyPreferredPeriods[date].join("、")}各1份；每套独立整理；当日 IELTS 预留8小时`
            : "当日2份：均为任意时段；每套独立整理；当日 IELTS 预留8小时"
          : dailyPreferredHours[date]?.[0] < 12
            ? "当日上午1份 IELTS；预留4小时"
            : Number.isInteger(dailyPreferredHours[date]?.[0])
              ? "当日晚上1份 IELTS；预留4小时"
              : "当日任意时段1份 IELTS；预留4小时";
      if (nextTest === queue.length) row.limits = `完成剩余真题；当日IELTS预留${row.trainingItems.length * 4}小时，之后不再排新真题`;
      if (date === catchUpDate) {
        row.trainingItems = catchUpCodes.map((code, index) => {
          const { title } = testBank.find((paper) => paper.code === code);
          const includesListening = !movedListening.has(code);
          return {
            id: `catchup-${date}-${code}`, order: index + 1, kind: "mixed",
            label: `${includesListening ? "听力／" : ""}口语／写作补练 · 任意时段`, title, cambridge: code, full: title,
            module: `任意时段｜${includesListening ? "听力40分钟 + " : ""}口语15分钟 + 写作60分钟 + 整理60分钟`,
            duration: includesListening ? "2小时55分钟" : "2小时15分钟",
            durationMinutes: includesListening ? 175 : 135, blockHours: 3, preferredHour: null,
            status: "未开始",
          };
        });
        row.cambridge = catchUpCodes.join(" + ");
        row.ieltsPriority = "固定";
        row.ieltsPlan = row.trainingItems.map((item) => `${item.cambridge} ${item.label}`).join("；");
        row.ieltsModule = "五份口语和写作；仅C11T3、C12T4含听力。每份整理60分钟；当日 IELTS 总时间：12小时35分钟";
        row.limits = row.ieltsModule;
        row.projectPlan = `${row.projectPhase}；当日 IELTS 5份补练（任意时段），实验按进度安排`;
      }
      if (listeningDays[date]) {
        for (const [code, parts, minutes] of listeningDays[date]) {
          row.trainingItems.push({
            id: `listening-${date}-${code}`, order: row.trainingItems.length + 1, kind: "supplement",
            cambridge: code, title: `${code} 听力 ${parts}`, label: `听力 ${parts} · 任意时段`,
            module: `任意时段｜听力${minutes}分钟 + 整理${minutes}分钟`,
            duration: `${2 * minutes}分钟（含整理）`, durationMinutes: 2 * minutes,
            preferredHour: null, blockHours: Math.ceil(2 * minutes / 60), status: "未开始",
          });
        }
        row.cambridge = row.trainingItems.map((item) => item.cambridge).join(" + ");
        row.ieltsPriority = "固定";
        row.ieltsPlan = row.trainingItems.map((item) => item.title).join("；");
        row.limits = row.ieltsModule = "仅听力：六个Part约60分钟，另留60分钟整理，共2小时";
        row.projectPlan = row.projectPlan.replace("当日不排 IELTS", "仅听力补练");
      }
      if (reviewDates.has(date)) {
        for (const [id, title] of [["writing", "作文笔记整理背诵"], ["speaking", "GPT口语整理复习"]]) {
          row.trainingItems.push({
            id: `review-${date}-${id}`, order: row.trainingItems.length + 1, kind: "review",
            title, label: "笔记复习 · 任意时段", module: `任意时段｜${title}`,
            duration: "建议30分钟", durationMinutes: 30, preferredHour: null, blockHours: 1, status: "未开始",
          });
        }
        row.ieltsPriority = "固定";
        const review = "作文笔记整理背诵、GPT口语整理复习";
        row.ieltsPlan = placed ? `${row.ieltsPlan}；${review}` : review;
        row.limits = row.ieltsModule = placed ? "1份完整模考（预留4小时）＋两项复习（各建议30分钟）" : "只做两项复习（各建议30分钟），不做模考";
        row.projectPlan = placed ? `${row.projectPlan}；另有两项复习` : row.projectPlan.replace("当日不排 IELTS", "仅作文与口语复习");
      }
      if (date === "2026-12-07") {
        row.ieltsPlan = "身体不适休息；当日不排 IELTS";
        row.ieltsModule = restart ? "休息；未完成真题从12/19继续" : "休息；C13T2、C13T3 顺延至12/8";
      }
      mainPlan.push(row);
    }
    return { mainPlan, scheduledCodes: queue.slice(0, nextTest).map(({ code }) => code), remainingCodes: queue.slice(nextTest).map(({ code }) => code) };
  }

  const { mainPlan, scheduledCodes, remainingCodes } = buildPlan();

  window.IELTS_PLANNER_DATA = {
    generatedAt: "2026-11-28T00:00:00.000+08:00",
    source: "12/19起续排未完成的真题，默认从C13T2开始；保留听力补练、复习及休息日。",
    mainPlan, dailyTemplates: [], projectCatalog,
    weekendStart, carryoverFrom, buildWeekendPlan: buildPlan,
    buildPriorPlan: () => buildPlan(new Set(), false).mainPlan,
    autoPlan: { startDate, recordStartDate, resetFromDate, routineStartDate, endDate: mainPlan.at(-1).date, examDate, travelPeriod, weeklyPaperCounts, fullPaceStartDate, fullPaceWeeklyPaperCounts, dailyPaperCounts, dailyPreferredHours, dailyPreferredPeriods, minDailyPapers: 0, maxDailyPapers: 2 },
    researchPhases: [
      { name: "Raith 学习", startDate: routineStartDate, endDate: "2026-11-02", activeDays: 7 },
      { name: "EBeam Fin 实验", startDate: "2026-11-03", endDate: "2026-11-28", activeDays: 21 },
    ],
    testBank: {
      range: "Cambridge 11–21", perBook: 4, total: testBank.length,
      excludedCodes, scheduled: scheduledCodes.length, scheduledSlots: mainPlan.reduce((sum, row) => sum + row.trainingItems.length, 0),
      scheduledCodes, remainingCodes, retakeCodes: [],
    },
    planVersion: "2026-12-19-weekend-v54",
    recordStartDate,
    resetFromDate,
  };
})();
