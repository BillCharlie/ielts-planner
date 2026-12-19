(function () {
  const PASSWORD = "Bill";
  const ACCESS_KEY = "ieltsPlannerAccessSaved";
  const STATE_KEY = "ieltsPlannerStateV1";
  const TOKEN_KEY = "ieltsPlannerCloudToken";
  const API_BASE_KEY = "ieltsPlannerApiBase";
  const API_BASE = resolveApiBase();
  const HOURS = Array.from({ length: 18 }, (_, index) => index + 6);
  const EXPERIMENT_MODULES = ["制程", "量测", "TCAD", "光罩"];
  const ACADEMIC_MODULES = ["课程", "书报课程", "组会", "研讨会"];
  const ALL_PLAN_MODULES = [...EXPERIMENT_MODULES, ...ACADEMIC_MODULES];
  const RESEARCH_GATES = [
    { id: "g1", code: "G1", name: "Process Ready", date: "2026-10-14", proof: "Fin lithography + etch recipe freeze；linewidth、etch depth、sidewall 有记录", pass: "进入正式 D / E-mode device", miss: "8 月毕业风险开始上升" },
    { id: "g2", code: "G2", name: "Device Ready", date: "2026-12-15", proof: "第一批 D-mode + E-mode Fin 完成，并开始 electrical measurement", pass: "Plan A 维持绿灯", miss: "8 月毕业进入黄灯" },
    { id: "g3", code: "G3", name: "Data Ready", date: "2027-03-31", proof: "Id–Vg / Id–Vd / Vth / Ron / leakage / C–V / Ohmic / TCAD comparison 齐全", pass: "7–8 月毕业仍然现实", miss: "停止硬追，正式切换 Plan B" },
    { id: "g4", code: "G4", name: "Thesis Ready", date: "2027-05-31", proof: "完整硕论初稿已交给老师，口试简报框架建立", pass: "送审并安排 7 月口试", miss: "口试顺延到秋季" },
  ];
  const APPLICATION_GATES = [
    { id: "a1", code: "A1", name: "Immediate EU Deadlines", date: "2026-12-15", displayDate: "EPFL／Ghent 已提交 · 12/15 Ghent 截止确认", proof: "EPFL EDEE 与 BESCAPE DC6 均已送出；保存寄件记录并追踪回信或补件", pass: "两项近期申请都已完成，转入追踪状态", miss: "DC6 12/15 前仍须确认附件完整与申请已寄达" },
    { id: "a4", code: "A4", name: "HK Target Pair", date: "2027-06-01", displayDate: "12/13 Kevin＋Yi 导师材料 · 1月底正式申请", proof: "普通博士路线，不参加HKPFS；两位导师各有独立CV、研究匹配页与定制联系信", pass: "12/13完成两位导师材料提交，雅思出分后1月底正式申请；5/31与6/01只作最终截止", miss: "不再扩充其他香港目标，也不等待最终截止才联系导师" },
    { id: "a2", code: "A2", name: "Europe Target Portfolio", date: "2027-05-20", displayDate: "固定日期不变 · 新增老师依窗口插入", proof: "EPFL与Ghent已提交；Kuball、HK、Padua沿用既定时间；新增老师依硬截止、资金窗口与联系前置条件推进", pass: "先处理Glasgow奖学金链，再推进Twente／IMiF及其余新增询问", miss: "Moran与Wasige不同时寄；无公开职缺者只先询问funding与2027 opening" },
    { id: "a3", code: "A3", name: "Taiwan PhD Ready", date: "2027-03-15", displayDate: "1/5–6 联系完成 · 1/13–20 约谈 · 春季报名待公告", proof: "116学年度博士考试入学：清大黄敬源、交大吴添立／李义明、台大吴肇欣四位目标的 CV、研究计划、成绩单与推荐信备齐", pass: "依黄敬源→吴添立→李义明→吴肇欣顺序推进；核对116正式简章并在开放后两天内提交", miss: "按学校正式截止补齐；2027时程仍待公告，不沿用秋季甄试日期" },
  ];
  // 香港申请的固定日期节点。只种一次，之后可自行改日期或删除（见 PlanningTasks.seedMilestones）。
  // 阶段一（11—12月）不需要雅思；阶段二（出分后）才正式主投。
  // ---- 每周导师研究／套磁准备 --------------------------------------------
  // 这是排班的唯一来源：甘特图的「导师研究」与日历／日计划的节点都由它产生，
  // 不另外维护一份，避免两边讲不一样的话。
  // batch 1=GaN power device（TCAD／制程／可靠性）2=转换器／电源电路 3=GaN RF（只欧洲）
  const FRANCE_APPLICATIONS = [
    { id: "eu-adv-fr-farid-medjdoub", school: "Lille · IEMN WIND", name: "Farid Medjdoub", date: "2026-12-19", previousDate: "2026-12-09",
      email: "farid.medjdoub@iemn.fr", focus: "1200 V normally-off GaN-on-Si、back barrier 与缓冲层陷阱",
      note: "读 Abid 2021、2022 后附 CV 和 RP，询问 2027 功率开关题目及 ENGSYS 博士合约。2026 公告是 RF PIN 二极管，不是这份 RP 的职缺。导师同意后再按当届表格与 ADUM 流程办理。",
      url: "https://egengsys.univ-lille.fr/en/before-phd/application-to-a-phd",
      follow: "2027-01-15", next: "若未回复，跟进一次；核对 2027 ENGSYS 题目，不沿用 2026 年截止。" },
    { id: "eu-adv-fr-laplace-richardeau", school: "Toulouse · LAPLACE", name: "Frédéric Richardeau", date: "2026-12-19", previousDate: "2026-12-11",
      email: "frederic.richardeau@laplace.univ-tlse.fr", focus: "低压 p-GaN HEMT 可靠性、陷阱诊断与 48 V 栅极驱动",
      note: "读完笔记中的三篇论文后，寄 CV 和 RP 给 Richardeau，同一封抄送 LAAS 的 David Trémouilles。询问 2027 共同指导与 GEETS／CIFRE 经费；旧的 TCAD 招聘不是本轮职缺。",
      url: "https://www.laplace.univ-tlse.fr/en/cs-en/",
      follow: "2027-01-16", next: "假期后若两人都未回复，在原联络信跟进一次；若已有一位回复，沿同一封信讨论。" },
    { id: "eu-adv-fr-cea-leti", school: "Grenoble · CEA-Leti", name: "Charlotte Le Royer（转介人选）", date: "2026-12-16", previousDate: "2026-12-14",
      focus: "多通道 GaN Fin-HEMT 的栅极、侧壁迁移率与 3D TCAD",
      note: "备妥 CV、RP、求职信；核实 Le Royer 联系方式后，请她转介项目负责人。2026-42693 是 2027 年 3 月开始的六个月 M2 实习，不申请实习。询问未参加实习能否申请相关博士，以及 2027 年 9 月指开放申请还是入学。",
      url: "https://www.emploi.cea.fr/job/emploi-developpement-de-transistors-fin-hemt-gan-multicanaux-avances-pour-datacenters-ia_42693.aspx?LCID=2057",
      follow: "2026-12-23", next: "若未回复，在原邮件跟进一次；已有回复则取消，不另行群发。" },
    { id: "eu-adv-fr-laas-morancho", school: "Toulouse · LAAS-CNRS ISGE", name: "Frédéric Morancho", date: "2026-12-16", previousDate: "2026-12-15",
      email: "frederic.morancho@laas.fr", focus: "常关型 GaN 功率器件：纳米结构 p-GaN 栅极、再生长界面与 TCAD",
      note: "读 Rouly 论文后只寄 Morancho，附 CV、RP；可提 Patrick Austin 共同指导，不另寄一封。询问 2027 题目与 36 个月经费；追踪 LAAS／CNRS／GEETS，不投现有 RF 题目。",
      url: "https://www.laas.fr/en/teams/isge/composants-et-fonction-de-puissance/",
      follow: "2027-01-14", next: "若未回复，跟进一次并复查 LAAS、CNRS UPR8001 与 GEETS 职缺。" },
  ];
  const OUTREACH_ROSTER = [
    { date: "2026-11-24", batch: 1, lane: "欧洲", who: "Elison Matioli", where: "EPFL POWERlab", tier: "已寄出", why: "联系／申请已完成；保留回信与补件追踪" , advisors: ["eu-adv-ch-matioli"], done: true },
    { date: "2026-11-29", batch: 1, lane: "欧洲", who: "Benoit Bakeroot", where: "Ghent · BESCAPE DC6", tier: "已提交", why: "申请已完成；12/15前只确认寄达、附件与后续补件" , advisors: ["eu-adv-be-bakeroot"], done: true },
    { date: "2026-12-02", batch: 1, lane: "欧洲", who: "David Moran", where: "University of Glasgow", tier: "优先联系", why: "先确认normally-off GaN／atomic-layer-etching题目与funding；衔接1/31奖学金流程" , advisors: ["eu-adv-uk-david-moran"] },
    { date: "2027-01-10", previousDate: "2026-12-07", batch: 1, lane: "欧洲", who: "Ray Hueting", where: "University of Twente", tier: "资金询问", why: "询问2027 GaN device／TCAD opening；目前未查到Hueting名下公开职缺" , advisors: ["eu-adv-nl-ray-hueting"] },
    { date: "2026-12-10", previousDate: "2026-12-08", batch: 1, lane: "欧洲", who: "Andrzej Taube", where: "Lukasiewicz-IMiF", tier: "高匹配询问", why: "对接WBG Pilot Line、p-NiO normally-off gate、buffer-free与vertical GaN，询问博士资金" , advisors: ["eu-adv-pl-andrzej-taube"] },
    { date: "2026-12-10", batch: 1, lane: "欧洲", who: "Martin Kuball", where: "University of Bristol · CDTR", tier: "提交", why: "提交定制材料，聚焦GaN器件热管理、可靠性、陷阱与电热量测" , advisors: ["eu-adv-uk-martin-kuball"] },
    { date: "2026-12-13", previousDate: "2026-12-15", batch: 1, lane: "HK", who: "Kevin J. Chen", where: "HKUST", tier: "普通PhD提交", why: "提交定制信＋CV＋一页研究匹配摘要；询问2027 Fall funded PhD quota" , advisors: ["hk-adv-hkust-kevin"] },
    { date: "2026-12-13", previousDate: "2026-12-15", batch: 1, lane: "HK", who: "Yi Zhang", where: "PolyU", tier: "普通PhD提交", why: "提交定制信＋CV＋research proposal摘要；询问PRPgS／导师资助名额" , advisors: ["hk-adv-polyu-yizhang"] },
    { date: "2026-12-22", previousDate: "2026-12-16", batch: 1, lane: "欧洲", who: "Edward Wasige", where: "University of Glasgow", tier: "条件备选", why: "仅在Moran无正面回覆或方向不合时联系，避免同校同时投递显得方向分散" , advisors: ["eu-adv-uk-edward-wasige"] },
    { date: "2027-01-10", previousDate: "2026-12-17", batch: 1, lane: "欧洲", who: "Samaneh Sharbati", where: "University of Southern Denmark", tier: "资金询问", why: "询问CHIPS of Europe／vertical GaN后续博士资金；SDU无公开职缺时不能直接正式申请" , advisors: ["eu-adv-dk-samaneh-sharbati"] },
    { date: "2027-01-13", previousDate: "2026-12-18", batch: 1, lane: "欧洲", who: "Enrique Maset", where: "University of Valencia", tier: "资金询问", why: "确认2027指导与funding；正式2027/28申请日期尚未公布" , advisors: ["eu-adv-es-enrique-maset"] },
    { date: "2026-12-22", batch: 1, lane: "欧洲", who: "Matteo Meneghini", where: "University of Padua", tier: "简章待公布", why: "先联系研究契合；追踪 43rd cycle Information Engineering 正式 call" , advisors: ["eu-adv-it-meneghini"] },
    { date: "2027-01-07", previousDate: "2027-01-05", batch: 1, lane: "欧洲", who: "Niklas Rorsman", where: "Chalmers University of Technology", tier: "2027机会询问", why: "节后询问C3NiT后续计划、successor funding与GaN power device博士名额" , advisors: ["eu-adv-se-niklas-rorsman"] },
    { date: "2027-01-13", previousDate: "2027-01-07", batch: 1, lane: "欧洲", who: "Xavier Perpiñà", where: "IMB-CNM-CSIC／UAB", tier: "结果更新后联系", why: "带入12/20后的新器件结果，询问thermal imaging／degradation方向与2027 funding" , advisors: ["eu-adv-es-xavier-perpina"] },
    { date: "2027-01-05", previousDate: "2027-02-08", batch: 1, lane: "台湾", who: "黄敬源 Roy King-Yuen Wong", where: "NTHU", tier: "优先 1", why: "台湾首选：wide-bandgap power／RF device、GaN-on-Si、制程、模型、可靠度与热管理都能接上现有研究" , advisors: ["tw-adv-nthu-kywong"] },
    { date: "2027-01-05", previousDate: "2027-02-15", batch: 1, lane: "台湾", who: "吴添立 Tian-Li Wu", where: "NYCU", tier: "优先 2", why: "p-GaN gate 可靠性＋AI 辅助器件设计；以 U-Net 建模与双通道 Tri-gate 经验切入" , advisors: ["tw-adv-nycu-tlwu"] },
    { date: "2027-01-06", previousDate: "2027-02-22", batch: 1, lane: "台湾", who: "李义明 Yi-Ming Li", where: "NYCU", tier: "优先 3", why: "器件模拟／TCAD、统计变异与机器学习辅助设计；聚焦模型与实验结构的衔接" , advisors: ["tw-adv-nycu-ymli"] },
    { date: "2027-01-06", previousDate: "2027-03-01", batch: 1, lane: "台湾", who: "吴肇欣 Chao-Hsin (Wayne) Wu", where: "NTU · IOED Lab", tier: "优先 4", why: "双通道 Fin-HEMT small-signal／compact model 与现有结构直接重叠；确认博士主线能否延伸到 power switching" , advisors: ["tw-adv-ntu-chwu"] },
    ...FRANCE_APPLICATIONS.map((f) => ({ date: f.date, previousDate: f.previousDate, batch: 1, lane: "欧洲", who: f.name, where: f.school,
      tier: "博士询问", why: f.note, advisors: [f.id] })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const BATCH_LABEL = { 0: "节点", 1: "第一批", 2: "第二批", 3: "第三批" };
  const ACTIVE_OUTREACH = OUTREACH_ROSTER.filter((r) => r.date >= "2026-12-07" && !r.done);
  const FIXED_SEND_IDS = {
    "eu-adv-uk-martin-kuball": "eu:bristol-kuball-submit-v1",
    "hk-adv-hkust-kevin": "hk:email-kevin-v2", "hk-adv-polyu-yizhang": "hk:email-yi-v2",
    "eu-adv-it-meneghini": "eu:padua-contact-v1",
  };
  const rosterId = (r) => `roster9:${r.previousDate || r.date}:${r.advisors[0]}`;
  const sendId = (r) => FIXED_SEND_IDS[r.advisors[0]] || rosterId(r);
  function prepDate(date, daysBefore) {
    const d = new Date(date + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - daysBefore);
    return d.toISOString().slice(0, 10);
  }

  const PREP_DAYS = {
    "tw-adv-nthu-kywong": "2026-12-28",
    "tw-adv-nycu-tlwu": "2026-12-29",
    "tw-adv-nycu-ymli": "2026-12-29",
    "tw-adv-ntu-chwu": "2026-12-30",
    "eu-adv-se-niklas-rorsman": "2026-12-30",
  };
  function outreachPrepDate(row, daysBefore) {
    return PREP_DAYS[row.advisors[0]] || prepDate(row.date, daysBefore);
  }

  function rosterForMonth(month) {
    const prefix = `${month.replace("/", "-")}-`;
    return OUTREACH_ROSTER.filter((row) => row.date.startsWith(prefix));
  }

  // 甘特格内的紧凑排班：一行一周，看得出「这周找谁」。
  function outreachRosterMarkup(month) {
    const rows = rosterForMonth(month);
    if (!rows.length) return "";
    return `<div class="outreach-roster">
      <span class="outreach-roster-title">本月导师研究 · 按截止排序</span>
      <ol>${rows.map((row) => `
        <li class="batch-${safeAttr(String(row.batch))}">
          <span class="outreach-week">${safe(row.date.slice(5).replace("-", "/"))}</span>
          <span class="outreach-batch">${row.date >= "2026-12-07" ? "寄信" : safe(BATCH_LABEL[row.batch] || "")}</span>
          ${!row.advisors?.length
            ? `<span class="outreach-who">${safe(row.who)}</span>`
            : `<button type="button" class="outreach-who is-link" data-goto-advisor="${safeAttr(row.advisors[0])}" title="跳到 PhD 申请页的 ${safeAttr(row.who)}">${safe(row.who)}</button>`}
          <span class="outreach-where">${safe(row.where)}${row.tier === "—" ? "" : ` · ${safe(row.tier)}`}</span>
        </li>`).join("")}</ol>
    </div>`;
  }

  const LEGACY_ROSTER_IDS = ["2026-10-12", "2026-10-19", "2026-10-26", "2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23", "2026-11-24", "2026-11-25", "2026-11-30", "2026-12-07", "2026-12-14", "2026-12-16", "2026-12-18", "2026-12-21", "2026-12-22", "2026-12-28", "2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25", "2027-02-01", "2027-02-08", "2027-02-15", "2027-02-22", "2027-03-01", "2027-03-08", "2027-03-15", "2027-03-22", "2027-03-29", "2027-04-05", "2027-04-12"]
    .flatMap((date) => ["roster", "roster2", "roster3", "roster4", "roster5", "roster6", "roster7", "roster8"].map((prefix) => `${prefix}:${date}`));

  // 日期与人选重排过，roster:<date> 这组旧 id 的内容已经不对；
  // 让第一笔一次把它们全部退役，避免新旧两份并存。
  function rosterSupersedes(row, index) {
    return index === 0 ? LEGACY_ROSTER_IDS : [];
  }

  const LEGACY_APPLICATION_MILESTONE_IDS = [
    "hk:advisor-longlist", "wave:plan-v5", "radar:group-a", "radar:group-a-people",
    "hk:polyu-docs", "hk:hkpfs-skip", "hk:polyu-submit", "hk:ielts-exam",
    "hk:score-triage", "hk:submit-wave", "hk:cuhk-clearing", "hk:hku-clearing",
    "hk:polyu-deadline", "hk:hkust-deadline",
  ];
  const APPLICATION_MILESTONES = [
    { id: "eu:chalmers-fr3-prep-v1", module: "application", lane: "欧洲", dates: ["2026-12-28", "2026-12-29", "2026-12-30"], text: "Chalmers FR3 GaN MMIC：整理 CV、动机信、论文与成绩单；检查申请入口及附件。此职缺不是 Rorsman 套磁。" },
    { id: "eu:chalmers-fr3-submit-v1", module: "application", lane: "欧洲", date: "2027-01-05", text: "提交 Chalmers FR3 GaN MMIC 博士职缺申请，保存确认回执；官方截止 1/10。联络人为 Christian Fager、Lars Svensson，不是 Niklas Rorsman；寄邮件不能替代系统申请。" },
    { id: "tw:meeting-window-v1", module: "application", lane: "台湾", dates: ["2027-01-13", "2027-01-14", "2027-01-15", "2027-01-16", "2027-01-17", "2027-01-18", "2027-01-19", "2027-01-20"], text: "台湾教授约谈窗口：依回复确认时间；1/20 飞大陆，当天仅按航班前实际空档安排，不视为已约定。" },
    { id: "fr:spring-check-v1", module: "application", lane: "欧洲", date: "2027-03-01", text: "法国春季内部检查：核对 Lille ENGSYS、Toulouse GEETS／CNRS 的 2027 公告；有导师与经费支持再正式申请。向 CEA 核对博士开放时间。" },
    ...FRANCE_APPLICATIONS.map((f) => ({ id: `follow:${f.id}:v1`, date: f.follow, module: "application", lane: "欧洲", text: `${f.school} · ${f.name}：${f.next}` })),
    { id: "foreign:targets-v2", module: "application", lane: "欧洲", date: "2026-11-29", replaces: [...LEGACY_APPLICATION_MILESTONE_IDS, "foreign:targets-v1"],
      text: "海外原定7位目标：HKUST Kevin Chen、PolyU Yi Zhang、EPFL Elison Matioli、Padua Matteo Meneghini、Bristol Matthew Smith／Martin Kuball、Ghent Benoit Bakeroot（BESCAPE DC6）。" },
    { id: "foreign:new-targets-v1", module: "application", lane: "欧洲", date: "2026-11-30",
      text: "新增Glasgow、Twente、IMiF、SDU、Chalmers、Valencia及IMB-CNM老师；原定目标与时间不变，新队列按硬截止、资金窗口和联系前置条件排序。" },
    { id: "eu:epfl-sent-v2", module: "application", lane: "欧洲", date: "2026-11-24", done: true, replaces: ["eu:epfl-round1-v1", "eu:epfl-round2-v1"], text: "EPFL Elison Matioli 已寄出；后续只追踪回信与补件。" },
    { id: "eu:dc6-sent-v3", module: "application", lane: "欧洲", date: "2026-11-29", done: true, replaces: ["eu:dc6-docs-v1", "eu:dc6-package-v2", "eu:dc6-send-v2"], text: "Ghent BESCAPE DC6 已提交；后续只确认寄达、附件与补件。" },
    { id: "eu:dc6-deadline-v1", module: "application", lane: "欧洲", date: "2026-12-11", text: "BESCAPE DC6 12/15硬截止前提前检查：确认申请已寄达、附件完整，并保存寄件记录。" },
    { id: "eu:bristol-kuball-submit-v1", module: "application", lane: "欧洲", date: "2026-12-10", replaces: ["eu:bristol-contact-v1", "eu:bristol-smith-submit-v2"], text: "先提交 Bristol Martin Kuball 定制材料：多通道FinFET的热与可靠性；Matthew Smith保留备选，不同时寄出。" },
    { id: "eu:glasgow-application-v1", module: "application", lane: "欧洲", date: "2027-01-07", text: "Glasgow：若Moran确认愿意支持，完成Academic application与Engineering Scholarship application。" },
    { id: "eu:glasgow-letter-check-v1", module: "application", lane: "欧洲", date: "2027-01-24", text: "Glasgow奖学金前置检查：确认导师已上传supporting letter，并检查两份申请状态。" },
    { id: "eu:glasgow-scholarship-deadline-v1", module: "application", lane: "欧洲", date: "2027-01-31", text: "Glasgow Engineering Scholarship截止；仅在导师支持与申请材料齐全时提交。" },
    { id: "eu:padua-contact-v1", module: "application", lane: "欧洲", date: "2026-12-22", text: "联系 Padua Matteo Meneghini：确认 43rd cycle Information Engineering 是否有 GaN device／TCAD／reliability 题目。" },
    { id: "hk:email-kevin-v2", module: "application", lane: "HK", date: "2026-12-13", replaces: ["hk:email-kevin-v1"], text: "提交 HKUST Kevin J. Chen 导师材料：附CV与一页研究匹配摘要，询问2027 Fall funded PhD quota与PGS支持。" },
    { id: "hk:email-yi-v2", module: "application", lane: "HK", date: "2026-12-13", replaces: ["hk:email-yi-v1"], text: "提交 PolyU Yi Zhang 导师材料：附CV与research proposal摘要，询问PRPgS／导师资助名额。" },
    { id: "hk:pair-docs-v1", module: "application", lane: "HK", date: "2027-01-08", text: "补齐两校普通PhD正式申请材料：成绩单、研究摘要、成果附件与推荐人资料。" },
    { id: "hk:ielts-exam-v2", module: "application", lane: "HK", date: "2027-01-15", text: "雅思二战：目标 overall 6.5；HKUST 要求 overall 6.5 且各项 5.5。" },
    { id: "hk:score-and-submit-v1", module: "application", lane: "HK", date: "2027-01-29", text: "雅思出分后主投 HKUST Kevin Chen 与 PolyU Yi Zhang；两校均按 rolling 节奏尽早送出。" },
    { id: "eu:padua-call-check-v1", module: "application", lane: "欧洲", date: "2027-04-15", text: "检查 Padua 43rd cycle 正式简章；2027 截止尚未公布，不沿用旧日期当成硬截止。" },
    { id: "eu:padua-expected-v1", module: "application", lane: "欧洲", date: "2027-05-20", text: "Padua 申请内部预留日：上一届主轮为 5/20 13:00；仅作预计，正式日期以 43rd cycle 公告为准。" },
    { id: "hk:polyu-deadline-v2", module: "application", lane: "HK", date: "2027-05-31", text: "PolyU EEE Sep 2027 正式截止：Yi Zhang。" },
    { id: "hk:hkust-deadline-v2", module: "application", lane: "HK", date: "2027-06-01", text: "HKUST ECE Fall 2027 非本地正式截止：Kevin J. Chen；rolling admission，不等到最后一天。" },
  ].concat(
    // 每周导师研究节点由 OUTREACH_ROSTER 产生：甘特排班与日历节点同一份名单。
    OUTREACH_ROSTER.filter((r) => !FIXED_SEND_IDS[r.advisors[0]]).map((row, index) => ({
      id: rosterId(row),
      module: "application",
      lane: row.lane,
      date: row.date,
      replaces: rosterSupersedes(row, index),
      text: `${row.date >= "2026-12-07" ? "寄信" : BATCH_LABEL[row.batch]}：${row.who}（${row.where}${row.tier === "—" ? "" : ` · ${row.tier}`}）—— ${row.why}`,
      done: Boolean(row.done),
    })),
    ACTIVE_OUTREACH.flatMap((r) => [2, 1].map((n) => ({
      id: `outreach-prep:${r.advisors[0]}:${n}`, module: "application", lane: r.lane,
      date: outreachPrepDate(r, n), text: `${r.who}${r.tier === "条件备选" ? "（仅在 Moran 无正面回复时）" : ""}：${n === 2 ? "核对题目、论文与经费问题" : "定稿联系信，核对收件人与附件"}。`,
    }))),
  );
  const GATE_GANTT_MONTHS = ["2026-09", "2026-10", "2026-11", "2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05", "2027-06"];
  const RESEARCH_GANTT_BARS = [
    { gateId: "g1", start: "2026-09-07", end: "2026-10-14", lane: 1 },
    { gateId: "g2", start: "2026-10-15", end: "2026-12-15", lane: 1 },
    { gateId: "g3", start: "2026-12-16", end: "2027-03-31", lane: 1 },
    { gateId: "g4", start: "2027-04-01", end: "2027-05-31", lane: 1 },
  ];
  const APPLICATION_GANTT_BARS = [
    { gateId: "a1", start: "2026-11-24", end: "2026-12-15", lane: 1 },
    { gateId: "a4", start: "2026-12-11", end: "2027-06-01", lane: 1 },
    { gateId: "a2", start: "2026-11-24", end: "2027-05-20", lane: 2 },
    { gateId: "a3", start: "2027-02-01", end: "2027-04-30", lane: 3 },
  ];
  const GANTT_LANES = {
    research: ["制程", "TCAD", "Cadence"],
    external: ["IEDMS", "IWN", "ISPSD"],
    application: ["台湾", "HK", "欧洲"],
  };
  // Modules shared by the monthly Gantt (research view) and the 计划安排 board.
  // ielts has a single implicit lane (empty string).
  const PLAN_MODULES = [
    { key: "research", label: "研究主线", lanes: ["制程", "TCAD", "Cadence"] },
    { key: "ielts", label: "IELTS", lanes: [""] },
    { key: "external", label: "会议／论文", lanes: ["IEDMS", "IWN", "ISPSD"] },
    { key: "application", label: "PhD 申请", lanes: ["台湾", "HK", "欧洲"] },
  ];
  const ROADMAP_MONTHS = [
    ["2026/08", "Process R&D",
      { 制程: "Fin exposure / etch DOE 起步" },
      "二战改期 2027/1/15；L/R 计时诊断",
      { IEDMS: "figure inventory 整理" },
      { HK: "海外目标尚未收敛（历史记录）" },
      "A / B 正常推进"],
    ["2026/09", "Recipe freeze",
      { 制程: "10/1 起 Raith 一周，10/8 起 EBeam Fin 实验三周", TCAD: "9/20 前完成含 AlN spacer 的 PGaN Emode 与普通 Dmode 基本 model IV 模拟" },
      "核心训练（听读写说）；按周表推进",
      { IEDMS: "9/15 出结果" },
      { HK: "香港目标收敛为 HKUST Kevin Chen＋PolyU Yi Zhang" },
      "G1 随实验顺延至 10/15"],
    ["2026/10", "Device launch",
      { 制程: "10 月中完成测试制程（Litho+Etch）；10 月底开始元件制程", TCAD: "依实际磊晶结构与氧化层厚度进一步模拟 PGaN Emode／Dmode（重点能带 + 导通电场）" },
      "维持训练；错题与口语素材整理",
      { IEDMS: "10/15–10/20 做海报；10/23 参加报告", IWN: "10/25–11/1 做海报" },
      { HK: "准备 Kevin Chen／Yi Zhang 两版材料", 台湾: "台湾名单收敛为黄敬源、吴添立、李义明、吴肇欣", 欧洲: "确认原五位目标；整理11/30新增教授资料" },
      "A：正式 wafer 已开始"],
    ["2026/11", "Fabrication sprint",
      { 制程: "元件制程与第一批 Fin", TCAD: "开始模拟 BV" },
      "题库已刷完；转专项弱项与全真模考节奏",
      { IWN: "11/8–11/13 会议", ISPSD: "11/1 开始写稿；11/11 开放投稿；11/20 第一版给老师" },
      { 台湾: "台湾四位目标确认；依清大黄敬源→交大吴添立→交大李义明→台大吴肇欣准备", 欧洲: "EPFL 与 Ghent 已提交；转入回信与补件追踪" },
      "B 最晚延至 12 月"],
    ["2026/12", "First data",
      { 制程: "electrical measurement；C–V / Regrowth", Cadence: "Cadence 开始" },
      "每日一份完整真题；准备 2027/1/15 考试",
      { ISPSD: "12/16 截稿" },
      { HK: "12/11–12 准备；12/13寄 Kevin Chen／Yi Zhang", 台湾: "12/28–30 备妥四位老师文书，1/5起寄出", 欧洲: "12/10 Kuball、Taube；12/16 CEA、Morancho；12/19 Lille、LAPLACE；12/22 Padua、Wasige（条件）；12/25–1/4外出，12/28–30只备文书" },
      "12/15 通过 G2"],
    ["2027/01", "Diagnose",
      { 制程: "分析第一批结果；重测异常 device", Cadence: "电路／版图推进" },
      "",
      {},
      { HK: "1/15 雅思；出分后主投 Kevin Chen／Yi Zhang", 台湾: "1/5 黄敬源、吴添立；1/6 李义明、吴肇欣；1/13–20约谈窗口", 欧洲: "1/5 Chalmers正式申请；1/7 Rorsman；1/10 Hueting、Sharbati；1/13 Perpiñà、Maset；Glasgow既有节点保留" },
      "A：只做有限补实验"],
    ["2027/02", "Controlled iteration",
      { 制程: "第二轮 device／必要补测", TCAD: "TCAD–experiment comparison" },
      "",
      {},
      { 台湾: "跟进四位台湾教授回覆，整理约谈结果与春季申请材料", 欧洲: "Matioli／Meneghini／Smith／Kuball／Bakeroot 申请追踪", HK: "HKUST／PolyU 补件与面试" },
      "A：实验开始 freeze"],
    ["2027/03", "Data freeze",
      { 制程: "主要 dataset 收敛" },
      "",
      { ISPSD: "论文投稿或接近投稿" },
      { 台湾: "3/15 四位材料备齐；3 月下旬考试入学报名（待公告）", HK: "只追踪 HKUST／PolyU 回覆", 欧洲: "追踪EPFL回覆与Padua 43rd cycle" },
      "3/31 通过 G3，否则切 B"],
    ["2027/04", "Write",
      { 制程: "只补必要量测" },
      "",
      {},
      { 台湾: "4 月上旬报名收尾；4–5 月考试／口试（待公告）", 欧洲: "检查Padua正式简章；追踪其余欧洲申请" },
      "A：写作主导；B：data 收敛"],
    ["2027/05", "Thesis ready",
      {},
      "",
      {},
      { 台湾: "5 月放榜与报到（待公告）；确定去向", HK: "5/31 PolyU；6/01 HKUST ECE", 欧洲: "Padua 预计 5 月主轮，待正式公告" },
      "A 通过 G4；B 开始主写"],
    ["2027/06", "Defense prep", {}, "", {}, { 台湾: "签证／行政" }, "A：Defense ready；B：30–50%"],
    ["2027/07", "Plan A defense", {}, "", {}, { 台湾: "确认报到节点" }, "A：口试；B：Thesis 60–80%"],
    ["2027/08", "Target graduation", {}, "", {}, { 台湾: "若 A 成功则衔接 PhD" }, "A：目标毕业；B：Thesis final"],
    ["2027/09", "Buffer", {}, "", {}, {}, "B：Defense ready"],
    ["2027/10", "Plan B defense", {}, "", {}, {}, "B：硕士口试"],
    ["2027/11", "Conservative window", {}, "", {}, { 台湾: "PhD 衔接" }, "B：目标毕业"],
    ["2027/12", "Final buffer", {}, "", {}, {}, "B：最晚毕业窗口"],
  ];
  const PHD_REGION_PRESETS = [
    { id: "hk", code: "HK", name: "香港", hint: "固定目标：HKUST Kevin Chen／PolyU Yi Zhang", schools: ["HKUST", "PolyU"] },
    { id: "tw", code: "TW", name: "台湾", hint: "固定四位：黄敬源 → 吴添立 → 李义明 → 吴肇欣", schools: ["NTHU", "NYCU", "NTU"] },
    { id: "eu", code: "EU", name: "欧洲", hint: "原定目标不变；新增老师按硬截止与资金窗口排序", schools: ["EPFL", "University of Padua", "University of Bristol", "Ghent University", "University of Glasgow", "University of Twente", "Lukasiewicz-IMiF", "University of Southern Denmark", "Chalmers University of Technology", "University of Valencia", "IMB-CNM-CSIC／UAB"].concat(FRANCE_APPLICATIONS.map((f) => f.school)) },
  ];
  // 研究链：多通道／Tri-gate GaN HEMT → p-GaN reliability → device design/TCAD/fabrication
  // → gate driver / PMIC → 48→24 V DC-DC。匹配度按这条链判断，不是只看「有没有做 GaN」。
  // studyOrder 1–6 是建议逐个拆论文的顺序；只种一次，之后可自行改或删（见 seedPhdAdvisors）。
  const PHD_ADVISOR_SEEDS = [
    ...FRANCE_APPLICATIONS.map((f, index) => ({ ...f, region: "eu", tier: "", match: "", cvDone: true,
      studyOrder: 16 + index, status: "准备联系" })),
    { id: "hk-adv-hku-yuhao", school: "HKU", name: "Yuhao Zhang 张宇昊", tier: "S+", match: "9.5", studyOrder: 1,
      focus: "multi-channel GaN、Fin power transistor、device physics、reliability、ML-assisted co-design",
      note: "最对味：MC²-HEMT 本身就是 multi-channel AlGaN/GaN power switch。切入角度写 multi-channel 架构＋physics-constrained TCAD＋reliability →低压功率转换，别写 I am interested in GaN devices。注意他近期往 vertical GaN／Ga₂O₃／UWBG 高压延伸，未必照做低压 p-GaN —— 这点值得直接问。",
      url: "https://ece.hku.hk/people/y-zhang/" },
    { id: "hk-adv-hkust-kevin", school: "HKUST", name: "Kevin J. Chen 陈敬", tier: "S+", match: "9.5", studyOrder: 1,
      focus: "GaN power HEMT、E-mode、MIS-HEMT、gate dielectric reliability、power device & IC",
      note: "香港固定目标之一。p-GaN／E-mode／MIS-HEMT／multi-channel 与你的器件链高度重叠。HKUST ECE 2027 Fall 非本地正式截止为 2027/06/01，rolling admission；雅思要求 overall 6.5、各项至少 5.5。1/15 考试出分后尽早投，不等最终截止。",
      url: "https://ece.hkust.edu.hk/eekjchen" },
    { id: "hk-adv-hkust-weijia", school: "HKUST", name: "Weijia Zhang 张薇葭", tier: "S", match: "9", studyOrder: 3,
      focus: "power IC design、gate driver for power switch、integrated DC-DC、smart gate driver IC、WBG application",
      note: "几乎就是你博士后半段本身（gate driver→PMIC→48→24V）。2025 才加入 HKUST。若单独跟她做，要先确认能否保留相当比例的 device-level research，还是主要做 PMIC／driver。",
      url: "https://ece.hkust.edu.hk/eewjzhang" },
    { id: "hk-adv-hkust-manhoi", school: "HKUST", name: "Man Hoi Wong 黄文海", tier: "S", match: "8.5", studyOrder: 4,
      focus: "III-Nitride／UWBG oxide device、semiconductor epitaxy、process integration、fundamental device phenomena",
      note: "想回答「为什么这个 multi-channel／p-GaN 结构有这个电场」「defect／interface／polarization／process 怎么影响 device physics」才找他。与 Kevin Chen 的差别：他偏 materials＋device physics＋epitaxy＋新架构。",
      url: "https://ece.hkust.edu.hk/eemhwong" },
    { id: "hk-adv-polyu-yizhang", school: "PolyU", name: "Yi Zhang 张毅", tier: "A+", match: "8", studyOrder: 2,
      focus: "SiC/GaN power semiconductor reliability、failure analysis、packaging、thermal、AI-enabled diagnostics",
      note: "香港固定目标之一。官方页面明确写正在招 PhD／MPhil／Postdoc，可直接寄 CV 与 research proposal。研究主轴为 power semiconductor reliability、failure analysis、packaging 与 thermal。PolyU EEE Sep 2027 正式截止为 2027/05/31。",
      url: "https://www.polyu.edu.hk/rcre/people/rcre-people/prof-yi-zhang/" },
    { id: "eu-adv-ch-matioli", region: "eu", school: "EPFL", name: "Elison Matioli", tier: "S+", match: "10", studyOrder: 3, status: "已送出",
      email: "elison.matioli@epfl.ch",
      focus: "GaN power devices、multi-channel／tri-gate HEMT、wide-bandgap electronics、microfluidic cooling｜POWERlab",
      note: "欧洲固定目标。你的multi-channel／tri-gate GaN HEMT与POWERlab主线直接重叠；已于2026/11/24寄出，后续只追踪教授回信与补件，不再重复安排2027/04/15第二轮。",
      url: "https://people.epfl.ch/elison.matioli?lang=en" },
    { id: "eu-adv-it-meneghini", region: "eu", school: "University of Padua", name: "Matteo Meneghini", tier: "S+", match: "9.5", studyOrder: 4,
      email: "matteo.meneghini@unipd.it",
      focus: "GaN HEMT reliability、degradation physics、TCAD、III-N device characterization｜Information Engineering",
      note: "欧洲固定目标。Padua Information Engineering 采用资格预审＋面试；2027 的 43rd cycle 正式截止尚未公布。上一届主轮截止为 2026/05/20 13:00，仅将 2027/05/20 设为内部预留日，正式申请必须以 43rd cycle call 为准。",
      url: "https://www.unipd.it/en/contatti/matteo.meneghini" },
    { id: "eu-adv-uk-matthew-smith", region: "eu", school: "University of Bristol", name: "Matthew Smith", tier: "S", match: "9", studyOrder: 5,
      email: "matt.smith@bristol.ac.uk",
      focus: "GaN power transistor、vertical GaN-on-Si、electrical／thermal characterization、device reliability｜School of Physics",
      note: "Bristol备选目标，暂不寄出。Smith与Kuball同属CDTR，Smith学生常由Kuball共同指导，两人可能看到彼此收到的信，因此不同时投。若后续启动Smith版，RP聚焦垂直FinFET制程与栅极稳定性；先等待Kuball回覆再决定。",
      url: "https://www.bristol.ac.uk/people/person/Matthew-Smith-5cb8c645-9bc5-4fd7-9ebc-53614c16f3aa/" },
    { id: "eu-adv-uk-martin-kuball", region: "eu", school: "University of Bristol", name: "Martin Kuball", tier: "S+", match: "9.5", studyOrder: 6,
      email: "Martin.Kuball@bristol.ac.uk",
      focus: "GaN／UWBG器件热管理、device thermography、electrical performance、reliability、traps analysis｜CDTR",
      note: "英国当前首投目标。Bristol官方资料显示他领导Center for Device Thermography and Reliability，长期研究GaN等宽禁带功率／射频器件的温度、热导、电导、traps与可靠性分析。2026/12/10先寄Kuball版，RP聚焦多通道FinFET的热与可靠性；同组Matthew Smith暂缓。",
      url: "https://www.bristol.ac.uk/people/person/Martin-Kuball-fbe447ca-f536-45a0-957e-cc9fe2ea741e/" },
    { id: "eu-adv-be-bakeroot", region: "eu", school: "Ghent University", name: "Benoit Bakeroot", tier: "S+", match: "9.5", studyOrder: 7, status: "已送出",
      email: "benoit.bakeroot@ugent.be",
      focus: "BESCAPE DC6：all-GaN integrated circuit design for point-of-load voltage regulator for space applications",
      note: "欧洲固定目标且申请已提交。BESCAPE MSCA Doctoral Network DC6 为 Ghent University＋University of Oviedo 联合博士，预计 2027/05–10 入职；2026/12/15硬截止前只需确认寄达、附件完整与后续补件。",
      url: "https://www.ugent.be/en/work/scientific/doctoral-fellow-7" },
    { id: "eu-adv-uk-david-moran", region: "eu", school: "University of Glasgow", name: "David Moran", tier: "S", match: "9", studyOrder: 8, status: "准备联系",
      focus: "normally-off GaN、atomic layer etching、GaN HEMT process integration、power device fabrication",
      note: "新增目标中时间最紧。Glasgow Engineering Scholarship 截止为2027/01/31，且须先取得导师支持，由导师上传supporting letter。12/02先联系，确认normally-off GaN／atomic-layer-etching项目、funding和指导意愿；若正面回覆，1月上旬同步完成academic与scholarship两份申请。",
      url: "https://www.gla.ac.uk/schools/engineering/phdopportunities/" },
    { id: "eu-adv-nl-ray-hueting", region: "eu", school: "University of Twente", name: "Ray J. E. Hueting", tier: "A+", match: "8.5", studyOrder: 9, status: "准备联系",
      focus: "semiconductor device physics、power device modeling、GaN／wide-bandgap devices、TCAD",
      note: "1/10联系，询问2027 GaN device／TCAD funded opening。当前查到的Twente BESCAPE 12/31职缺由Thiago Batista Soeiro负责，不是Hueting名下项目，不能混写成Hueting的硬截止；给Hueting的信以研究与资金询问为主。",
      url: "https://people.utwente.nl/r.j.e.hueting" },
    { id: "eu-adv-pl-andrzej-taube", region: "eu", school: "Lukasiewicz-IMiF", name: "Andrzej Taube", tier: "S+", match: "9.5", studyOrder: 10, status: "准备联系",
      email: "andrzej.taube@imif.lukasiewicz.gov.pl",
      focus: "p-NiO normally-off GaN gate、buffer-free GaN、vertical GaN、WBG process pilot line",
      note: "12/10联系。Taube协调WBG Pilot Line（2025–2029），且p-NiO normally-off gate、buffer-free与vertical GaN都与现有制程／器件主线高度重叠；目前没有查到公开博士硬截止，因此重点询问项目内博士资金、合作大学与正式申请入口。",
      url: "https://imif.lukasiewicz.gov.pl/projekty/wide-band-gap-wbg-pilot-line/" },
    { id: "eu-adv-uk-edward-wasige", region: "eu", school: "University of Glasgow", name: "Edward Wasige", tier: "S", match: "9", studyOrder: 11, status: "暂停",
      focus: "vertical／wrap-around GaN FinFET、GaN RF and power electronics、device fabrication",
      note: "Glasgow条件备选，不与David Moran同时寄。仅当Moran在12月中旬前无正面回覆或项目方向不合时，于12/22启动；邮件聚焦wrap-around vertical GaN FinFET，并先确认国际生funding。官方页面要求潜在学生先以CV与简短研究说明进行informal contact。",
      url: "https://special.lib.gla.ac.uk/schools/engineering/staff/edwardwasige/" },
    { id: "eu-adv-dk-samaneh-sharbati", region: "eu", school: "University of Southern Denmark", name: "Samaneh Sharbati", tier: "A", match: "8", studyOrder: 12, status: "准备联系",
      email: "sharbati@sdu.dk",
      focus: "GaN power devices、vertical GaN、cleanroom process、wide-bandgap semiconductor technology",
      note: "1/10联系，询问CHIPS of Europe与vertical GaN项目是否衍生2027 funded PhD。SDU没有公开职缺时不接受unsolicited formal application，因此这一步只做研究／资金询问；另须提前确认成绩换算与博士入学门槛。",
      url: "https://portal.findresearcher.sdu.dk/en/persons/samaneh-sharbati/" },
    { id: "eu-adv-es-enrique-maset", region: "eu", school: "University of Valencia", name: "Enrique Maset Sancho", tier: "A", match: "8", studyOrder: 13, status: "准备联系",
      email: "enrique.maset@uv.es",
      focus: "power electronics、GaN converters、high-frequency power conversion、device application",
      note: "1/13联系，确认2027是否亲自收博士与可用funding。2027/28正式日期尚未公布；上一轮普通预注册为2026/05/05–06/23，只用来预留春季材料窗口，不当作新一轮硬截止。此目标研究匹配尚可，但资金与指导连续性须先确认。",
      url: "https://www.uv.es/uvweb/doctoral-electronic-engineering/en/admission-enrolment/admissions-/preregistration-calendar-1286009026039.html" },
    { id: "eu-adv-se-niklas-rorsman", region: "eu", school: "Chalmers University of Technology", name: "Niklas Rorsman", tier: "A+", match: "8.5", studyOrder: 14, status: "准备联系",
      email: "niklas.rorsman@chalmers.se",
      focus: "GaN HEMT、III-nitride microwave／power devices、device characterization、reliability",
      note: "1/07节后联系，询问2027博士opening、C3NiT后续计划或successor funding。C3NiT当前阶段延续至2027/12/31，但不能据此假定有博士经费；目前也未查到公开Power GaN博士职位。",
      url: "https://www.chalmers.se/en/persons/rorsman/" },
    { id: "eu-adv-es-xavier-perpina", region: "eu", school: "IMB-CNM-CSIC／UAB", name: "Xavier Perpiñà", tier: "B+", match: "7", studyOrder: 15, status: "准备联系",
      focus: "thermal imaging、power-device degradation、SiC TSEP、packaging reliability、Ga2O3",
      note: "1/13联系，放在12/20器件结果与年末假期之后，邮件中加入新量测结果。其近期主线偏thermal imaging、SiC degradation、packaging与Ga2O3，GaN直接度低于前列目标；目前未确认2027 Prex轮次与funding，email寄出前须再核对官网。",
      url: "https://www.imb-cnm.csic.es/" },
    { id: "hk-adv-cuhk-alex", school: "CUHK", name: "Alex Ka Nang Leung 梁加能", tier: "A", match: "9（转型）/ 5（device 延续）", studyOrder: 6,
      focus: "power-management IC、analog IC、24/48 V-to-1 V dual-phase hybrid DC-DC",
      note: "CUHK 里最值得看的人。不做 GaN HEMT fabrication，但正好接上你本科 Analog IC＋要恢复的 Cadence。故事直接讲：硕士做 GaN power device，博士希望用已有 device background 往 power-management IC／device-circuit co-design 延伸。",
      url: "https://www.ee.cuhk.edu.hk/zh-tw/people/academic-staff/professors/prof-ka-nang-alex-leung" },
    { id: "hk-adv-cityu-tan", school: "CityU", name: "Siew Chong Tan 陈秀聪", tier: "A", match: "7.5", studyOrder: 0,
      focus: "power electronics、emerging power converters、power electronics control、EV charging",
      note: "⛔ 本轮排除（CityU 要求提交申请时成绩即有效，唯一确定轮次 12/01 赶不上；资料保留供日后参考）。Chair Professor，官方标示 Accepting PhD Students。别说「想继续做 p-GaN HEMT fabrication」，要说「有 device-level background，想研究 device characteristics／reliability 如何映射到高频 converter 设计」。",
      url: "https://scholars.cityu.edu.hk/en/persons/siewctan/" },
    { id: "hk-adv-cityu-kerui", school: "CityU", name: "Kerui Li 李恪睿", tier: "A−", match: "7", studyOrder: 0,
      focus: "power electronics、wireless power transfer、high-frequency power conversion、GaN switch application",
      note: "⛔ 本轮排除（同 CityU 时程问题；资料保留供日后参考）。年轻 PI，官网明确写招 PhD 与 postdoc —— 比较容易成为核心学生、方向可塑性大。缺点是不做 GaN process／HEMT architecture 本身。",
      url: "https://www.cityu.edu.hk/stfprofile/kerui.li.htm" },
    { id: "hk-adv-hkust-yancheng", school: "HKUST", name: "Yan Cheng 成妍", tier: "B+", match: "待确认", studyOrder: 0,
      focus: "GaN power/RF device、wide-bandgap device & IC、power semiconductor reliability physics",
      note: "方向很准（做过 p-GaN gate HEMT reliability），但 2026 新任 Research Assistant Professor。各系对 RAP 能否担任 RPG primary supervisor 规则不同 —— 未确认资格前当作「值得写信交流／未来可能共同指导」，不要当唯一 supervisor。",
      url: "" },
    { id: "hk-adv-cuhk-anding", school: "CUHK", name: "Anding Zhu 祝安定", tier: "B", match: "4–5", studyOrder: 0,
      focus: "GaN MMIC、GaN power amplifier、CMOS-controlled GaN、RF/microwave、6G",
      note: "⚠️ 别被「GaN」骗：PA 的 power ≠ power electronics 的 power。他是 RF GaN MMIC／GHz PA／Doherty，和 switching HEMT（Vth/Ron/BV→DC-DC）是另一套学术社群。除非愿意转 RF GaN，否则不要因为名字有 GaN 就排前面。",
      url: "https://www.ee.cuhk.edu.hk/en-gb/people/academic-staff/professors/prof-zhu-anding" },
    { id: "tw-adv-nthu-kywong", region: "tw", school: "NTHU", name: "黄敬源 Roy King-Yuen Wong", tier: "S+", match: "9.5", studyOrder: 1,
      email: "kywong@ee.nthu.edu.tw",
      focus: "宽能隙功率／射频器件、GaN-on-Si lateral power switch、器件物理与设计、制程、量测／模型、可靠度、热管理与模组",
      note: "台湾第一优先。清大电子所官方资料列出的研究链从 wide-bandgap power／RF device 的物理、设计、制程与量测模型，一路延伸到可靠度、热管理及电路模组；与现有 GaN Fin／Tri-gate、TCAD、制程和量测经验衔接最完整。联系时以你已能贯通结构设计→模拟→制程→量测为主线，并具体询问 GaN-on-Si lateral power switch 或下一代宽能隙器件的博士题目。",
      url: "https://ene.site.nthu.edu.tw/p/412-1180-10452.php?Lang=en" },
    { id: "tw-adv-nycu-tlwu", region: "tw", school: "NYCU", name: "吴添立 Tian-Li Wu", tier: "S+", match: "9.5", studyOrder: 2,
      email: "tlwu@nycu.edu.tw",
      focus: "p-GaN gate HEMT 可靠性、GaN MIS-HEMT Vth 不稳定与栅介质击穿、SiC MOSFET 可靠性、AI 辅助器件设计",
      note: "台湾这边与你研究链重叠最深的一位，甚至比部分港校老师更贴。WLab 四个方向里直接写着「AI-assisted semiconductor device designs」，正好接你 TCAD＋AI 那条线；近三年多篇 p-GaN gate 失效机制与 ΔVth trapping 分析，并与 imec（Posthuma／Decoutere）长期合作、有 200mm GaN-on-Si 产线成果。套磁可直接用你的双通道 Tri-gate TCAD→制程→量测全流程对话。email 取自 ICST 官网，寄之前再核一次。",
      url: "https://iee.nycu.edu.tw/tw/teacher/p1.php?kind=8&num=225&page=1" },
    { id: "tw-adv-ntu-chwu", region: "tw", school: "NTU", name: "吴肇欣 Chao-Hsin (Wayne) Wu", tier: "S+", match: "9.5（compact model／双通道 Fin）", studyOrder: 4,
      email: "chaohsinwu@ntu.edu.tw",
      focus: "GaN HEMT／MMIC、双通道 Fin-HEMT、small-signal／compact model、S-parameter 参数萃取、p-GaN 与 current collapse／可靠性、高频器件制程",
      note: "与你的研究不是低交集，反而有一条很直接的结构与建模重叠：IOED Lab 在 2024 硕论中完成双通道 AlGaN/GaN Fin-HEMT 的制程、变偏压量测、内禀参数萃取与 small-signal model，同年 IEDMS 继续报告该模型；这几乎就是你的双通道 Tri-gate 经验可直接对话的题目。近五年其他 GaN 线包括 p-GaN／电流崩塌与表面处理、multi-finger 热特性、AlInN/GaN 高频元件、低温与毫米波 MMIC／辐射可靠性。要注意实验室整体仍是光电＋高频器件的宽谱团队，GaN HEMT 偏 RF／MMIC；套磁时应明确问 compact model 是否仍是目前可收博士的主线，以及能否把 model 从小讯号扩展到 large-signal／power switching。2019 leaky-buffer 模型列作基础阅读，不冒充近五年成果。",
      url: "https://giee.ntu.edu.tw/tw/faculty/ne/" },
    { id: "tw-adv-nycu-ymli", region: "tw", school: "NYCU", name: "李义明 Yi-Ming Li", tier: "S", match: "8.5", studyOrder: 3,
      email: "ymli@mail.nctu.edu.tw",
      focus: "器件模拟与 TCAD、统计变异分析、机器学习辅助器件设计、GAA nanosheet、AlGaN/GaN MIS-HEMT 建模",
      note: "纯模拟／建模路线，和你「AI+TCAD 优化」那半最合。GAA nanosheet 的多通道 Vth 统计建模思路可与你的双通道互相迁移；GaN 相关几篇（低温 Vth 稳定性、E-mode gate recess）他是共同作者而非通讯，主轴仍是 device simulation。⚠️ OpenAlex 把他和做钙钛矿／电池的同名人合并了，自己查论文时要筛掉不相干的。",
      url: "https://dee.nycu.edu.tw/teachers.php?locale=tw&pa=getItem&teacher_id=50" },
    { id: "tw-adv-ntu-yrwu", region: "tw", school: "NTU", name: "吴育任 Yuh-Renn Wu", tier: "A", match: "6.5（方法论 9 / 功率器件 4）", studyOrder: 10,
      focus: "III-nitride 器件数值模拟、localization landscape theory、random alloy 无序与 V-defect 对载流子输运的影响、drift-diffusion 建模",
      note: "⚠️ 方法论极强但应用面不对口：他是台大 III-nitride 模拟的核心人物，localization landscape＋薛定谔方程处理合金无序是他的招牌，可是近三年产出几乎全在 LED／光电，不是功率开关。你的 TCAD 那一半能对上，p-GaN gate／Vth／BV／DC-DC 这条线对不上。另注意他属光电所 GIPO，你若走电子所 GIEE 考试入学，要先确认他能否担任指导教授。",
      url: "" },
    { id: "tw-adv-ntu-jjhuang", region: "tw", school: "NTU", name: "黄建璋 Jian-Jang Huang", tier: "A−", match: "6", studyOrder: 0,
      focus: "GaN 垂直晶体管（sidewall gate、侧壁处理）、micro-LED 与显示、GaN 材料与界面处理",
      note: "台大这边唯一还有在做 GaN 功率晶体管的：近三年有两篇 GaN vertical transistor（侧壁 TMAH/H₃PO₄ 处理、sidewall gate quasi-saturation），他是通讯作者。但主力产出仍是 micro-LED／显示／感测，功率器件只是一条支线。同样属光电所 GIPO，电子所考试入学前要确认指导资格。",
      url: "" },
    { id: "tw-adv-ntu-cwliu", region: "tw", school: "NTU", name: "刘致为 Chee Wee Liu（TCAD-Si）", tier: "B+", match: "6（器件物理／制程 7 · 功率器件 2.5）", studyOrder: 11,
      focus: "Si/Ge nanosheet 与 GAA 堆叠通道、应变工程与制程流程、单片 3D 异质整合、栅电容与器件物理、热模拟",
      note: "✅ 署名机构明确含电子所 GIEE（同时挂电机系、光电所、先进科技学院），走电子所考试入学指导资格上最稳的一位。研究是 Si/Ge 不是 GaN，但 nanosheet 堆叠多通道与你的双通道／Tri-gate 在架构思路上相通，而且他做的是完整制程流程＋应变＋栅电容这类器件物理，不是纯模拟。缺点：和功率开关、p-GaN、DC-DC 完全没有交集。",
      url: "https://www.ee.ntu.edu.tw/" },
    { id: "tw-adv-ntu-vphu", region: "tw", school: "NTU", name: "胡璧合 Vita Pi-Ho Hu（TCAD-Si）", tier: "B+", match: "5.5（DTCO／变异分析 7 · 功率器件 2）", studyOrder: 0,
      focus: "DTCO 器件-电路协同优化、CFET／nanosheet／FinFET 器件设计、铁电 FeFET 与存储、低功耗 SRAM、Vth 变异的 TCAD 分析",
      note: "⚠️ 注意是「胡璧合」不是「胡壁合」，套磁信别写错字。纯 Si 逻辑／存储路线，没有 GaN 也没有功率。真正和你相通的是两点：一是 DTCO 这套「器件参数怎么反映到电路」的方法论，正好是你想做的 device-circuit co-design；二是 Vth 变异的 TCAD 分析手法，和你做 Vth/Ron 的思路可迁移。FinFET／nanosheet 的几何也和 Tri-gate 呼应。",
      url: "https://www.ee.ntu.edu.tw/profile1.php?id=1080918" },
    { id: "eu-adv-de-oliver-ambacher", region: "eu", school: "德国", name: "Oliver Ambacher（Fraunhofer IAF × University of Freiburg）", tier: "S", match: "可靠度3·TCAD4·制程5", studyOrder: 0,
      focus: "GaN 元件、功率电子、RF／高功率、元件制程｜Fraunhofer Institute for Applied Solid State Physics IAF",
      note: "【公开职缺优先】GaN 电晶体、功率电子与高频高功率元件，与 device-level GaN 方向直接匹配。 切入：先查看 Fraunhofer IAF 的正式职缺；只有在你能指出特定论文、制程或量测问题时，再寄精准研究询问。 规则：公开职缺优先；联络教授不能取代正式投递。 证据：Fraunhofer IAF 具备 GaN epitaxy、元件设计、制程、表征与 1200 V lateral／vertical device 能力。 ⚠️ 落差：目前公开职缺部分偏 RF/MMIC，需要筛选真正 power-device 题目。",
      url: "https://www.iaf.fraunhofer.de/en/media-library/press-releases/director.html" },
    { id: "eu-adv-de-stefan-moench", region: "eu", school: "德国", name: "Stefan Mönch（University of Stuttgart）", tier: "S+", match: "可靠度3·TCAD2·制程2", studyOrder: 0,
      email: "stefan.moench@iew.uni-stuttgart.de",
      focus: "GaN Power IC、双向／1200 V GaN、高效率转换器、元件表征｜Smart Converters Research Group · Institute of Electrical Energy Conversion",
      note: "【现在就该联系】研究直接涵盖单晶片多电平 GaN Power IC、双向与 1200 V GaN、GaN inverter 表征；2026–2031 ERC 计划页明确邀请博士申请提案。 切入：这是目前德国最值得主动联络的目标之一。邮件可对接 GaN Power IC、switching characterization、multilevel topology 或 bidirectional converter，并附一页研究提案。 规则：可主动寄申请／研究提案；同时留意大学正式招聘入口。 证据：GaN Power IC、双向／1200 V GaN 与 switching characterization 很直接。 ⚠️ 落差：主轴是 converter／Power IC 应用，不是可靠性或 TCAD 专门组。",
      url: "https://www.iew.uni-stuttgart.de/forschung/smarteConverter/" },
    { id: "eu-adv-de-steffen-bernet", region: "eu", school: "德国", name: "Steffen Bernet（Technische Universität Dresden）", tier: "S", match: "可靠度4·TCAD2·制程1", studyOrder: 0,
      email: "steffen.bernet@tu-dresden.de",
      focus: "GaN HEMT 表征、短路保护、gate driver、功率转换器｜Chair of Power Electronics · Elektrotechnisches Institut",
      note: "【套磁建管线】团队建有 GaN 功率半导体专用测试平台，研究 switching、并联 GaN HEMT、短路行为与快速保护；偏器件应用与表征，而非晶圆制程。 切入：若你做过 double-pulse test、short-circuit、gate driving、并联均流或失效分析，可用具体实验结果询问未来 funded PhD。 规则：适合表征／可靠度／系统保护方向；先确认新计划是否正在招人。 证据：GaN HEMT switching、短路行为、快速保护与 gate-driver 测试平台很适合应用可靠度。 ⚠️ 落差：偏器件应用与保护，不做核心 GaN 制程。",
      url: "https://tu-dresden.de/ing/elektrotechnik/eti/le/die-professur/Einrichtungen?set_language=en" },
    { id: "eu-adv-de-hans-georg-herzog", region: "eu", school: "德国", name: "Hans-Georg Herzog（Technical University of Munich · TUM）", tier: "A", match: "可靠度2·TCAD1·制程1", studyOrder: 0,
      email: "hg.herzog@tum.de",
      focus: "GaN 转换器、车载电源、短路／可靠度、系统最佳化｜Associate Professorship of Energy Conversion Technology",
      note: "【套磁建管线】官方研究与论文包含使用 GaN 电晶体的 48 V／12 V buck converter 及功率电子系统短路评估；偏 converter/system level，不是 GaN 晶圆或元件制程实验室。 切入：适合以 converter design、automotive power network、control 或 system reliability 切入；若你的主轴是 epitaxy／fabrication，应排在 IAF、ISIT、Stuttgart 之后。 规则：慕尼黑有相关团队，但与 device fabrication 的匹配度较低。 证据：GaN converter 与车载电源系统可靠度具有应用关联。 ⚠️ 落差：不是 GaN device reliability、TCAD 或 fabrication 研究组。",
      url: "https://www.epe.ed.tum.de/en/ewt/team/heads/herzog-hans-georg/" },
    { id: "eu-adv-de-holger-kapels", region: "eu", school: "德国", name: "Holger Kapels（Kiel University × Fraunhofer ISIT）", tier: "S+", match: "可靠度5·TCAD4·制程5", studyOrder: 0,
      email: "holger.kapels@isit.fraunhofer.de",
      focus: "垂直 GaN、GaN-on-Si、元件制程、可靠度／失效模型｜Semiconductor Devices for Power Electronics",
      note: "【套磁建管线】研究直接涵盖 lateral／vertical GaN diode 与 transistor、8 吋制程线、bulk-GaN／GaN-on-Si 接触、电性表征和失效模型。 切入：若你偏 device physics、TCAD、cleanroom process、vertical GaN 或 reliability，这位的匹配度比多数只做转换器的大学教授更高。 规则：高优先级 device-level 目标；同步查看 Fraunhofer ISIT 职缺。 证据：垂直／横向 GaN、8 吋制程、GaN-on-Si 接触、元件模拟与失效模型形成完整链条。 ⚠️ 落差：需确认当期博士题目偏制程、TCAD 还是模组可靠度。",
      url: "https://www.uni-kiel.de/en/tf/research/institute-etit/semiconductor-components-in-power-electronics" },
    { id: "eu-adv-de-bernd-eckardt", region: "eu", school: "德国", name: "Bernd Eckardt（Fraunhofer IISB · Erlangen）", tier: "S", match: "可靠度4·TCAD2·制程2", studyOrder: 0,
      focus: "SiC／GaN converter、静态／动态表征、module design、系统验证｜Power Electronics Department",
      note: "【公开职缺优先】IISB 专门进行新型 SiC/GaN 元件的静态与动态表征、模组设计及转换器应用，适合从 device characterization 走向 system validation。 切入：优先查看 Fraunhofer IISB 的博士／科研职缺；联络时要说清楚你要做元件量测、module integration 还是 converter evaluation。 规则：研究机构主管而非大学教授；正式职缺优先。 证据：SiC/GaN 静态与动态表征、module design 和 converter validation 适合可靠度实验。 ⚠️ 落差：较少直接晶圆制程与 TCAD；且是研究机构主管，不是大学教授。",
      url: "https://www.iisb.fraunhofer.de/en/research_areas/leistungselektronik/sic_gan_converters.html" },
    { id: "eu-adv-de-marco-liserre", region: "eu", school: "德国", name: "Marco Liserre（Kiel University）", tier: "S", match: "可靠度4·TCAD1·制程1", studyOrder: 0,
      email: "ml@tf.uni-kiel.de",
      focus: "GaNius、双向 GaN、转换器拓扑、热可靠度｜Chair of Power Electronics",
      note: "【套磁建管线】团队参与 DFG GaNius，研究以单晶片双向 GaN 元件实现高效率转换器，并具有 GaN converter 热控制与可靠度工作。 切入：适合 converter topology、bidirectional GaN、thermal management 或 control 方向；邮件应对接 GaNius 或实验室现行项目。 规则：可询问未来 funded PhD；需先读 GaNius 项目与近期论文。 证据：GaNius、热控制与 converter reliability 适合系统层可靠性研究。 ⚠️ 落差：TCAD 与元件制程不是主要方向。",
      url: "https://www.uni-kiel.de/en/tf/research/institute-etit/power-electronics" },
    { id: "eu-adv-fr-corinne-alonso", region: "eu", school: "法国", name: "Corinne Alonso（Université de Toulouse × LAAS-CNRS）", tier: "S", match: "可靠度5·TCAD3·制程1", studyOrder: 0,
      focus: "GaN HEMT、动态表征、可靠度、功率转换器｜Energy Management 团队",
      note: "【套磁建管线】近期指导研究直接涉及功率 GaN HEMT 的动态表征、模型与静态转换器可靠度。 切入：若没有公开职缺，可引用该研究脉络，询问未来 6–12 个月是否有 funded PhD，并附一页研究匹配摘要。 规则：目前以建立未来职缺管线为主。 证据：研究直接连结 GaN HEMT 动态特性、模型与静态转换器可靠度。 ⚠️ 落差：偏系统可靠度与表征，不是主要元件制程团队。",
      url: "https://www.laas.fr/fr/annonce-soutenance/novel-dynamic-characterization-method-applied-to-the-modeling-and-understanding-of-power-gan-hemts-to-enhance-static-converter-reliability/" },
    { id: "eu-adv-fr-david-tremouilles", region: "eu", school: "法国", name: "David Trémouilles（CNRS · LAAS）", tier: "S", match: "可靠度5·TCAD3·制程2", studyOrder: 0,
      focus: "GaN HEMT、元件表征、可靠度、模型｜Micro and Nanosystems / Power Device Reliability",
      note: "【套磁建管线】近期共同指导 GaN HEMT 动态特性、模型与转换器可靠度研究，适合偏 device characterization 的申请者。 切入：信件应聚焦你能做的量测、陷阱／dynamic RON 分析或 compact modeling，而不是只问『有没有名额』。 规则：可询问未来资助题目；需附具体技术切入点。 证据：GaN HEMT 动态表征、陷阱效应、模型与 converter reliability 高度匹配可靠性方向。 ⚠️ 落差：更偏表征与模型；cleanroom process 比重较低。",
      url: "https://www.laas.fr/fr/annonce-soutenance/novel-dynamic-characterization-method-applied-to-the-modeling-and-understanding-of-power-gan-hemts-to-enhance-static-converter-reliability/" },
    { id: "eu-adv-be-stefaan-decoutere", region: "eu", school: "比利时", name: "Stefaan Decoutere（imec）", tier: "S", match: "可靠度4·TCAD4·制程5", studyOrder: 0,
      focus: "GaN technology、功率元件、单晶片 GaN IC、产业研发｜GaN Power Electronics Program",
      note: "【集中甄选】imec 的 GaN 功率技术与单晶片整合方向高度匹配，但博士招募通常采主题清单与集中甄选。 切入：先研究 imec 秋季博士题目与最新 GaN 技术路线；可提出技术问题，但不要用私人联络取代集中申请。 规则：集中申请；不要询问或施压录取结果。 证据：imec GaN power device 技术、GaN-on-Si、垂直元件与单晶片 GaN IC 的制程整合非常直接。 ⚠️ 落差：采集中博士甄选；研究匹配高不等于可以绕过正式申请。",
      url: "https://www.imec-int.com/en/articles/meet-imec-fellow-stefaan-decoutere" },
    { id: "eu-adv-be-wilmar-martinez", region: "eu", school: "比利时", name: "Wilmar Martinez（比利时鲁汶大学（KU Leuven）× EnergyVille）", tier: "S+", match: "可靠度3·TCAD2·制程1", studyOrder: 0,
      focus: "GaN 转换器、高频功率转换、PCB 寄生、EMI｜ELECTA — Electrical Energy Systems and Applications",
      note: "【套磁建管线】现有 2026–2030 GaN Power Electronics 计划聚焦高频转换、PCB 寄生与 EMI，适合元件到系统交界方向。 切入：用你的 GaN switching、double-pulse test、layout／EMI 或 converter prototype 经验对接该计划，询问后续 funded PhD。 规则：鲁汶大学的 GaN Power 直接匹配目标；可主动联络，正式职缺仍须走 KU Leuven 系统。 证据：GaN 高频 switching、PCB parasitics、EMI 与 converter performance 可延伸到应用可靠度。 ⚠️ 落差：没有明确元件 TCAD 或制程主轴。",
      url: "https://www.esat.kuleuven.be/electa/professors/00119549" },
    { id: "eu-adv-be-johan-driesen", region: "eu", school: "比利时", name: "Johan Driesen（比利时鲁汶大学（KU Leuven）× EnergyVille）", tier: "A", match: "可靠度3·TCAD1·制程1", studyOrder: 0,
      focus: "功率电子、converter reliability、电动交通、EnergyVille｜ELECTA — Electrical Energy Systems and Applications",
      note: "【套磁建管线】Johan Driesen 是 ELECTA 研究组主任，覆盖功率电子、电动交通与 converter reliability；但就 GaN 专题而言，Wilmar Martinez 是更直接的第一联络人。 切入：若你的题目偏整体功率电子、可靠度或 EnergyVille 联合计划，可联络；若主题是 GaN 高频 switching、PCB parasitics 或 EMI，先找 Wilmar Martinez。 规则：属鲁汶大学功率电子组的上位入口；GaN 专题优先联络 Wilmar Martinez。 证据：ELECTA 整体涵盖 power electronics reliability 与 EnergyVille 联合计划。 ⚠️ 落差：GaN 专题应优先找 Wilmar Martinez；本人方向较广。",
      url: "https://www.kuleuven.be/wieiswie/en/person/00015960" },
    { id: "eu-adv-nl-thiago-soeiro", region: "eu", school: "荷兰", name: "Thiago Batista Soeiro（University of Twente）", tier: "S+", match: "可靠度3·TCAD2·制程1", studyOrder: 0,
      focus: "功率电子、GaN／SiC、EMC、高频转换｜Power Electronics & EMC Group",
      note: "【公开职缺优先】目前公开职缺直接涉及 GaN／SiC 快速切换、宽频感测与损耗量测。 切入：先完成 AcademicTransfer 正式投递；若有关研究范围的具体问题，再寄简短邮件并附申请编号。 规则：已有公开职缺：正式投递优先。 证据：GaN／SiC converter、EMC 与高频量测可支援 switching reliability。 ⚠️ 落差：主要偏 converter 与 EMC。",
      url: "https://www.utwente.nl/en/et/research/sector-plan/sectorplan-stories/Batista%20Soeiro/" },
    { id: "eu-adv-nl-gert-rietveld", region: "eu", school: "荷兰", name: "Gert Rietveld（University of Twente × VSL）", tier: "S+", match: "可靠度3·TCAD2·制程1", studyOrder: 0,
      email: "g.rietveld@utwente.nl",
      focus: "宽频量测、效率、计量溯源、GaN／SiC 转换器｜Power & Energy Measurement Systems",
      note: "【公开职缺优先】研究重点是功率、能量与转换器效率量测，与目前 Moore4Power GaN／SiC 职缺完全对应。 切入：先正式申请；如需确认量测平台或研究边界，可附一个清楚问题与你的相关专案证据。 规则：已有公开职缺：教授联络只做技术澄清。 证据：宽频量测、效率与计量溯源适合精密 device／converter characterization。 ⚠️ 落差：不是 TCAD 或半导体制程团队。",
      url: "https://www.utwente.nl/en/eemcs/pe/3.research/pems/" },
    { id: "eu-adv-se-staffan-norrga", region: "eu", school: "瑞典", name: "Staffan Norrga（KTH Royal Institute of Technology）", tier: "S", match: "可靠度3·TCAD1·制程1", studyOrder: 0,
      email: "norrga@kth.se",
      focus: "GaN 转换器、模组化拓扑、软切换、高功率驱动｜Electric Power and Energy Systems · Power Electronics",
      note: "【套磁建管线】曾招募模组化 GaN 转换器博士，研究软切换与转换器拓扑，是下一轮相近题目的高价值目标。 切入：提及已截止的 Moore4Power 题目，简短说明你的 converter／GaN 经验，询问下一轮或相近计划。 规则：旧职缺已截止；可建立未来机会管线。 证据：模组化 GaN converter、拓扑和软切换可研究系统可靠度。 ⚠️ 落差：与元件可靠性、TCAD 和制程的直接度较低。",
      url: "https://www.kth.se/profile/norrga?l=en" },
    { id: "eu-adv-dk-huai-wang", region: "eu", school: "丹麦", name: "Huai Wang（Aalborg University）", tier: "A", match: "可靠度5·TCAD2·制程2", studyOrder: 0,
      email: "hwa@energy.aau.dk",
      focus: "功率电子可靠度、半导体表征、condition monitoring、新一代功率元件｜Center of Reliable Power Electronics / REPEC",
      note: "【套磁建管线】团队重点是功率电子可靠度、功率循环与半导体表征，对偏 GaN reliability／packaging 的申请者很有价值。 切入：把 GaN 元件可靠度、热应力、power cycling 或 condition monitoring 经验对应到 REPEC 的方法能力。 规则：属相邻方向；先确认未来题目是否明确使用 GaN。 证据：功率电子可靠度、power cycling、condition monitoring 与半导体表征能力很强。 ⚠️ 落差：GaN 并非所有题目的核心材料，必须逐题确认。",
      url: "https://vbn.aau.dk/en/persons/hwa/" },
    { id: "eu-adv-no-dimosthenis-peftitsis", region: "eu", school: "挪威", name: "Dimosthenis Peftitsis（Norwegian University of Science and Technology · NTNU）", tier: "S", match: "可靠度5·TCAD2·制程2", studyOrder: 0,
      email: "dimosthenis.peftitsis@ntnu.no",
      focus: "SiC／GaN、gate driver、可靠度／寿命、功率模组｜Power Electronics Laboratory",
      note: "【套磁建管线】研究明确涵盖 SiC/GaN 转换器、自适应 gate driver、功率半导体可靠度与寿命。 切入：以 gate driving、switching characterization、module design 或 reliability 的具体成果切入，询问 6–12 个月 funded opening。 规则：目前适合精准 cold email 与后续职缺追踪。 证据：研究明确包含 WBG 元件可靠度、寿命、gate driver 与 power module design。 ⚠️ 落差：以 SiC/GaN 系统与模组为主，TCAD／晶圆制程较弱。",
      url: "https://www.ntnu.edu/employees/dimosthenis.peftitsis" },
  ];
  const FOREIGN_TARGET_ADVISOR_IDS = new Set([
    ...FRANCE_APPLICATIONS.map((f) => f.id),
    "hk-adv-hkust-kevin", "hk-adv-polyu-yizhang", "eu-adv-ch-matioli",
    "eu-adv-it-meneghini", "eu-adv-uk-matthew-smith", "eu-adv-uk-martin-kuball", "eu-adv-be-bakeroot",
    "eu-adv-uk-david-moran", "eu-adv-nl-ray-hueting", "eu-adv-pl-andrzej-taube", "eu-adv-uk-edward-wasige",
    "eu-adv-dk-samaneh-sharbati", "eu-adv-es-enrique-maset", "eu-adv-se-niklas-rorsman", "eu-adv-es-xavier-perpina",
  ]);
  const TAIWAN_TARGET_ADVISOR_IDS = new Set([
    "tw-adv-nthu-kywong", "tw-adv-nycu-tlwu", "tw-adv-nycu-ymli", "tw-adv-ntu-chwu",
  ]);
  const PHD_TARGET_PORTFOLIO_VERSION = 5;

  // 近五年代表作（2022 起），优先使用 DOI；无 DOI 的实验室会议成果连回官方 publication list。
  // ★ = 与你研究链（多通道／p-GaN gate reliability）直接重叠，建议套磁前必读。
  // 注意：OpenAlex 的作者记录会把同名人合并，这里已剔除明显不属于该领域的条目。
  const PHD_ADVISOR_PAPERS = {
    "hk-adv-hku-yuhao": [
      { y: 2024, v: "IEEE TPEL", t: "Gate Robustness and Reliability of P-Gate GaN HEMT Evaluated by a Circuit Method", doi: "10.1109/tpel.2024.3355042", key: true },
      { y: 2024, v: "IEEE TPEL", t: "Gate Switching Lifetime of P-Gate GaN HEMT: Circuit Characterization and Generalized Model", doi: "10.1109/tpel.2024.3443709", key: true },
      { y: 2025, v: "IEEE EDL", t: "Enhancement-Mode GaN Monolithic Bidirectional Switch With Breakdown Voltage Over 3.3 kV", doi: "10.1109/led.2025.3539175" },
      { y: 2024, v: "IEDM", t: "10 kV, 250°C Operational, Enhancement-Mode Ga2O3 JFET with Charge-Balance and Hybrid-Drain Designs", doi: "10.1109/iedm50854.2024.10873432" },
      { y: 2025, v: "Nat. Rev. Electr. Eng.", t: "Wide-bandgap semiconductors and power electronics as pathways to carbon neutrality", doi: "10.1038/s44287-024-00135-5" },
    ],
    "hk-adv-hkust-kevin": [
      { y: 2024, v: "Appl. Phys. Lett.", t: "Suppressed gate leakage and enlarged gate over-drive window of E-mode p-GaN gate double channel HEMTs", doi: "10.1063/5.0233528", key: true },
      { y: 2023, v: "IEEE EDL", t: "Gate Characteristics of Enhancement-Mode Fully Depleted p-GaN Gate HEMT", doi: "10.1109/led.2023.3324011", key: true },
      { y: 2025, v: "IEEE T-ED", t: "Suppression of Drain-Bias-Induced VTH Instability in Schottky-Type p-GaN Gate HEMTs With Voltage Seatbelt", doi: "10.1109/ted.2025.3534168", key: true },
      { y: 2024, v: "Appl. Phys. Rev.", t: "Threshold voltage instability in III-nitride MIS-HEMTs: Characterization and interface engineering", doi: "10.1063/5.0179376" },
      { y: 2023, v: "IEEE T-ED", t: "GaN Power Integration Technology and Its Future Prospects", doi: "10.1109/ted.2023.3341053" },
    ],
    "hk-adv-hkust-manhoi": [
      { y: 2023, v: "IEEE T-ED", t: "Vertical β-Ga2O3 Power Transistors: Fundamentals, Designs, and Opportunities", doi: "10.1109/ted.2023.3328806" },
      { y: 2024, v: "Annu. Rev. Mater. Res.", t: "Beta-Gallium Oxide Material and Device Technologies", doi: "10.1146/annurev-matsci-080921-104058" },
      { y: 2024, v: "ISPSD", t: "1-kV β-Ga2O3 UMOSFET with Quasi-Inversion Nitrogen-Ion-Implanted Channel", doi: "10.1109/ispsd59661.2024.10579625" },
      { y: 2026, v: "IEEE EDL", t: "Mitigating the Dominance of Channel Resistance in β-Ga2O3 UMOSFETs via Cell Pitch Scaling", doi: "10.1109/led.2026.3656648" },
      { y: 2024, v: "Phys. Status Solidi A", t: "Design Strategy of Vertical GaN Power SBDs with p-GaN JTE and Selective p-Doping by Implantation", doi: "10.1002/pssa.202400082" },
    ],
    "hk-adv-polyu-yizhang": [
      { y: 2025, v: "IEEE TPEL", t: "Power Cycling Testing for Power Semiconductor Switches: Methods, Standards, Limitations, and Outlooks", doi: "10.1109/tpel.2025.3595180", key: true },
      { y: 2023, v: "IEEE TPEL", t: "gEOL: A Gradient-Based End-of-Life Criterion for Power Semiconductor Modules", doi: "10.1109/tpel.2023.3339342", key: true },
      { y: 2024, v: "IEEE TPEL", t: "A Thermal Network Model for Multichip Power Modules Enabling to Characterize the Thermal Coupling Effects", doi: "10.1109/tpel.2024.3355207" },
      { y: 2024, v: "IEEE TPEL", t: "Figures-of-Merit Study for Thermal Transient Measurement of SiC MOSFETs", doi: "10.1109/tpel.2024.3382891" },
      { y: 2025, v: "IEEE TIE", t: "An Active Learning Framework for Reliability-Oriented Power Electronics Design", doi: "10.1109/tie.2025.3577391" },
    ],
    "hk-adv-cuhk-alex": [
      { y: 2024, v: "ISSCC", t: "Li-ion-Battery-Input 1-to-6V-Output Bootstrap-Free Hybrid Buck-or-Boost Converter Without RHP Zero, 97.3% Peak Efficiency", doi: "10.1109/isscc49657.2024.10454342", key: true },
      { y: 2024, v: "IEEE JSSC", t: "A 2.8 μs Response Time 95.1% Efficiency Hybrid Boost Converter With RHP Zero Elimination", doi: "10.1109/jssc.2024.3376251" },
      { y: 2025, v: "IEEE JSSC", t: "A Hybrid Buck-or-Boost Converter for Fast-Transient and Wide-Voltage-Range Applications", doi: "10.1109/jssc.2024.3523914" },
      { y: 2024, v: "IEEE JSSC", t: "A High-Current-Efficiency Digital-Assisted Analog LDO With Dual-Biasing Mode for Near-Threshold Regulation", doi: "10.1109/jssc.2024.3486609" },
      { y: 2026, v: "CICC", t: "A 3–4.2V-to-Sub-1V Dual-Phase Multi-Path NLDO Sigma Converter, 1028 W/cm³ Power Density", doi: "10.1109/cicc65509.2026.11509495" },
    ],
    "hk-adv-cityu-kerui": [
      { y: 2024, v: "IEEE TPEL", t: "Multi-MHz Inductive and Capacitive Power Transfer Systems", doi: "10.1109/tpel.2024.3431226" },
      { y: 2024, v: "IEEE TPEL", t: "On the Limitations of the Coupled Mode Theory and Parity-Time Symmetry", doi: "10.1109/tpel.2024.3352918" },
      { y: 2024, v: "IEEE TPEL", t: "A Fast Front-End Monitoring Method for Mutual Inductance and Load", doi: "10.1109/tpel.2024.3464124" },
      { y: 2025, v: "IEEE TPEL", t: "Characterization and Modeling of Dual-Single-Layer PCB Coils", doi: "10.1109/tpel.2025.3580073" },
      { y: 2023, v: "IEEE TPEL", t: "An Ultrafast Estimation Method for Coupling Coefficient and Load", doi: "10.1109/tpel.2023.3348453" },
    ],
    "hk-adv-cuhk-anding": [
      { y: 2024, v: "IEEE T-MTT", t: "A Linearity-Improved 24–29-GHz GaN MMIC Doherty Power Amplifier", doi: "10.1109/tmtt.2024.3409944" },
      { y: 2025, v: "IEEE JSSC", t: "A 24–28-GHz Single-Chip GaN MMIC T/R Front-End Using Doherty PA as Embedded Switches", doi: "10.1109/jssc.2025.3599397" },
      { y: 2025, v: "IEEE T-MTT", t: "A Hybrid-Biased Dual-Band GaN MMIC Doherty Power Amplifier for 6G FR3", doi: "10.1109/tmtt.2025.3634158" },
      { y: 2024, v: "IEEE T-MTT", t: "A 26-GHz GaN MMIC Load-Modulated Balanced Amplifier With Miniaturized Dual-Loop Coupler", doi: "10.1109/tmtt.2024.3421941" },
      { y: 2023, v: "IEEE T-MTT", t: "Dual-Mode Three-Way Doherty Power Amplifier With Extended High-Efficiency Range", doi: "10.1109/tmtt.2023.3344431" },
    ],
    "tw-adv-nycu-tlwu": [
      { y: 2024, v: "IEEE T-ED", t: "Toward Understanding the Failure Mechanism in p-GaN Gate HEMTs Operating in Reverse Conduction Diode Mode", doi: "10.1109/ted.2024.3412095", key: true },
      { y: 2024, v: "IEEE T-ED", t: "A Self-Consistent Bayesian Deconvolution Approach for Trapping Time Constant Analysis: ΔVth Transients in p-GaN Gate Power HEMTs", doi: "10.1109/ted.2024.3354213", key: true },
      { y: 2024, v: "ISPSD", t: "200mm GaN-on-Si E-Mode Power HEMTs with Epitaxially Grown p-AlN/p-GaN Gate to Enhance Gate Reliability", doi: "10.1109/ispsd59661.2024.10579679", key: true },
      { y: 2024, v: "Sci. Rep.", t: "Using U-Net convolutional neural network to model pixel-based electrostatic potential distributions in GaN power MIS-HEMTs", doi: "10.1038/s41598-024-58112-9", key: true },
      { y: 2024, v: "Appl. Phys. Lett.", t: "Characterization and modeling of mobility, threshold voltage and subthreshold swing in p-GaN gate HEMTs at cryogenic temperatures", doi: "10.1063/5.0223576" },
    ],
    "tw-adv-nycu-ymli": [
      { y: 2024, v: "IEEE T-ED", t: "Threshold Voltage Stability in AlGaN/GaN MIS-HEMT Structure Under Cryogenic Environment", doi: "10.1109/ted.2024.3457581", key: true },
      { y: 2025, v: "IEEE EDL", t: "Damage-Free Neutral Beam Etching for Gate Recess in E-Mode AlGaN/GaN HEMTs", doi: "10.1109/led.2025.3548676", key: true },
      { y: 2024, v: "IEEE T-Nano", t: "Statistical Device Simulation and Machine Learning of Process Variation Effects of Vertically Stacked GAA Si Nanosheet CFETs", doi: "10.1109/tnano.2024.3390793", key: true },
      { y: 2023, v: "IEEE T-ED", t: "Nanosized-Metal-Grain-Pattern-Dependent Threshold-Voltage Models for Vertically Stacked Multichannel GAA Si Nanosheet MOSFETs", doi: "10.1109/ted.2023.3328586" },
      { y: 2024, v: "IEEE JEDS", t: "Mechanism of Threshold Voltage Instability in Double Gate α-IGZO Nanosheet TFT Under Bias and Temperature Stress", doi: "10.1109/jeds.2024.3406676" },
    ],
    "tw-adv-ntu-yrwu": [
      { y: 2023, v: "Phys. Rev. Applied", t: "Carrier localization in III-nitride versus conventional III-V semiconductors: alloy disorder via landscape theory and the Schrödinger equation", doi: "10.1103/physrevapplied.20.044069", key: true },
      { y: 2025, v: "Appl. Phys. Rev.", t: "Influence of V-defects, leakage and random alloy fluctuations on carrier transport in red InGaN MQW LEDs", doi: "10.1063/5.0261821" },
      { y: 2026, v: "Appl. Phys. Lett.", t: "Impact of V-defects on current flow and recombination pathways in long-wavelength GaN-based LEDs", doi: "10.1063/5.0340858" },
      { y: 2024, v: "Phys. Rev. Applied", t: "Utilizing the Janus MoSSe surface polarization in designing complementary MOSFETs", doi: "10.1103/physrevapplied.21.044046" },
      { y: 2026, v: "NUSOD", t: "Overview of Numerical Modeling of Structural Disorder in InGaN LEDs: Random Alloy Fluctuations, V-Defects and Tail States", doi: "10.1109/nusod69851.2026.11687798" },
    ],
    "tw-adv-ntu-jjhuang": [
      { y: 2024, v: "IEEE EDL", t: "Performance Comparisons of GaN Vertical Transistors With Sidewalls Treated by TMAH and H3PO4 Solutions", doi: "10.1109/led.2024.3448196", key: true },
      { y: 2025, v: "ACS Appl. Electron. Mater.", t: "Observation of Quasi-Saturation in Sidewall Gate GaN Vertical Transistors", doi: "10.1021/acsaelm.5c01412", key: true },
      { y: 2024, v: "ACS Appl. Electron. Mater.", t: "Sidewall Interface Nitrogen Treatment for Improving GaN-Based Micron-Scale LED", doi: "10.1021/acsaelm.4c01540" },
      { y: 2024, v: "Opt. Express", t: "Photonic properties of InGaN-based micro LEDs in the cryogenic regime", doi: "10.1364/oe.543951" },
      { y: 2025, v: "Opt. Express", t: "Characterizations of sidewall recombination in AlGaInP red LEDs", doi: "10.1364/oe.575573" },
    ],
    "tw-adv-ntu-cwliu": [
      { y: 2024, v: "IEEE T-ED", t: "Strain Evolution in SiGe Nanosheet Transistor Process Flow", doi: "10.1109/ted.2024.3383409", key: true },
      { y: 2024, v: "IEEE T-ED", t: "Intrinsic Gate Capacitance of Ultrathin Body Nanosheets", doi: "10.1109/ted.2024.3364584", key: true },
      { y: 2023, v: "IEDM", t: "First Demonstration of Monolithic Self-aligned Heterogeneous Nanosheet Integration", doi: "10.1109/iedm45741.2023.10413805" },
      { y: 2024, v: "IEEE T-ED", t: "Monolithic 3-D Self-Aligned Heterogeneous Nanosheet Channel", doi: "10.1109/ted.2024.3371946" },
      { y: 2025, v: "IEDM", t: "Transistor-to-Package Thermal Simulation", doi: "10.1109/iedm50572.2025.11353735", key: true },
    ],
    "tw-adv-ntu-vphu": [
      { y: 2024, v: "Nature Nanotechnology", t: "Projected performance of Si- and 2D-material-based SRAM circuits from 16 nm to 1 nm technology nodes", doi: "10.1038/s41565-024-01693-3", key: true },
      { y: 2024, v: "IEEE JEDS", t: "Insights Into Threshold Voltage Variability in Negative Capacitance Junctionless Transistor", doi: "10.1109/jeds.2024.3505620", key: true },
      { y: 2024, v: "IEDM", t: "Conflict-Free and Area-Efficient 4N4P CFET 8T SRAM with Double-Sided Signal Routing", doi: "10.1109/iedm50854.2024.10873483" },
      { y: 2025, v: "IEDM", t: "Wafer-Scale Low-Power 2D CFET Logic Enabled by Single-Crystal Dielectrics", doi: "10.1109/iedm50572.2025.11353699" },
      { y: 2024, v: "ISCAS", t: "Improved RF Performance with Buried Power Rail and Contact over Active Gate in Nanosheet FETs", doi: "10.1109/iscas58744.2024.10558338" },
    ],
    "tw-adv-ntu-chwu": [
      { y: 2024, v: "NTU Thesis · compact model", t: "Fabrication and Analysis of Radio Frequency Double Channel AlGaN/GaN HEMT with Fin Structure", doi: "10.6342/NTU202400440", key: true },
      { y: 2024, v: "IEDMS · compact model", t: "Small-Signal Modeling of Double-Channel Fin-HEMT with Unique RF Characteristics", url: "https://cc.ee.ntu.edu.tw/~ioedlab/publication_c.html", source: "IOED Lab", key: true },
      { y: 2025, v: "NTU Thesis", t: "Design and Proton Radiation Reliability Analysis of GaN Millimeter-Wave Low-Noise and Power Amplifiers", doi: "10.6342/NTU202500855" },
      { y: 2023, v: "NTU Thesis · reliability", t: "Reliability Analysis and Gate Oxidation Process Optimization of AlGaN/GaN HEMTs", doi: "10.6342/NTU202304349", key: true },
      { y: 2023, v: "IEDMS", t: "Thermal Analysis of Multi-finger GaN HEMTs", url: "https://cc.ee.ntu.edu.tw/~ioedlab/publication_c.html", source: "IOED Lab" },
      { y: 2022, v: "IEDMS", t: "Development and Characterization of Radio Frequency AlInN/GaN HEMTs for Millimeter-Wave Applications", url: "https://cc.ee.ntu.edu.tw/~ioedlab/publication_c.html", source: "IOED Lab" },
      { y: 2022, v: "IEDMS", t: "Investigation of Multi-Finger P-Gate GaN HEMTs with p-GaN Layer Etching by End-Point Detection", url: "https://cc.ee.ntu.edu.tw/~ioedlab/publication_c.html", source: "IOED Lab" },
      { y: 2019, v: "IFEEC · compact-model 基础（超出近五年）", t: "Small Signal Modeling of GaN-on-Si HEMT with Leaky Buffer", doi: "10.1109/IFEEC47410.2019.9014673", key: true },
    ],
  };
  // 这三位查不到可靠的近三年 DOI 清单，原因写在各自卡片的备注里，不编造条目。
  const PHD_ADVISOR_NO_PAPERS = {
    "hk-adv-hkust-weijia": "2021–2025 在 Analog Devices 做 IC design，2025 才进学界，OpenAlex 查无作者记录。可查到的只有 ISPSD 2021/2022 三篇（smart gate driver for SiC、GaN IPM direct bond），已超出近三年。等她 HKUST 第一批产出再补。",
    "hk-adv-cityu-tan": "OpenAlex 的作者记录被拆碎（只剩 11 篇），无法可靠消歧，暂不列 DOI 以免张冠李戴。建议直接看 CityU scholars 页或 Google Scholar。",
    "hk-adv-hkust-yancheng": "2026 新任 RAP，尚无可稳定消歧的作者记录。建议直接向她本人或课题组页索取 publication list。",
  };
  // 公开资料核对后的定向更新。只覆盖研究简介与论文，不碰用户填写的申请状态和 CV 进度。
  const PHD_ADVISOR_CONTENT_REVISIONS = {
    "hk-adv-hkust-kevin": "2026-11-24-target-portfolio-v1",
    "hk-adv-polyu-yizhang": "2026-11-24-target-portfolio-v1",
    "eu-adv-ch-matioli": "2026-11-29-submitted-v2",
    "eu-adv-uk-matthew-smith": "2026-11-29-bristol-submit-v1",
    "eu-adv-be-bakeroot": "2026-11-29-submitted-v1",
    "eu-adv-uk-david-moran": "2026-11-30-new-targets-v1",
    "eu-adv-nl-ray-hueting": "2026-11-30-new-targets-v1",
    "eu-adv-pl-andrzej-taube": "2026-11-30-new-targets-v1",
    "eu-adv-uk-edward-wasige": "2026-11-30-new-targets-v1",
    "eu-adv-dk-samaneh-sharbati": "2026-11-30-new-targets-v1",
    "eu-adv-es-enrique-maset": "2026-11-30-new-targets-v1",
    "eu-adv-se-niklas-rorsman": "2026-11-30-new-targets-v1",
    "eu-adv-es-xavier-perpina": "2026-11-30-new-targets-v1",
    "tw-adv-nthu-kywong": "2026-11-24-tw-four-v1",
    "tw-adv-nycu-tlwu": "2026-11-24-tw-four-v1",
    "tw-adv-nycu-ymli": "2026-11-24-tw-four-v1",
    "tw-adv-ntu-chwu": "2026-11-24-tw-four-v1",
  };
  const PHD_APPLICATION_STATUSES = ["研究中", "准备联系", "已联系", "待回复", "准备申请", "已送出", "面试", "Offer", "暂停"];
  const data = window.IELTS_PLANNER_DATA || { mainPlan: [], dailyTemplates: [] };
  const moves = window.IeltsMoves || {
    normalize: () => [],
    movedAway: () => [],
    movedInto: () => [],
    pending: () => [],
    itemsForDate: (_list, _date, items) => ({ kept: Array.isArray(items) ? items : [], incoming: [] }),
    cancel: (list) => list || [],
    place: (list) => list || [],
    restore: (list) => list || [],
  };
  ensurePlanningTaskRegionCompatibility();
  let state = loadState();
  let mainPlan = state.planRows?.length ? state.planRows : [...(data.mainPlan || []), ...(state.extraPlanRows || [])];
  const dailyTemplates = data.dailyTemplates || [];
  let mainByDate = new Map(mainPlan.map((item) => [item.date, item]));
  const dailyByDate = new Map(dailyTemplates.map((item) => [item.date, item]));
  let authToken = localStorage.getItem(TOKEN_KEY) || "";
  let cloudSaveTimer = null;
  let applyingRemoteState = false;

  let calendarToday = isoToday();
  let selectedDate = calendarToday;
  let visibleMonth = selectedDate.slice(0, 7);
  let vocabularyViewMode = "day";
  let activeHour = 9;
  let deferredInstallPrompt = null;
  let serviceWorkerReloading = false;
  let highlightedPlanDate = "";
  let taskDatePicker = { taskId: "", visibleMonth: "", selected: new Set() };
  // IELTS reschedule picker: transient UI selection, never persisted.
  let rescheduleMode = false;
  const pickedTraining = new Map();
  const pickedPending = new Set();
  // 学校展开状态：纯 UI，不进存档。
  const openSchools = new Set();

  const el = {};
  document.addEventListener("DOMContentLoaded", init);

  function ensurePlanningTaskRegionCompatibility() {
    const needsCompatibility = typeof PlanningTasks.lanesOf !== "function" || typeof PlanningTasks.setLanes !== "function" || typeof PlanningTasks.inLane !== "function";
    if (!needsCompatibility) return;
    const originalNormalize = PlanningTasks.normalize;
    const originalMigrate = PlanningTasks.migrate;
    PlanningTasks.lanesOf = (task) => {
      const source = Array.isArray(task?.lanes) ? task.lanes : [task?.lane];
      return [...new Set(source.map((lane) => String(lane || "")).filter(Boolean))].sort();
    };
    PlanningTasks.setLanes = (task, lanes) => {
      if (!task) return [];
      task.lanes = [...new Set((lanes || []).map((lane) => String(lane || "")).filter(Boolean))].sort();
      task.lane = task.lanes[0] || "";
      return task.lanes;
    };
    PlanningTasks.inLane = (task, lane) => {
      const lanes = PlanningTasks.lanesOf(task);
      return lanes.length ? lanes.includes(lane) : !lane;
    };
    PlanningTasks.normalize = (task) => {
      const normalized = originalNormalize(task);
      PlanningTasks.setLanes(normalized, PlanningTasks.lanesOf(task));
      return normalized;
    };
    PlanningTasks.migrate = (candidate, seeds) => {
      const savedLanes = new Map((candidate?.planningTasks || []).map((task) => [String(task.id), PlanningTasks.lanesOf(task)]));
      const migrated = originalMigrate(candidate, seeds);
      migrated.planningTasks?.forEach((task) => {
        if (savedLanes.has(String(task.id))) PlanningTasks.setLanes(task, savedLanes.get(String(task.id)));
      });
      return migrated;
    };
  }

  function init() {
    bindElements();
    bindAuth();
    bindNavigation();
    bindCalendarControls();
    bindPlanControls();
    bindRoadmapControls();
    bindTaskDatePicker();
    bindRescheduleControls();
    bindPhdControls();
    bindPwa();
    showInitialView();
    scheduleCalendarDateRefresh();
    registerServiceWorker();
  }

  function bindElements() {
    [
      "authView",
      "appView",
      "authForm",
      "passwordInput",
      "authError",
      "navCalendar",
      "navPlan",
      "navRoadmap",
      "navPhd",
      "dateRangeLabel",
      "installButton",
      "lockButton",
      "calendarView",
      "planView",
      "roadmapView",
      "prevMonth",
      "nextMonth",
      "monthTitle",
      "monthGrid",
      "testBankProgress",
      "testBankRemaining",
      "selectedDayType",
      "selectedDateTitle",
      "vocabularyButton",
      "starredVocabularyButton",
      "vocabularyPanel",
      "vocabularyDate",
      "vocabularyCount",
      "vocabularyForm",
      "vocabularyInput",
      "vocabularyTranslationInput",
      "exportVocabularyButton",
      "vocabularyDaySection",
      "vocabularyDayCount",
      "vocabularyGrid",
      "vocabularyEmpty",
      "starredVocabulary",
      "starredVocabularyCount",
      "starredVocabularyGrid",
      "starredVocabularyEmpty",
      "weeklyVocabulary",
      "weeklyVocabularyCount",
      "weeklyVocabularyGroups",
      "fillTemplateButton",
      "placeMainTasksButton",
      "clearAllButton",
      "reminderPanel",
      "dayPlanNodes",
      "ieltsReschedulePanel",
      "rescheduleToggle",
      "rescheduleBody",
      "reschedulePendingCount",
      "euGroups",
      "euSystems",
      "euJobs",
      "euJobsCount",
      "euSearchMatrix",
      "euTriage",
      "euSources",
      "euSourcesCount",
      "euVerifiedAt",
      "summaryIelts",
      "summaryIeltsDetail",
      "summaryProjectType",
      "summaryProject",
      "summaryStatus",
      "summaryLimits",
      "taskPicker",
      "copyTaskButton",
      "saveDayButton",
      "saveStatus",
      "hourGrid",
      "planSearch",
      "extendPlanButton",
      "planRangeTitle",
      "moduleCatalog",
      "planWarningStrip",
      "planTableBody",
      "roadmapResetButton",
      "roadmapGateCountdown",
      "roadmapTaskProgress",
      "roadmapTrackStatus",
      "roadmapGateGroups",
      "roadmapResearchGateGrid",
      "roadmapApplicationGateGrid",
      "roadmapTimelineBody",
      "roadmapTaskGroups",
      "taskDateDialog",
      "taskDatePickerTitle",
      "taskDatePickerPrev",
      "taskDatePickerMonth",
      "taskDatePickerNext",
      "taskDatePickerGrid",
      "taskDatePickerCount",
      "taskDatePickerClear",
      "taskDatePickerApply",
      "phdView",
      "phdSchoolCount",
      "phdAdvisorCount",
      "phdCvCount",
      "phdActiveCount",
    ].forEach((id) => {
      el[id] = document.getElementById(id);
    });
  }

  function bindAuth() {
    el.authForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const password = el.passwordInput.value.trim();
      el.authError.textContent = "Connecting cloud sync...";
      try {
        await loginRemote(password);
        localStorage.setItem(ACCESS_KEY, "true");
        el.passwordInput.value = "";
        el.authError.textContent = "";
        openApp();
        showSaved("Cloud sync ready");
        return;
      } catch (error) {
        if (password !== PASSWORD) {
          el.authError.textContent = "Wrong password.";
          return;
        }
        console.warn("Cloud login failed; using local cache.", error);
      }
      if (el.passwordInput.value.trim() !== PASSWORD) {
        el.authError.textContent = "密码不对。";
        return;
      }
      localStorage.setItem(ACCESS_KEY, "true");
      el.passwordInput.value = "";
      el.authError.textContent = "";
      openApp();
    });

    el.lockButton.addEventListener("click", () => {
      localStorage.removeItem(ACCESS_KEY);
      localStorage.removeItem(TOKEN_KEY);
      authToken = "";
      el.appView.hidden = true;
      el.authView.hidden = false;
      el.passwordInput.focus();
    });
  }

  function bindNavigation() {
    el.navRoadmap.addEventListener("click", () => setView("roadmap"));
    el.navPhd.addEventListener("click", () => setView("phd"));
    el.navCalendar.addEventListener("click", () => setView("calendar"));
    el.navPlan.addEventListener("click", () => setView("plan"));
  }

  function bindCalendarControls() {
    el.vocabularyButton.addEventListener("click", () => toggleVocabularyPanel("day"));
    el.starredVocabularyButton.addEventListener("click", () => toggleVocabularyPanel("starred"));

    el.vocabularyForm.addEventListener("submit", (event) => {
      event.preventDefault();
      addVocabularyCard(selectedDate, el.vocabularyInput.value, el.vocabularyTranslationInput.value);
    });

    el.vocabularyPanel.addEventListener("click", (event) => {
      const deleteButton = event.target.closest("[data-delete-vocabulary]");
      if (deleteButton) {
        deleteVocabularyCard(deleteButton.dataset.vocabularyDate, deleteButton.dataset.deleteVocabulary);
        return;
      }
      const starButton = event.target.closest("[data-star-vocabulary]");
      if (starButton) {
        toggleVocabularyStar(starButton.dataset.vocabularyDate, starButton.dataset.starVocabulary);
        return;
      }
      const flipButton = event.target.closest("[data-flip-vocabulary]");
      if (!flipButton) return;
      toggleVocabularyFace(flipButton.dataset.vocabularyDate, flipButton.dataset.flipVocabulary);
    });

    el.exportVocabularyButton.addEventListener("click", exportVocabularyCards);

    el.prevMonth.addEventListener("click", () => {
      visibleMonth = addMonths(visibleMonth, -1);
      renderCalendar();
    });

    el.nextMonth.addEventListener("click", () => {
      visibleMonth = addMonths(visibleMonth, 1);
      renderCalendar();
    });

    el.fillTemplateButton.addEventListener("click", () => {
      applyDailyTemplate(selectedDate);
      renderSelectedDay();
      renderCalendar();
      showSaved("已填入建议");
    });

    el.placeMainTasksButton.addEventListener("click", () => {
      placeMainTasks(selectedDate);
      renderSelectedDay();
      renderCalendar();
      showSaved("已排入主任务");
    });

    el.clearAllButton?.addEventListener("click", () => {
      clearAllCalendarSlots();
    });

    el.copyTaskButton.addEventListener("click", () => {
      const task = tasksForDate(selectedDate).find((item) => item.id === el.taskPicker.value);
      if (!task) return;
      setSlot(selectedDate, activeHour, { text: task.text, taskId: task.id });
      renderSelectedDay();
      renderCalendar();
      showSaved("已复制");
    });

    el.saveDayButton.addEventListener("click", () => {
      saveCurrentDaySlots();
      renderCalendar();
      renderReminders();
      showSaved("当日已保存");
    });
  }

  function bindPlanControls() {
    el.planSearch.addEventListener("input", renderPlanTable);
    el.extendPlanButton.addEventListener("click", () => {
      extendPlan(7);
      renderAll();
      showSaved("已延伸7天");
    });
    bindSharedPlanningControls();
  }

  function bindRoadmapControls() {
    el.roadmapView.addEventListener("click", (event) => {
      const link = event.target.closest?.("[data-goto-advisor]");
      if (!link) return;
      event.preventDefault();
      focusAdvisor(link.dataset.gotoAdvisor);
    });

    el.roadmapResetButton.addEventListener("click", () => {
      if (!window.confirm("要把研究 Gate 和任务进度全部归零吗？PhD 申请追踪不会被清除。")) return;
      state.roadmap = defaultRoadmapState();
      state.planningTasks.forEach((task) => { task.done = false; });
      saveState();
      renderAll();
      showSaved("研究进度已归零");
    });

    el.roadmapGateGroups.addEventListener("change", (event) => {
      const input = event.target.closest("[data-roadmap-gate]");
      if (!input) return;
      state.roadmap.gates[input.dataset.roadmapGate] = input.checked;
      saveState();
      renderRoadmap();
    });

  }

  function enableDragScroll(container) {
    if (!container) return;
    let down = false;
    let startX = 0;
    let startScroll = 0;
    let moved = false;
    container.addEventListener("pointerdown", (event) => {
      // Reset first so a stale drag never swallows the next real click.
      moved = false;
      // Only hijack a plain mouse drag on empty panel space — let touch/pen use
      // native swipe, and never steal drags from controls or the inner timeline.
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      // summary/details must stay out of this: setPointerCapture below retargets
      // the following click to the container, so a captured <summary> never
      // toggles — the collapse looks dead to the user.
      if (event.target.closest("input, select, textarea, button, a, label, summary, details, .hk-timeline-scroll")) return;
      down = true;
      startX = event.clientX;
      startScroll = container.scrollLeft;
      container.classList.add("dragging");
      try {
        container.setPointerCapture(event.pointerId);
      } catch {
        /* no active pointer (e.g. synthetic event) — harmless */
      }
    });
    container.addEventListener("pointermove", (event) => {
      if (!down) return;
      const dx = event.clientX - startX;
      if (Math.abs(dx) > 3) moved = true;
      container.scrollLeft = startScroll - dx;
    });
    const release = (event) => {
      if (!down) return;
      down = false;
      container.classList.remove("dragging");
      if (event.pointerId != null && container.hasPointerCapture?.(event.pointerId)) {
        container.releasePointerCapture(event.pointerId);
      }
      // Snap to the nearest country page (step = panel width + gap).
      const pages = container.querySelectorAll(".hk-application-panel");
      if (pages.length) {
        const step = pages.length > 1 ? pages[1].offsetLeft - pages[0].offsetLeft : pages[0].offsetWidth;
        if (step > 0) {
          const page = Math.round(container.scrollLeft / step);
          container.scrollTo({ left: page * step, behavior: "smooth" });
        }
      }
    };
    container.addEventListener("pointerup", release);
    container.addEventListener("pointercancel", release);
    // Swallow the click that ends a drag so links/buttons don't fire on release.
    container.addEventListener(
      "click",
      (event) => {
        if (moved) {
          event.preventDefault();
          event.stopPropagation();
          moved = false;
        }
      },
      true,
    );
  }

  function bindPhdControls() {
    enableDragScroll(el.phdView.querySelector(".application-panels-scroller"));

    el.phdView.addEventListener("submit", (event) => {
      const schoolForm = event.target.closest("[data-add-phd-school]");
      if (schoolForm) {
        event.preventDefault();
        addPhdSchool(schoolForm);
        return;
      }
      const advisorForm = event.target.closest("[data-add-phd-advisor]");
      if (advisorForm) {
        event.preventDefault();
        addPhdAdvisor(advisorForm);
      }
    });

    el.phdView.addEventListener("input", (event) => {
      updatePhdTextField(event.target);
    });

    el.phdView.addEventListener("change", (event) => {
      updatePhdControl(event.target);
    });

    el.phdView.addEventListener("click", (event) => {
      const removeAdvisor = event.target.closest("[data-delete-phd-advisor]");
      if (removeAdvisor) {
        deletePhdAdvisor(removeAdvisor);
        return;
      }
      const removeSchool = event.target.closest("[data-delete-phd-school]");
      if (removeSchool) deletePhdSchool(removeSchool);
    });
  }

  function bindPwa() {
    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      deferredInstallPrompt = event;
      el.installButton.hidden = false;
    });

    el.installButton.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      el.installButton.hidden = true;
    });
  }

  function showInitialView() {
    if (localStorage.getItem(ACCESS_KEY) === "true") {
      openApp();
      if (authToken) refreshCloudState();
    } else {
      el.authView.hidden = false;
      el.passwordInput.focus();
    }
  }

  function openApp() {
    el.authView.hidden = true;
    el.appView.hidden = false;
    el.dateRangeLabel.textContent = planRangeLabel();
    el.planRangeTitle.textContent = planRangeLabel();
    renderAll();
    setView("calendar");
  }

  function setView(viewName) {
    const isRoadmap = viewName === "roadmap";
    const isPhd = viewName === "phd";
    const isCalendar = viewName === "calendar";
    el.navRoadmap.classList.toggle("active", isRoadmap);
    el.navPhd.classList.toggle("active", isPhd);
    el.navCalendar.classList.toggle("active", isCalendar);
    el.navPlan.classList.toggle("active", viewName === "plan");
    el.roadmapView.classList.toggle("active", isRoadmap);
    el.phdView.classList.toggle("active", isPhd);
    el.calendarView.classList.toggle("active", isCalendar);
    el.planView.classList.toggle("active", viewName === "plan");
    if (viewName === "plan") renderPlanTable();
    if (isRoadmap) { renderRoadmap();  }
    if (isPhd) renderPhdTracker();
  }

  function renderAll() {
    renderRoadmap();
    renderPhdTracker();
    renderModuleCatalog();
    renderCalendar();
    renderSelectedDay();
    renderPlanTable();
  }

  function renderRoadmap() {
    renderRoadmapStats();
    renderRoadmapGates();
    renderRoadmapTimeline();
  }

  function renderRoadmapStats() {
    const roadmap = state.roadmap || defaultRoadmapState();
    const monthTasks = state.planningTasks.filter((task) => task.months.length || task.dates.length);
    const doneTasks = monthTasks.filter((task) => task.done).length;
    const nextGate = RESEARCH_GATES.find((gate) => !roadmap.gates[gate.id]) || RESEARCH_GATES.at(-1);
    const remaining = daysUntil(nextGate.date);
    el.roadmapTaskProgress.textContent = `${doneTasks} / ${monthTasks.length}`;
    el.roadmapGateCountdown.textContent = `${formatDate(nextGate.date)} · ${remaining >= 0 ? `剩 ${remaining} 天` : "待补登结果"}`;
    el.roadmapTrackStatus.textContent = roadmap.gates.g3 ? "Plan A 有数据支持" : "A / B 同时保留";
  }

  function renderRoadmapGates() {
    const gatesState = state.roadmap?.gates || {};
    el.roadmapResearchGateGrid.innerHTML = renderGanttLane(RESEARCH_GATES, RESEARCH_GANTT_BARS, gatesState, "research");
    el.roadmapApplicationGateGrid.innerHTML = renderGanttLane(APPLICATION_GATES, APPLICATION_GANTT_BARS, gatesState, "application");
  }

  function renderGanttLane(gates, bars, gatesState, type) {
    const gateById = new Map(gates.map((gate) => [gate.id, gate]));
    return `
      <div class="gantt-month-bands" aria-hidden="true">${GATE_GANTT_MONTHS.map(() => "<span></span>").join("")}</div>
      <div class="gantt-baseline" aria-hidden="true"></div>
      ${bars.map((bar) => renderGanttBar(gateById.get(bar.gateId), bar, gatesState, type)).join("")}
    `;
  }

  function renderGanttBar(gate, bar, gatesState, type) {
    const done = Boolean(gatesState[gate.id]);
    const position = ganttPosition(bar.start, bar.end);
    const status = done ? (type === "application" ? "已完成" : "已通过") : "未开始";
    return `
      <label class="gantt-gate-bar ${safeAttr(type)} lane-${bar.lane}${done ? " complete" : ""}" style="--gantt-left:${position.left}%;--gantt-width:${position.width}%" title="${safeAttr(`${gate.proof}｜完成：${gate.pass}｜未过：${gate.miss}`)}">
        <input type="checkbox" data-roadmap-gate="${safeAttr(gate.id)}" aria-label="${safeAttr(`${gate.code} ${gate.name}，${status}`)}"${done ? " checked" : ""} />
        <span class="gantt-gate-copy"><b>${safe(gate.code)} · ${safe(gate.name)}</b><small>${safe(gate.displayDate || formatDate(gate.date))}</small></span>
        <strong>${done ? "✓" : "○"}<span>${safe(status)}</span></strong>
        <i class="gantt-milestone" aria-hidden="true"></i>
      </label>
    `;
  }

  function ganttPosition(start, end) {
    const point = (value, endOfDay) => {
      const [year, month, day] = value.split("-").map(Number);
      const monthKey = `${year}-${String(month).padStart(2, "0")}`;
      const monthIndex = GATE_GANTT_MONTHS.indexOf(monthKey);
      const daysInMonth = new Date(year, month, 0).getDate();
      const dayOffset = endOfDay ? day / daysInMonth : (day - 1) / daysInMonth;
      return ((monthIndex + dayOffset) / GATE_GANTT_MONTHS.length) * 100;
    };
    const left = point(start, false);
    const right = point(end, true);
    return { left: left.toFixed(3), width: Math.max(right - left, 1.5).toFixed(3) };
  }

  function renderRoadmapTimeline() {
    const monthNames = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    const months = new Map(ROADMAP_MONTHS.map((row) => [row[0], row]));
    state.planningTasks.forEach((task) => {
      [...task.months, ...task.dates.map(PlanningTasks.monthOf)].forEach((month) => {
        if (!months.has(month)) months.set(month, [month, "", {}, "", {}, {}, ""]);
      });
    });
    const rows = [...months.values()].sort((a, b) => a[0].localeCompare(b[0]));
    el.roadmapTimelineBody.innerHTML = rows.map((row, index) => {
      const [year, month] = row[0].split("/");
      const monthNumber = Number(month);
      const yearBoundary = monthNumber === 1 ? " year-boundary" : "";
      return `
        <div class="vertical-gantt-row${yearBoundary}" role="row">
          <div class="vertical-gantt-time${index === 0 ? " first" : ""}${index === rows.length - 1 ? " last" : ""}" role="rowheader">
            <time datetime="${safeAttr(`${year}-${month}`)}"><b>${safe(year)}</b><strong>${safe(monthNames[monthNumber - 1])}</strong></time>
            <span class="roadmap-phase-tag">${safe(row[1])}</span>
            ${row[6] ? `<span class="vertical-gantt-grad">${safe(row[6])}</span>` : ""}
          </div>
          ${renderVerticalGanttCell(row[0], "research")}
          ${renderVerticalGanttCell(row[0], "ielts")}
          ${renderVerticalGanttCell(row[0], "external")}
          ${renderVerticalGanttCell(row[0], "application")}
        </div>
      `;
    }).join("");
  }

  function sharedLanes(module) {
    return [...new Set([...(GANTT_LANES[module] || [""]), ...state.planningTasks.filter((task) => task.module === module).flatMap(PlanningTasks.lanesOf)])];
  }

  function taskLaneLabel(task) {
    return PlanningTasks.lanesOf(task).join("／");
  }

  function applicationLanePicker(task) {
    const selected = PlanningTasks.lanesOf(task);
    const label = selected.length ? selected.join("／") : "未选择";
    return `<details class="shared-region-picker">
      <summary>地区 · ${safe(label)}</summary>
      <fieldset aria-label="选择地区或国家（可多选）">
        ${sharedLanes("application").map((lane) => `<label><input type="checkbox" data-shared-lane-option="${safeAttr(task.id)}" value="${safeAttr(lane)}"${selected.includes(lane) ? " checked" : ""} /><span>${safe(lane)}</span></label>`).join("")}
      </fieldset>
    </details>`;
  }

  function planningTaskMarkup(task, { date = "", library = false } = {}) {
    const dates = task.dates.map((value) => `<button type="button" class="shared-task-date" data-open-planning-date="${safeAttr(value)}">${safe(value.slice(5))}</button>`).join("");
    return `<div class="shared-task${task.done ? " complete" : ""}" data-shared-task="${safeAttr(task.id)}">
      <input type="checkbox" data-shared-done="${safeAttr(task.id)}" aria-label="完成 ${safeAttr(task.text)}"${task.done ? " checked" : ""} />
      <div class="shared-task-body">
        <textarea rows="2" data-shared-text="${safeAttr(task.id)}" aria-label="任务内容">${safe(task.text)}</textarea>
        ${task.module === "application" ? applicationLanePicker(task) : library ? `<select data-shared-lane="${safeAttr(task.id)}" aria-label="任务分栏">${sharedLanes(task.module).map((lane) => `<option value="${safeAttr(lane)}"${PlanningTasks.inLane(task, lane) ? " selected" : ""}>${safe(lane || "IELTS")}</option>`).join("")}</select>` : ""}
        ${dates ? `<div class="shared-task-dates">${dates}</div>` : ""}
        ${library ? `<button type="button" class="shared-date-picker-button" data-task-date-picker="${safeAttr(task.id)}">选择／管理日期${task.dates.length ? `（${task.dates.length}天）` : ""}</button>` : ""}
      </div>
      <button type="button" class="shared-remove" ${date ? `data-unassign-task="${safeAttr(task.id)}" data-date="${safeAttr(date)}" title="从当天移除" aria-label="从当天移除"` : `data-delete-task="${safeAttr(task.id)}" title="删除任务及其日期安排" aria-label="删除任务"`}>×</button>
    </div>`;
  }

  function planningAddForm(module, month = "") {
    const laneControl = module === "application"
      ? `<fieldset class="shared-add-regions"><legend>地区／国家（可多选）</legend>${sharedLanes(module).map((lane) => `<label><input type="checkbox" name="lanes" value="${safeAttr(lane)}" /><span>${safe(lane)}</span></label>`).join("")}</fieldset>`
      : `<select name="lane" aria-label="任务分栏">${sharedLanes(module).map((lane) => `<option value="${safeAttr(lane)}">${safe(lane || "IELTS")}</option>`).join("")}</select>`;
    return `<form class="shared-add-form" data-shared-add="${safeAttr(module)}" data-month="${safeAttr(month)}">
      ${laneControl}
      <input name="text" required aria-label="新任务" placeholder="新任务" />
      <button type="submit" title="添加任务" aria-label="添加任务">+</button>
    </form>`;
  }

  // 从甘特排班跳到 PhD 页对应导师：切页→展开该校→把面板横向与纵向都滚到位→闪一下。
  // 导师分散在 HK／TW／EU 三个面板里，而面板是横向分页的，所以两个方向都要滚。
  function focusAdvisor(advisorId) {
    if (!advisorId) return;
    setView("phd");
    const field = document.querySelector(`[data-advisor-id="${CSS.escape(advisorId)}"]`);
    if (!field) return;
    const row = field.closest(".phd-advisor-row");
    const school = field.closest("details[data-phd-school]");
    if (school && !school.open) {
      school.open = true;
      openSchools.add(school.dataset.phdSchool);
    }
    const panel = field.closest(".hk-application-panel");
    const scroller = field.closest(".application-panels-scroller");
    // 不用 scrollIntoView：它会滚动所有可滚动祖先，把下面设好的横向位置冲掉；
    // 而且这个 scroller 是 scroll-snap: x mandatory ＋ scroll-behavior: smooth，
    // 平滑滚动在这里并不可靠。两个方向都直接设定位置。
    if (panel && scroller) {
      const pages = [...scroller.querySelectorAll(".hk-application-panel")];
      const index = pages.indexOf(panel);
      const step = pages.length > 1 ? pages[1].offsetLeft - pages[0].offsetLeft : panel.offsetWidth;
      // 必须用 scrollTo({behavior:"instant"})：CSS 的 scroll-behavior: smooth
      // 连直接赋值 scrollLeft 都会animate，150ms 后还没到位。
      if (index >= 0 && step > 0) scroller.scrollTo({ left: index * step, behavior: "instant" });
    }
    if (row && panel) {
      const delta = row.getBoundingClientRect().top - panel.getBoundingClientRect().top;
      panel.scrollTo({ top: panel.scrollTop + delta - panel.clientHeight / 2 + row.offsetHeight / 2, behavior: "instant" });
    }
    if (row) {
      row.classList.remove("advisor-flash");
      void row.offsetWidth;
      row.classList.add("advisor-flash");
      setTimeout(() => row.classList.remove("advisor-flash"), 2600);
    }
  }

  function renderVerticalGanttCell(month, track) {
    const tasks = PlanningTasks.forMonth(state.planningTasks, month, track);
    const lanes = sharedLanes(track);
    return `<div class="vertical-gantt-cell ${safeAttr(track)}" role="cell" data-planning-month="${safeAttr(month)}" data-planning-track="${safeAttr(track)}">
      ${track === "application" ? outreachRosterMarkup(month) : ""}
      ${lanes.map((lane) => {
        const entries = tasks.filter((task) => PlanningTasks.inLane(task, lane));
        return entries.length ? `<div class="shared-month-lane"><span class="vertical-gantt-lane-label">${safe(lane)}</span>${entries.map((task) => planningTaskMarkup(task)).join("")}</div>` : "";
      }).join("")}
      ${planningAddForm(track, month)}
    </div>`;
  }

  function datedPlanNodes(date) {
    return PlanningTasks.forDate(state.planningTasks, date);
  }

  function planModuleLabel(moduleKey) {
    return PLAN_MODULES.find((module) => module.key === moduleKey)?.label || moduleKey;
  }

  function sharedDayMarkup(date, module) {
    const tasks = PlanningTasks.forDate(state.planningTasks, date, module);
    const available = state.planningTasks.filter((task) => task.module === module && !task.dates.includes(date));
    return `<div class="shared-day-tasks" data-shared-day="${safeAttr(date)}" data-shared-track="${safeAttr(module)}">
      ${tasks.map((task) => planningTaskMarkup(task, { date })).join("")}
      <form class="shared-assign-form" data-day-assign="${safeAttr(date)}">
        <select name="taskId" required aria-label="选择${safeAttr(planModuleLabel(module))}任务"><option value="">选择任务</option>${available.map((task) => `<option value="${safeAttr(task.id)}">${safe(taskLaneLabel(task) ? taskLaneLabel(task) + " · " : "")}${safe(task.text)}</option>`).join("")}</select>
        <button type="submit" title="排入当天" aria-label="排入当天">+</button>
      </form>
      <form class="shared-add-form shared-day-add" data-shared-add="${safeAttr(module)}" data-day-date="${safeAttr(date)}">
        <select name="lane" aria-label="任务分栏">${sharedLanes(module).map((lane) => `<option value="${safeAttr(lane)}">${safe(lane || "IELTS")}</option>`).join("")}</select>
        <input name="text" required aria-label="新任务" placeholder="直接新增到当天" />
        <button type="submit" title="新增并排入当天" aria-label="新增并排入当天">+</button>
      </form>
    </div>`;
  }

  function ensurePlanningDate(date) {
    if (!mainByDate.has(date)) {
      mainPlan.push({ ...createBlankPlanRow(date), projectType: "", projectModule: "", projectPlan: "" });
      mainPlan.sort((a, b) => a.date.localeCompare(b.date));
      persistPlanRows();
      rebuildPlanIndexes();
    }
  }

  function updatePlanningSlots() {
    const byId = new Map(state.planningTasks.map((task) => [task.id, task]));
    Object.entries(state.schedule || {}).forEach(([date, slots]) => {
      Object.entries(slots).forEach(([hour, value]) => {
        const slot = normalizeSlot(value);
        const prefix = `${date}:planning:`;
        if (!slot.taskId.startsWith(prefix)) return;
        const task = byId.get(slot.taskId.slice(prefix.length));
        if (task?.dates.includes(date)) slots[hour] = { ...slot, text: [taskLaneLabel(task), task.text].filter(Boolean).join(" · ") };
        else { delete slots[hour]; delete state.savedSlots?.[date]?.[hour]; }
      });
    });
  }

  function refreshPlanning(except = null) {
    updatePlanningSlots();
    saveState();
    if (except !== el.moduleCatalog) renderModuleCatalog();
    if (except !== el.planTableBody) renderPlanTable();
    if (except !== el.roadmapTaskGroups) renderRoadmap();
    else renderRoadmapStats();
    renderCalendar();
    if (except !== el.dayPlanNodes) renderSelectedDay();
  }

  function openTaskDatePicker(taskId) {
    const task = state.planningTasks.find((item) => item.id === taskId);
    if (!task) return;
    const anchor = task.dates[0] || selectedDate || calendarToday;
    taskDatePicker = {
      taskId,
      visibleMonth: anchor.slice(0, 7),
      selected: new Set(task.dates),
    };
    el.taskDatePickerTitle.textContent = task.text;
    renderTaskDatePicker();
    el.taskDateDialog.showModal();
  }

  function renderTaskDatePicker() {
    const [year, month] = taskDatePicker.visibleMonth.split("-").map(Number);
    const firstDate = `${year}-${pad(month)}-01`;
    const mondayOffset = (new Date(`${firstDate}T00:00:00Z`).getUTCDay() + 6) % 7;
    const gridStart = addDays(firstDate, -mondayOffset);
    el.taskDatePickerMonth.textContent = `${year} 年 ${month} 月`;
    el.taskDatePickerCount.textContent = `已选 ${taskDatePicker.selected.size} 天`;
    el.taskDatePickerGrid.innerHTML = Array.from({ length: 42 }, (_, index) => {
      const date = addDays(gridStart, index);
      const selected = taskDatePicker.selected.has(date);
      const outside = !date.startsWith(taskDatePicker.visibleMonth);
      return `<button type="button" role="gridcell" data-task-picker-date="${safeAttr(date)}" aria-label="${safeAttr(formatDate(date))}" aria-pressed="${selected}" class="task-date-picker-day${selected ? " selected" : ""}${outside ? " outside" : ""}${date === calendarToday ? " today" : ""}"><span>${Number(date.slice(8))}</span></button>`;
    }).join("");
  }

  function moveTaskDatePickerMonth(offset) {
    const [year, month] = taskDatePicker.visibleMonth.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1 + offset, 1));
    taskDatePicker.visibleMonth = `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
    renderTaskDatePicker();
  }

  function bindTaskDatePicker() {
    el.taskDatePickerPrev.addEventListener("click", () => moveTaskDatePickerMonth(-1));
    el.taskDatePickerNext.addEventListener("click", () => moveTaskDatePickerMonth(1));
    el.taskDatePickerClear.addEventListener("click", () => {
      taskDatePicker.selected.clear();
      renderTaskDatePicker();
    });
    el.taskDatePickerGrid.addEventListener("click", (event) => {
      const button = event.target.closest("[data-task-picker-date]");
      if (!button) return;
      const date = button.dataset.taskPickerDate;
      if (taskDatePicker.selected.has(date)) taskDatePicker.selected.delete(date);
      else taskDatePicker.selected.add(date);
      renderTaskDatePicker();
    });
    el.taskDatePickerApply.addEventListener("click", () => {
      const task = state.planningTasks.find((item) => item.id === taskDatePicker.taskId);
      if (!task) return;
      const dates = PlanningTasks.setDates(task, [...taskDatePicker.selected]);
      dates.forEach(ensurePlanningDate);
      el.taskDateDialog.close();
      refreshPlanning();
      showSaved(dates.length ? `已同步 ${dates.length} 个日期` : "已清除日期安排");
    });
  }

  function bindSharedPlanningControls() {
    [el.moduleCatalog, el.planTableBody, el.roadmapTaskGroups, el.dayPlanNodes].filter(Boolean).forEach((container) => {
      container.addEventListener("submit", (event) => {
        const form = event.target;
        if (!form.matches(".shared-add-form, .shared-assign-form")) return;
        event.preventDefault();
        const fields = new FormData(form);
        if (form.dataset.sharedAdd) {
          const text = String(fields.get("text") || "").trim();
          if (!text) return;
          const lanes = form.dataset.sharedAdd === "application" ? fields.getAll("lanes").map(String) : [fields.get("lane")].filter(Boolean);
          if (form.dataset.sharedAdd === "application" && !lanes.length) {
            showSaved("请至少选择一个地区／国家");
            return;
          }
          state.planningTasks.push(PlanningTasks.normalize({
            id: `task:${crypto.randomUUID()}`, module: form.dataset.sharedAdd,
            lane: lanes[0], lanes, text,
            months: form.dataset.month ? [form.dataset.month] : [],
            dates: form.dataset.dayDate ? [form.dataset.dayDate] : [],
          }));
          if (form.dataset.dayDate) ensurePlanningDate(form.dataset.dayDate);
        } else {
          const id = fields.get("taskId");
          const date = form.dataset.dayAssign;
          const task = state.planningTasks.find((item) => item.id === id);
          if (!PlanningTasks.assign(task, date)) return;
          ensurePlanningDate(date);
        }
        refreshPlanning();
        showSaved("日、月计划已同步");
      });
      container.addEventListener("change", (event) => {
        const input = event.target;
        const id = input.dataset.sharedText || input.dataset.sharedDone || input.dataset.sharedLane || input.dataset.sharedLaneOption;
        if (!id) return;
        const task = state.planningTasks.find((item) => item.id === id);
        if (!task) return;
        if (input.dataset.sharedDone) {
          task.done = input.checked;
          input.closest(".shared-task").classList.toggle("complete", task.done);
        } else if (input.dataset.sharedLaneOption) {
          const selected = [...input.closest(".shared-region-picker").querySelectorAll("[data-shared-lane-option]:checked")].map((option) => option.value);
          if (!selected.length) {
            input.checked = true;
            showSaved("请至少保留一个地区／国家");
            return;
          }
          PlanningTasks.setLanes(task, selected);
        } else if (input.dataset.sharedLane) PlanningTasks.setLanes(task, [input.value]);
        else {
          if (!input.value.trim()) { input.value = task.text; return; }
          task.text = input.value.trim();
        }
        refreshPlanning(input.dataset.sharedLaneOption ? null : container);
      });
      container.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button) return;
        if (button.dataset.taskDatePicker) {
          openTaskDatePicker(button.dataset.taskDatePicker);
          return;
        }
        if (button.dataset.openPlanningDate) {
          selectedDate = button.dataset.openPlanningDate;
          visibleMonth = selectedDate.slice(0, 7);
          setView("calendar");
          renderCalendar();
          renderSelectedDay();
          return;
        }
        if (button.dataset.deleteTask) {
          state.planningTasks = state.planningTasks.filter((task) => task.id !== button.dataset.deleteTask);
        } else if (button.dataset.unassignTask) {
          const task = state.planningTasks.find((item) => item.id === button.dataset.unassignTask);
          task.dates = task.dates.filter((date) => date !== button.dataset.date);
        } else return;
        refreshPlanning();
      });
    });
  }

  // ---- 欧洲面板 ---------------------------------------------------------
  // 资料来自 eu-radar.js（由 gan-phd-radar 资料集 ＋《歐洲博士制度比較與申請策略》合并）。
  // 分组按申请机制 A／B／C，不按地理。

  const GROUP_TONE = { A: "group-a", B: "group-b", C: "group-c" };
  const JOB_STATUS = {
    active: { label: "可投", cls: "ok" },
    upcoming: { label: "即将开放", cls: "soon" },
    verify: { label: "需核对", cls: "warn" },
    closed: { label: "已结束", cls: "off" },
  };

  function renderEuropePanel() {
    const groupPanel = document.getElementById("advisorMailGroups");
    const groups = new Map();
    for (const r of ACTIVE_OUTREACH) {
      if (!groups.has(r.date)) groups.set(r.date, []);
      const days = [...new Set([outreachPrepDate(r, 2), outreachPrepDate(r, 1)])];
      groups.get(r.date).push(`${r.who}${r.tier === "条件备选" ? "（条件备选）" : ""} · ${days.map((d) => d.slice(5)).join("、")} 准备`);
    }
    groupPanel.innerHTML = `<ol class="hk-application-timeline">${[...groups].map(([date, names]) =>
      `<li class="internal"><time>${safe(date)} 寄信</time><b>${safe(names.join("；"))}</b></li>`).join("")}</ol>`;
    const france = document.getElementById("frApplicationCards");
    if (france) france.innerHTML = FRANCE_APPLICATIONS.map((f) => `
      <article><header><span>${safe(f.school)} · ${safe(f.date.slice(5).replace("-", "/"))}</span><h3>${safe(f.name)}</h3></header>
      <p><b>${safe(f.focus)}</b></p><p>${safe(f.note)}</p>
      <p>跟进（${safe(f.follow)}）：${safe(f.next)}</p>
      <nav><a href="${safeAttr(f.url)}" target="_blank" rel="noopener">官方资料</a></nav></article>`).join("");
    const data = window.EU_RADAR;
    if (!data || !el.euGroups) return;

    if (el.euVerifiedAt) el.euVerifiedAt.textContent = `资料核对于 ${data.VERIFIED_AT.slice(0, 10)}`;

    el.euGroups.innerHTML = data.GROUPS.map((group) => `
      <article class="eu-group ${GROUP_TONE[group.id] || ""}">
        <header>
          <span class="eu-group-tag">Group ${safe(group.id)}</span>
          <h3>${safe(group.name)}</h3>
          <p class="eu-group-countries">${group.countries.map((c) => `<i>${safe(c)}</i>`).join("")}</p>
        </header>
        <p class="eu-group-idea">${safe(group.idea)}</p>
        <div class="eu-group-cols">
          <div><h4>共用材料</h4><ul>${group.materials.map((m) => `<li>${safe(m)}</li>`).join("")}</ul></div>
          <div><h4>怎么投</h4><ol>${group.steps.map((t) => `<li>${safe(t)}</li>`).join("")}</ol></div>
        </div>
      </article>`).join("");

    if (el.euSystems) {
      el.euSystems.innerHTML = data.SYSTEMS.map((row) => `
        <article class="eu-system" data-group="${safeAttr(row.group)}">
          <header><strong>${safe(row.country)}</strong><span class="eu-system-group">Group ${safe(row.group)}</span></header>
          <dl>
            <div><dt>博士身分</dt><dd>${safe(row.identity)}</dd></div>
            <div><dt>主要入口</dt><dd>${safe(row.entry)}</dd></div>
            <div><dt>经费与录取</dt><dd>${safe(row.funding)}</dd></div>
            <div><dt>课程</dt><dd>${safe(row.coursework)}</dd></div>
            <div><dt>该怎么做</dt><dd class="eu-system-action">${safe(row.action)}</dd></div>
            <div><dt>搜寻入口</dt><dd>${safe(row.sources)}</dd></div>
          </dl>
        </article>`).join("");
    }

    if (el.euJobs) {
      const open = data.JOBS.filter((job) => job.status !== "closed").length;
      if (el.euJobsCount) el.euJobsCount.textContent = `${open} 个在列 · 共 ${data.JOBS.length} 笔（含已结束）`;
      el.euJobs.innerHTML = data.JOBS.map((job) => {
        const status = JOB_STATUS[job.status] || { label: job.status, cls: "off" };
        return `
        <article class="eu-job status-${safeAttr(status.cls)}">
          <header>
            <span class="eu-job-status ${safeAttr(status.cls)}">${safe(status.label)}</span>
            <span class="eu-job-where">${safe(job.country)} · ${safe(job.city)}</span>
            ${job.relevance === "core" ? '<span class="eu-job-core">核心匹配</span>' : '<span class="eu-job-adjacent">相邻领域</span>'}
          </header>
          <h4>${job.sourceUrl ? `<a href="${safeAttr(job.sourceUrl)}" target="_blank" rel="noopener">${safe(job.title)}</a>` : safe(job.title)}</h4>
          <p class="eu-job-org">${safe(job.organization)}</p>
          <dl>
            <div><dt>截止</dt><dd>${safe(job.deadlineText)}</dd></div>
            <div><dt>起聘</dt><dd>${safe(job.startDate)}</dd></div>
            <div><dt>薪资</dt><dd>${safe(job.salary)}</dd></div>
          </dl>
          ${!job.skills.length ? "" : `<p class="eu-job-skills">${job.skills.map((s) => `<i>${safe(s)}</i>`).join("")}</p>`}
          ${!job.note ? "" : `<p class="eu-job-note">${safe(job.note)}</p>`}
        </article>`;
      }).join("");
    }

    if (el.euSearchMatrix) {
      el.euSearchMatrix.innerHTML = `<h4>搜寻矩阵</h4>${data.SEARCH_MATRIX.map((row) => `
        <div class="eu-matrix-row"><span>${safe(row.level)}</span><code>${safe(row.terms)}</code></div>`).join("")}
        <p class="eu-matrix-example">实务搜寻式：<code>"PhD" AND (GaN OR III-Nitride) AND (reliability OR TCAD)</code></p>`;
    }

    if (el.euTriage) {
      el.euTriage.innerHTML = data.TRIAGE.map((item) => `
        <li><strong>${safe(item.q)}</strong><span>${safe(item.hint)}</span></li>`).join("")
        + '<li class="eu-triage-rule"><strong>判准</strong><span>只要第 1、2 题答不出来，就先不要把它当成「有薪博士」。</span></li>';
    }

    if (el.euSources) {
      const byCountry = new Map();
      data.SOURCES.forEach((src) => {
        if (!byCountry.has(src.country)) byCountry.set(src.country, []);
        byCountry.get(src.country).push(src);
      });
      if (el.euSourcesCount) el.euSourcesCount.textContent = `${data.SOURCES.length} 个入口 · ${byCountry.size} 个地区`;
      el.euSources.innerHTML = [...byCountry.entries()].map(([country, list]) => `
        <div class="eu-source-group">
          <h4>${safe(country)}</h4>
          <ul>${list.map((src) => `
            <li>
              <a href="${safeAttr(src.url)}" target="_blank" rel="noopener">${safe(src.name)}</a>
              <span class="eu-source-kind">${safe(src.kind)} · 查看频率 ${safe(src.cadence)}</span>
              ${!src.note ? "" : `<span class="eu-source-note">${safe(src.note)}</span>`}
            </li>`).join("")}</ul>
        </div>`).join("");
    }
  }

  function renderPhdTracker() {
    renderEuropePanel();
    const regions = state.phdTracker?.regions || [];
    const schools = regions.flatMap((region) => region.schools || []);
    const advisors = schools.flatMap((school) => school.advisors || []);
    const cvDone = advisors.filter((advisor) => advisor.cvDone).length;
    const active = advisors.filter((advisor) => !["研究中", "准备联系", "暂停"].includes(advisor.status)).length;
    el.phdSchoolCount.textContent = String(schools.length);
    el.phdAdvisorCount.textContent = String(advisors.length);
    el.phdCvCount.textContent = `${cvDone} / ${advisors.length}`;
    el.phdActiveCount.textContent = String(active);
    // Each region's school/advisor tracker renders into the slot inside its own
    // timeline panel (HK / TW) or region column (EU), so the roster lines up
    // with the panel above it.
    captureOpenSchools();
    regions.forEach((region) => {
      const slot = document.querySelector(`[data-region-slot="${region.id}"]`);
      if (!slot) return;
      const advisorTotal = region.schools.reduce((count, school) => count + school.advisors.length, 0);
      slot.innerHTML = `
        <div class="phd-region-tracker-head">
          <h3>导师追踪</h3>
          <span>${region.schools.length} 所 · ${advisorTotal} 位导师</span>
        </div>
        <div class="phd-school-list">
          ${region.schools.length ? region.schools.map((school) => renderPhdSchool(region, school)).join("") : '<p class="phd-region-empty">尚未加入学校。可在下方新增第一所。</p>'}
        </div>
        <form class="phd-add-school" data-add-phd-school="${safeAttr(region.id)}">
          <label><span>新增学校／机构</span><input name="schoolName" type="text" placeholder="输入学校名称" required /></label>
          <button type="submit">＋ 添加学校</button>
        </form>
      `;
    });
  }

  // 重绘会重建 DOM，展开状态只能在覆盖前从现有节点读回来。
  // 不能依赖 toggle 事件：它是异步派发的，可能晚于本次重绘。
  function captureOpenSchools() {
    const nodes = document.querySelectorAll("details[data-phd-school]");
    if (!nodes.length) return;
    openSchools.clear();
    nodes.forEach((node) => {
      if (node.open) openSchools.add(node.dataset.phdSchool);
    });
  }

  function renderPhdSchool(region, school) {
    // 收起时也要能看出这所学校有什么：梯队徽章直接摆在 summary 上。
    const tiers = school.advisors.map((advisor) => advisor.tier).filter(Boolean);
    const keyCount = school.advisors.reduce((count, advisor) => count + (advisor.papers || []).filter((paper) => paper.key).length, 0);
    return `
      <details class="phd-school" data-phd-school="${safeAttr(school.id)}"${openSchools.has(school.id) ? " open" : ""}>
        <summary class="phd-school-summary">
          <strong>${safe(school.name)}</strong>
          <span class="phd-school-count">${school.advisors.length} 位导师</span>
          ${!tiers.length ? "" : `<span class="phd-school-tiers">${tiers.map((tier) => `<i class="advisor-tier tier-${safeAttr(tier.replace(/[^A-Za-z]/g, "").toLowerCase() || "x")}">${safe(tier)}</i>`).join("")}</span>`}
          ${!keyCount ? "" : `<span class="phd-school-key">★ 必读论文 ${keyCount} 篇</span>`}
        </summary>
        <header class="phd-school-header">
          <label><span>学校／机构</span><input data-phd-school-name="true" data-region-id="${safeAttr(region.id)}" data-school-id="${safeAttr(school.id)}" value="${safeAttr(school.name)}" aria-label="学校名称" /></label>
          <button class="phd-delete-button" type="button" data-delete-phd-school="${safeAttr(school.id)}" data-region-id="${safeAttr(region.id)}">删除学校</button>
        </header>
        <div class="phd-advisor-table">
          <div class="phd-advisor-table-head" aria-hidden="true"><span>导师</span><span>Email</span><span>对应 CV</span><span>状态</span><span></span></div>
          ${school.advisors.length ? school.advisors.map((advisor) => renderPhdAdvisor(region, school, advisor)).join("") : '<p class="phd-advisor-empty">还没有导师记录。</p>'}
        </div>
        <form class="phd-add-advisor" data-add-phd-advisor="${safeAttr(school.id)}" data-region-id="${safeAttr(region.id)}">
          <label><span>导师姓名</span><input name="advisorName" type="text" placeholder="Professor name" required /></label>
          <label><span>Email</span><input name="advisorEmail" type="email" placeholder="name@university.edu" /></label>
          <button type="submit">＋ 添加导师</button>
        </form>
      </details>
    `;
  }

  function renderPhdAdvisor(region, school, advisor) {
    const common = `data-region-id="${safeAttr(region.id)}" data-school-id="${safeAttr(school.id)}" data-advisor-id="${safeAttr(advisor.id)}"`;
    return `
      <div class="phd-advisor-row${advisor.tier ? " has-brief" : ""}">
        ${!advisor.tier && !advisor.focus ? "" : `<div class="advisor-brief">
          ${!advisor.tier ? "" : `<span class="advisor-tier tier-${safeAttr(advisor.tier.replace(/[^A-Za-z]/g, "").toLowerCase() || "x")}">${safe(advisor.tier)}</span>`}
          ${!advisor.match ? "" : `<span class="advisor-match">匹配 ${safe(advisor.match)}</span>`}
          ${!advisor.studyOrder ? "" : `<span class="advisor-order">优先研究 ${safe(String(advisor.studyOrder))}</span>`}
          ${!advisor.url ? "" : `<a class="advisor-link" href="${safeAttr(advisor.url)}" target="_blank" rel="noopener">官方页面</a>`}
          ${!advisor.focus ? "" : `<p class="advisor-focus">${safe(advisor.focus)}</p>`}
          ${!advisor.note ? "" : `<p class="advisor-note">${safe(advisor.note)}</p>`}
          ${!advisor.papers?.length ? "" : `<details class="advisor-papers">
            <summary>近五年代表作 ${advisor.papers.length} 篇（DOI／官方来源可点）</summary>
            <ol>${advisor.papers.map((paper) => `<li${paper.key ? ' class="key-paper"' : ""}>
              <span class="paper-meta">${safe(String(paper.y))} · ${safe(paper.v)}${paper.key ? " · ★必读" : ""}</span>
              <a href="${safeAttr(paper.doi ? `https://doi.org/${paper.doi}` : paper.url)}" target="_blank" rel="noopener">${safe(paper.t)}</a>
              <code>${safe(paper.doi || paper.source || "官方来源")}</code>
            </li>`).join("")}</ol>
          </details>`}
          ${!advisor.papersNote ? "" : `<p class="advisor-papers-note">查不到可靠 DOI：${safe(advisor.papersNote)}</p>`}
        </div>`}
        <label><span>导师</span><input ${common} data-phd-advisor-field="name" value="${safeAttr(advisor.name)}" placeholder="Professor name" aria-label="导师姓名" /></label>
        <label><span>Email</span><input ${common} data-phd-advisor-field="email" type="email" value="${safeAttr(advisor.email)}" placeholder="name@university.edu" aria-label="导师 Email" /></label>
        <label class="phd-cv-check"><input ${common} data-phd-advisor-cv="true" type="checkbox"${advisor.cvDone ? " checked" : ""} /><span>${advisor.cvDone ? "✓ 已完成" : "○ 未完成"}</span></label>
        <label><span>状态</span><select ${common} data-phd-advisor-status="true" aria-label="申请状态">${PHD_APPLICATION_STATUSES.map((status) => `<option${status === advisor.status ? " selected" : ""}>${safe(status)}</option>`).join("")}</select></label>
        <button class="phd-delete-button advisor" type="button" ${common} data-delete-phd-advisor="true" aria-label="删除 ${safeAttr(advisor.name || "导师")}">删除</button>
      </div>
    `;
  }

  function addPhdSchool(form) {
    const region = state.phdTracker.regions.find((item) => item.id === form.dataset.addPhdSchool);
    const name = new FormData(form).get("schoolName")?.trim();
    if (!region || !name) return;
    region.schools.push({ id: makePhdId("school"), name, advisors: [] });
    form.reset();
    saveState();
    renderPhdTracker();
    showSaved("学校已添加");
  }

  function addPhdAdvisor(form) {
    const school = findPhdSchool(form.dataset.regionId, form.dataset.addPhdAdvisor);
    const formData = new FormData(form);
    const name = formData.get("advisorName")?.trim();
    const email = formData.get("advisorEmail")?.trim() || "";
    if (!school || !name) return;
    school.advisors.push({ id: makePhdId("advisor"), name, email, cvDone: false, status: "研究中" });
    form.reset();
    saveState();
    renderPhdTracker();
    showSaved("导师已添加");
  }

  function updatePhdTextField(target) {
    if (target.matches("[data-phd-school-name]")) {
      const school = findPhdSchool(target.dataset.regionId, target.dataset.schoolId);
      if (!school) return;
      school.name = target.value;
      saveState();
      return;
    }
    if (!target.matches("[data-phd-advisor-field]")) return;
    const advisor = findPhdAdvisor(target.dataset.regionId, target.dataset.schoolId, target.dataset.advisorId);
    if (!advisor) return;
    advisor[target.dataset.phdAdvisorField] = target.value;
    saveState();
  }

  function updatePhdControl(target) {
    if (target.matches("[data-phd-school-name]")) {
      const school = findPhdSchool(target.dataset.regionId, target.dataset.schoolId);
      if (!school) return;
      school.name = target.value.trim() || "未命名学校";
      saveState();
      renderPhdTracker();
      return;
    }
    const advisor = findPhdAdvisor(target.dataset.regionId, target.dataset.schoolId, target.dataset.advisorId);
    if (!advisor) return;
    if (target.matches("[data-phd-advisor-cv]")) advisor.cvDone = target.checked;
    if (target.matches("[data-phd-advisor-status]")) advisor.status = target.value;
    saveState();
    renderPhdTracker();
  }

  function deletePhdAdvisor(button) {
    const school = findPhdSchool(button.dataset.regionId, button.dataset.schoolId);
    const advisor = findPhdAdvisor(button.dataset.regionId, button.dataset.schoolId, button.dataset.advisorId);
    if (!school || !advisor || !window.confirm(`要删除导师「${advisor.name || "未命名"}」吗？`)) return;
    school.advisors = school.advisors.filter((item) => item.id !== advisor.id);
    saveState();
    renderPhdTracker();
    showSaved("导师已删除");
  }

  function deletePhdSchool(button) {
    const region = state.phdTracker.regions.find((item) => item.id === button.dataset.regionId);
    const school = findPhdSchool(button.dataset.regionId, button.dataset.deletePhdSchool);
    if (!region || !school || !window.confirm(`要删除「${school.name || "未命名学校"}」和其中的 ${school.advisors.length} 位导师吗？`)) return;
    region.schools = region.schools.filter((item) => item.id !== school.id);
    saveState();
    renderPhdTracker();
    showSaved("学校已删除");
  }

  function findPhdSchool(regionId, schoolId) {
    return state.phdTracker?.regions.find((region) => region.id === regionId)?.schools.find((school) => school.id === schoolId);
  }

  function findPhdAdvisor(regionId, schoolId, advisorId) {
    return findPhdSchool(regionId, schoolId)?.advisors.find((advisor) => advisor.id === advisorId);
  }

  function makePhdId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function renderCalendar() {
    el.monthTitle.textContent = monthLabel(visibleMonth);
    renderTestBankStatus();
    el.monthGrid.innerHTML = "";
    el.monthGrid.classList.toggle("reschedule-mode", rescheduleMode);

    const [year, month] = visibleMonth.split("-").map(Number);
    const first = new Date(year, month - 1, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const start = new Date(year, month - 1, 1 - startOffset);

    for (let index = 0; index < 42; index += 1) {
      const current = new Date(start);
      current.setDate(start.getDate() + index);
      const iso = toIso(current);
      const plan = mainByDate.get(iso);
      const trainingItems = trainingItemsForPlan(plan, { date: iso });
      const missingIelts = missingTasksForDate(iso).some((task) => task.kind === "ielts");
      const scheduledIelts = [...scheduledTaskIds(iso)].some((taskId) => taskId.includes(":ielts"));
      const button = document.createElement("button");
      button.type = "button";
      button.className = "day-cell";
      button.classList.toggle("paper-day", trainingItems.length > 0);
      button.classList.toggle("outside", iso.slice(0, 7) !== visibleMonth);
      button.classList.toggle("selected", iso === selectedDate);
      button.classList.toggle("today", iso === calendarToday);
      button.classList.toggle("exam-day", isExamDay(plan));
      if (iso === calendarToday) button.setAttribute("aria-current", "date");
      button.classList.toggle("has-warning", trainingItems.length > 0 && missingIelts);
      button.classList.toggle("has-done", trainingItems.length > 0 && scheduledIelts);
      button.classList.toggle("day-complete", trainingItems.length > 0 && isDayFullySaved(iso));
      button.innerHTML = `
        <span class="day-num">${current.getDate()}${trainingItems.length > 0 && missingIelts ? '<i class="warning-dot"></i>' : ""}</span>
        <span class="day-meta">${trainingItems.length ? renderTrainingItemsMarkup(trainingItems, { compact: true, date: iso }) : ""}</span>
      `;
      button.addEventListener("click", (event) => {
        // While rescheduling, tapping a paper picks it instead of the whole day.
        const block = rescheduleMode && event.target.closest
          ? event.target.closest(".calendar-training-block")
          : null;
        if (block?.dataset.trainingId) {
          toggleTrainingPick(block.dataset.trainingDate || iso, block.dataset.trainingId);
          return;
        }
        selectedDate = iso;
        visibleMonth = iso.slice(0, 7);
        renderCalendar();
        renderSelectedDay();
      });
      el.monthGrid.appendChild(button);
    }
  }


  // ---- IELTS reschedule ------------------------------------------------
  // Papers are never deleted: cancelling moves them into a holding pool, and
  // the pool is emptied by dropping them onto a day the user picks.

  function pickKey(date, itemId) {
    return `${date}::${itemId}`;
  }

  function shortDate(iso) {
    if (!iso) return "";
    const [, month, day] = iso.split("-");
    return `${Number(month)}月${Number(day)}日`;
  }

  function setRescheduleMode(on) {
    rescheduleMode = Boolean(on);
    if (!rescheduleMode) pickedTraining.clear();
    pickedPending.clear();
    renderCalendar();
    renderSelectedDay();
  }

  function toggleTrainingPick(date, itemId) {
    if (!date || !itemId) return;
    const key = pickKey(date, itemId);
    if (pickedTraining.has(key)) {
      pickedTraining.delete(key);
    } else {
      const item = trainingItemsForPlan(mainByDate.get(date), { date, includeOptional: true })
        .find((entry) => entry.id === itemId);
      if (!item) return;
      pickedTraining.set(key, {
        date,
        itemId: item.id,
        code: item.cambridge,
        kind: item.kind,
        label: item.label,
        title: item.title,
        full: item.full,
        module: item.module,
        duration: item.duration,
      });
    }
    renderCalendar();
    renderSelectedDay();
  }

  function cancelPickedTraining() {
    if (!pickedTraining.size) return;
    const count = pickedTraining.size;
    state.ieltsMoves = moves.cancel(state.ieltsMoves, Array.from(pickedTraining.values()), Date.now());
    pickedTraining.clear();
    saveState();
    renderAll();
    showSaved(`已取消 ${count} 项，等待重新安排`);
  }

  function placePendingOnSelectedDay() {
    if (!pickedPending.size) return;
    const count = pickedPending.size;
    state.ieltsMoves = moves.place(state.ieltsMoves, Array.from(pickedPending), selectedDate);
    pickedPending.clear();
    saveState();
    renderAll();
    showSaved(`已把 ${count} 项放到 ${shortDate(selectedDate)}`);
  }

  function restorePickedPending() {
    if (!pickedPending.size) return;
    state.ieltsMoves = moves.restore(state.ieltsMoves, Array.from(pickedPending));
    pickedPending.clear();
    saveState();
    renderAll();
    showSaved("已放回原日期");
  }

  function movedAwayFrom(date) {
    return moves.movedAway(state.ieltsMoves, date);
  }

  function rescheduleAwayNote(awayMoves) {
    const placed = awayMoves.filter((move) => move.to);
    if (!placed.length) return `${awayMoves.length}份已取消，待重排`;
    const targets = Array.from(new Set(placed.map((move) => shortDate(move.to))));
    const tail = placed.length < awayMoves.length ? `，${awayMoves.length - placed.length}份待重排` : "";
    return `已改期到 ${targets.join("、")}${tail}`;
  }

  function renderReschedulePanel() {
    if (!el.rescheduleBody || !el.rescheduleToggle) return;
    const pendingList = moves.pending(state.ieltsMoves);
    if (el.reschedulePendingCount) {
      el.reschedulePendingCount.hidden = pendingList.length === 0;
      el.reschedulePendingCount.textContent = `待重排 ${pendingList.length}`;
    }
    el.rescheduleToggle.textContent = rescheduleMode ? "退出调课" : "开始调课";
    el.rescheduleToggle.setAttribute("aria-pressed", String(rescheduleMode));
    if (el.ieltsReschedulePanel) el.ieltsReschedulePanel.classList.toggle("is-active", rescheduleMode);
    const open = rescheduleMode || pendingList.length > 0;
    el.rescheduleBody.hidden = !open;
    el.rescheduleBody.innerHTML = open
      ? `${rescheduleMode ? reschedulePickMarkup() : ""}${reschedulePendingMarkup(pendingList)}`
      : "";
  }

  function reschedulePickMarkup() {
    const items = trainingItemsForPlan(mainByDate.get(selectedDate), { date: selectedDate, includeOptional: true });
    const rows = items.length
      ? items.map((item) => {
          const checked = pickedTraining.has(pickKey(selectedDate, item.id));
          return `
          <label class="reschedule-row${checked ? " is-picked" : ""}">
            <input type="checkbox" data-pick-date="${safeAttr(selectedDate)}" data-pick-item="${safeAttr(item.id)}"${checked ? " checked" : ""} />
            <span class="reschedule-kind ${safeAttr(item.kind)}">${safe(item.label)}</span>
            <span class="reschedule-title">${safe(item.cambridge ? cambridgeFull(item.cambridge) : item.title)}</span>
            ${item.movedFrom ? `<small class="reschedule-origin">原 ${safe(shortDate(item.movedFrom))}</small>` : ""}
          </label>`;
        }).join("")
      : `<p class="reschedule-empty">${safe(shortDate(selectedDate))} 没有雅思课程。</p>`;
    const picked = pickedTraining.size;
    const days = new Set(Array.from(pickedTraining.values()).map((entry) => entry.date)).size;
    return `
    <div class="reschedule-block">
      <div class="reschedule-block-head">
        <strong>${safe(shortDate(selectedDate))} 的课程</strong>
        <span>勾选要延期的课程；换一天继续勾，选择会累积</span>
      </div>
      <div class="reschedule-rows">${rows}</div>
      <div class="reschedule-actions">
        <span class="reschedule-count">已选 ${picked} 项${days > 1 ? ` · ${days} 天` : ""}</span>
        <button type="button" data-action="cancel"${picked ? "" : " disabled"}>取消这些课</button>
        <button type="button" class="ghost-button" data-action="clear"${picked ? "" : " disabled"}>清空勾选</button>
      </div>
    </div>`;
  }

  function reschedulePendingMarkup(pendingList) {
    if (!pendingList.length) return "";
    const rows = pendingList.map((move) => {
      const checked = pickedPending.has(move.id);
      return `
      <label class="reschedule-row${checked ? " is-picked" : ""}">
        <input type="checkbox" data-pending-id="${safeAttr(move.id)}"${checked ? " checked" : ""} />
        <span class="reschedule-kind ${safeAttr(move.kind)}">${safe(move.label || "IELTS")}</span>
        <span class="reschedule-title">${safe(move.code ? cambridgeFull(move.code) : move.title)}</span>
        <small class="reschedule-origin">原 ${safe(shortDate(move.from))}</small>
      </label>`;
    }).join("");
    const picked = pickedPending.size;
    return `
    <div class="reschedule-block reschedule-pending-block">
      <div class="reschedule-block-head">
        <strong>待重排（${pendingList.length}）</strong>
        <span>在左侧日历点一天，再放入</span>
      </div>
      <div class="reschedule-rows">${rows}</div>
      <div class="reschedule-actions">
        <button type="button" data-action="place"${picked ? "" : " disabled"}>放到 ${safe(shortDate(selectedDate))}</button>
        <button type="button" class="ghost-button" data-action="restore"${picked ? "" : " disabled"}>放回原日期</button>
      </div>
    </div>`;
  }

  function bindRescheduleControls() {
    if (!el.rescheduleToggle || !el.rescheduleBody) return;
    el.rescheduleToggle.addEventListener("click", () => setRescheduleMode(!rescheduleMode));
    el.rescheduleBody.addEventListener("change", (event) => {
      const box = event.target;
      if (!box || box.tagName !== "INPUT") return;
      if (box.dataset.pickItem) {
        toggleTrainingPick(box.dataset.pickDate, box.dataset.pickItem);
        return;
      }
      if (box.dataset.pendingId) {
        if (box.checked) pickedPending.add(box.dataset.pendingId);
        else pickedPending.delete(box.dataset.pendingId);
        renderReschedulePanel();
      }
    });
    el.rescheduleBody.addEventListener("click", (event) => {
      const button = event.target.closest ? event.target.closest("button[data-action]") : null;
      if (!button) return;
      if (button.dataset.action === "cancel") cancelPickedTraining();
      if (button.dataset.action === "clear") {
        pickedTraining.clear();
        renderCalendar();
        renderSelectedDay();
      }
      if (button.dataset.action === "place") placePendingOnSelectedDay();
      if (button.dataset.action === "restore") restorePickedPending();
    });
  }

  function renderTestBankStatus() {
    const bank = data.testBank || {};
    const scheduled = Number(bank.scheduled || 0);
    const total = Number(bank.total || 0);
    const remaining = Array.isArray(bank.remainingCodes) ? bank.remainingCodes : [];
    const retakes = Array.isArray(bank.retakeCodes) ? bank.retakeCodes : [];
    const excluded = Array.isArray(bank.excludedCodes) ? bank.excludedCodes : [];
    // 排除的真题不在 total 里，说明一下免得看起来少了几份。
    const excludedNote = excluded.length ? `已做过不再排：${excluded.map(cambridgeShort).join("、")}。` : "";
    el.testBankProgress.textContent = `${scheduled} / ${total} 已排`;
    if (!remaining.length) {
      el.testBankRemaining.textContent = retakes.length
        ? `全部真题已排；考前重做 ${retakes.join("、")}。${excludedNote}`
        : `全部真题都已排入日历。${excludedNote}`;
      return;
    }
    el.testBankRemaining.textContent = `依目前周规则，考试前尚余 ${remaining.length} 份：${remaining.join("、")}。${excludedNote}`;
  }

  function renderSelectedDay() {
    const plan = mainByDate.get(selectedDate) || {};
    const template = dailyByDate.get(selectedDate) || {};
    const trainingItems = trainingItemsForPlan(plan, { date: selectedDate });
    const displayItems = trainingItemsForPlan(plan, { date: selectedDate, includeOptional: true });
    const rescheduledAway = moves.movedAway(state.ieltsMoves, selectedDate);
    // Once every paper has been moved off a day, the generated ieltsPlan text is
    // stale — say where the papers went instead of pretending they are still here.
    const awayNote = !trainingItems.length && rescheduledAway.length ? rescheduleAwayNote(rescheduledAway) : "";
    el.selectedDayType.innerHTML = `${formatDate(selectedDate)} ${tagForDay(normalizedDayType(plan))}`;
    const reviews = trainingItems.filter((item) => item.kind === "review").length;
    const countLabel = reviews
      ? [trainingItems.length > reviews ? `${trainingItems.length - reviews}份训练` : "", `${reviews}项复习`].filter(Boolean).join("＋")
      : `${trainingItems.length}份 IELTS 训练`;
    el.selectedDateTitle.textContent = `${plan.weekday || template.weekday || ""} ${trainingItems.length ? countLabel : awayNote || plan.ieltsPlan || template.mainTask || "自由计划"}`;
    el.summaryIelts.textContent = trainingItems.length ? countLabel : awayNote || plan.ieltsPlan || "无";
    if (displayItems.length) {
      el.summaryIeltsDetail.innerHTML = renderTrainingItemsMarkup(displayItems, { toggleDate: selectedDate });
      bindOptionalToggles(el.summaryIeltsDetail);
    } else if (awayNote) {
      el.summaryIeltsDetail.textContent = rescheduledAway
        .map((move) => `${cambridgeShort(move.code)} → ${move.to ? shortDate(move.to) : "待重排"}`)
        .join("；");
    } else {
      el.summaryIeltsDetail.textContent = [plan.ieltsModule, plan.cambridge].filter(Boolean).join(" / ");
    }
    el.summaryProjectType.textContent = "研究／会议论文";
    el.summaryProject.textContent = projectSummaryText(plan, selectedDate) || template.notes || "今天没有实验专案/学务主任务。";
    el.summaryStatus.textContent = getPlanOverride(selectedDate, "status") || plan.status || "未开始";
    el.summaryLimits.textContent = plan.limits || template.notes || "";
    renderDayPlanNodes();
    renderReschedulePanel();

    renderVocabulary();
    renderTaskPicker();
    renderReminders();
    renderHourGrid();
  }

  function renderDayPlanNodes() {
    if (!el.dayPlanNodes) return;
    const nodes = datedPlanNodes(selectedDate);
    if (!nodes.length) {
      el.dayPlanNodes.hidden = true;
      el.dayPlanNodes.innerHTML = "";
      return;
    }
    el.dayPlanNodes.hidden = false;
    el.dayPlanNodes.innerHTML = `<span class="day-plan-nodes-title">当日任务</span>${nodes.map((node) => planningTaskMarkup(node, { date: selectedDate })).join("")}`;
  }

  function renderTaskPicker() {
    const tasks = tasksForDate(selectedDate);
    el.taskPicker.innerHTML = "";
    tasks.forEach((task) => {
      const option = document.createElement("option");
      option.value = task.id;
      option.textContent = task.label;
      el.taskPicker.appendChild(option);
    });
  }

  function isOptionalOn(date) {
    return Boolean(state.optionalPools?.[date]);
  }

  function setOptionalOn(date, on) {
    if (!state.optionalPools) state.optionalPools = {};
    if (on) state.optionalPools[date] = true;
    else delete state.optionalPools[date];
    saveState();
  }

  // Optional (second-pool) items are only counted when that day is switched on.
  // Pass { includeOptional: true } to render the toggle for a disabled item.
  function trainingItemsForPlan(plan, options = {}) {
    const date = options.date || plan?.date || "";
    const all = allTrainingItemsForPlan(plan, date);
    if (options.includeOptional) return all;
    return all.filter((item) => !item.optional || isOptionalOn(date));
  }

  // A day shows the papers it was generated with, minus anything rescheduled
  // away, plus anything rescheduled onto it from another day.
  function allTrainingItemsForPlan(plan, date) {
    const day = date || plan?.date || "";
    const base = generatedTrainingItems(plan);
    if (!day) return base;
    const { kept, incoming } = moves.itemsForDate(state.ieltsMoves, day, base);
    return kept.concat(
      incoming.map((move, index) =>
        normalizeTrainingItem(
          {
            id: move.itemId,
            order: kept.length + index + 1,
            kind: move.kind,
            label: move.label,
            title: move.title,
            cambridge: move.code,
            full: move.full,
            module: move.module,
            duration: move.duration,
            movedFrom: move.from,
            moveId: move.id,
          },
          kept.length + index,
        ),
      ),
    );
  }

  function generatedTrainingItems(plan) {
    if (!plan || isNoIeltsDay(plan)) return [];
    if (Array.isArray(plan.trainingItems) && plan.trainingItems.length) {
      return plan.trainingItems.map((item, index) => normalizeTrainingItem(item, index));
    }
    const codes = String(plan.cambridge || "")
      .split(/\s*\+\s*/)
      .map((code) => code.trim())
      .filter(Boolean);
    if (!codes.length) return [];
    const planParts = String(plan.ieltsPlan || "")
      .split(/\s*\/\s*/)
      .map((part) => part.trim())
      .filter(Boolean);
    return codes.map((code, index) => {
      const kind = kindForCambridgeCode(code);
      const label = labelForTrainingKind(kind);
      const full = fullFromCambridgeCode(code);
      const title = planParts[index] || `${label} ${full}`;
      return normalizeTrainingItem({
        id: `${kind}-${code}`,
        order: index + 1,
        kind,
        label,
        title,
        cambridge: code,
        full,
        module: [title, plan.ieltsModule].filter(Boolean).join("："),
        duration: "",
        detail: "",
      }, index);
    });
  }

  function normalizeTrainingItem(item, index) {
    const code = item.cambridge || item.code || "";
    const kind = item.kind || kindForCambridgeCode(code);
    const label = item.label || labelForTrainingKind(kind);
    const full = item.full || fullFromCambridgeCode(code);
    const title = item.title || `${label} ${full}`.trim();
    return {
      id: item.id || `${kind}-${code || index + 1}`,
      order: item.order || index + 1,
      kind,
      label,
      title,
      cambridge: code,
      full,
      module: item.module || item.detail || title,
      duration: item.duration || "",
      detail: item.detail || "",
      status: item.status || "未开始",
      optional: Boolean(item.optional),
      preferredHour: Number.isInteger(item.preferredHour) ? item.preferredHour : null,
      blockHours: item.blockHours || 1,
      movedFrom: item.movedFrom || "",
      moveId: item.moveId || "",
    };
  }

  function kindForCambridgeCode(code) {
    const book = Number(String(code).match(/^C(\d+)T/)?.[1] || 0);
    if (book >= 16) return "full";
    if (book >= 12) return "mixed";
    return "supplement";
  }

  function labelForTrainingKind(kind) {
    if (kind === "exam") return "正式考试";
    if (kind === "full") return "完整模考";
    if (kind === "mixed") return "混合训练";
    if (kind === "supplement") return "专项补量";
    return "IELTS";
  }

  function fullFromCambridgeCode(code) {
    const match = String(code).match(/^C(\d+)T(\d+)$/);
    return match ? `Cambridge ${match[1]} Test ${match[2]}` : code;
  }

  function cambridgeShort(code) {
    const m = String(code || "").match(/^C(\d+)T(\d+)/);
    return m ? `剑桥${m[1]}-${m[2]}` : code || "";
  }

  function cambridgeFull(code) {
    const m = String(code || "").match(/^C(\d+)T(\d+)/);
    return m ? `剑桥雅思 ${m[1]} 第 ${m[2]} 套` : "";
  }

  function renderTrainingItemsMarkup(items, options = {}) {
    const compact = Boolean(options.compact);
    if (compact) {
      const date = options.date || "";
      return `<span class="calendar-training-strip">${items.map((item) => {
        const label = item.cambridge ? cambridgeShort(item.cambridge) : (item.full || item.title);
        const picked = date && pickedTraining.has(pickKey(date, item.id));
        const flags = `${item.movedFrom ? " moved-in" : ""}${picked ? " is-picked" : ""}`;
        return `
        <span class="calendar-training-block ${safeAttr(item.kind)}${flags}" data-training-date="${safeAttr(date)}" data-training-id="${safeAttr(item.id)}" title="${safeAttr(item.cambridge ? cambridgeFull(item.cambridge) : item.title)}">
          ${safe(label)}
        </span>`;
      }).join("")}</span>`;
    }
    const toggleDate = options.toggleDate || "";
    return `<span class="training-item-list">${items.map((item) => {
      const on = !item.optional || isOptionalOn(toggleDate);
      const toggle = item.optional && toggleDate
        ? `<label class="training-toggle"><input type="checkbox" class="optional-toggle" data-date="${safeAttr(toggleDate)}"${on ? " checked" : ""} /><span>选做</span></label>`
        : "";
      const title = item.cambridge ? cambridgeFull(item.cambridge) : item.title;
      return `
      <span class="training-item ${safeAttr(item.kind)}${item.optional && !on ? " optional-off" : ""}">
        <span class="training-kind">${toggle}${safe(item.label)}</span>
        <span class="training-title">${safe(title)}${item.cambridge ? `<small class="training-code">${safe(cambridgeShort(item.cambridge))}</small>` : ""}</span>
        ${!item.duration ? "" : `<span class="training-duration">${safe(item.duration)}</span>`}
      </span>`;
    }).join("")}</span>`;
  }

  function bindOptionalToggles(root) {
    root.querySelectorAll(".optional-toggle").forEach((box) => {
      box.addEventListener("change", () => {
        setOptionalOn(box.dataset.date, box.checked);
        renderAll();
        showSaved(box.checked ? "已开启选做" : "已关闭选做");
      });
    });
  }

  function renderReminders() {
    const missing = missingTasksForDate(selectedDate);
    if (!missing.length) {
      el.reminderPanel.hidden = true;
      el.reminderPanel.textContent = "";
      return;
    }
    el.reminderPanel.hidden = false;
    el.reminderPanel.innerHTML = `<strong>还没排进小时表：</strong>${missing.map((item) => `<div>${safe(item.label)}</div>`).join("")}`;
  }

  function renderHourGrid() {
    const daySlots = state.schedule[selectedDate] || {};
    el.hourGrid.innerHTML = "";
    HOURS.forEach((hour) => {
      const slot = normalizeSlot(daySlots[hour]);
      const row = document.createElement("article");
      row.className = "hour-row";
      row.dataset.hour = String(hour);
      row.classList.toggle("active", hour === activeHour);

      const time = document.createElement("div");
      time.className = "hour-time";
      time.textContent = `${pad(hour)}:00-${pad(hour + 1)}:00`;

      const textarea = document.createElement("textarea");
      textarea.value = slot.text;
      textarea.placeholder = "自由编辑";
      textarea.addEventListener("focus", () => {
        activeHour = hour;
        renderHourActiveState();
      });
      textarea.addEventListener("input", () => {
        markHourUnsaved(row);
      });

      const select = document.createElement("select");
      select.className = "task-ref";
      select.innerHTML = `<option value="">无对应事项</option>${tasksForDate(selectedDate)
        .map((task) => `<option value="${safeAttr(task.id)}">${safe(task.label)}</option>`)
        .join("")}`;
      select.value = slot.taskId || "";
      select.addEventListener("change", () => {
        const task = tasksForDate(selectedDate).find((item) => item.id === select.value);
        if (task && !textarea.value.trim()) textarea.value = task.text;
        markHourUnsaved(row);
      });

      const saveButton = document.createElement("button");
      saveButton.type = "button";
      saveButton.className = "inline-save-button";
      if (isHourSaved(selectedDate, hour)) {
        saveButton.classList.add("saved");
        saveButton.textContent = "已保存";
      } else {
        saveButton.textContent = "待保存";
      }
      saveButton.addEventListener("click", () => {
        setSlot(selectedDate, hour, {
          text: textarea.value,
          taskId: select.value,
        }, { saved: true });
        markHourSaved(row);
        renderCalendar();
        renderReminders();
        showSaved("已保存");
      });

      row.append(time, textarea, select, saveButton);
      el.hourGrid.appendChild(row);
    });
  }

  function markHourUnsaved(row) {
    row.classList.add("unsaved");
    const button = row.querySelector(".inline-save-button");
    if (button) {
      button.classList.remove("saved");
      button.textContent = "待保存";
    }
    const hour = Number(row.dataset.hour);
    if (Number.isFinite(hour) && state.savedSlots?.[selectedDate]?.[hour]) {
      delete state.savedSlots[selectedDate][hour];
      if (!Object.keys(state.savedSlots[selectedDate]).length) delete state.savedSlots[selectedDate];
      saveState();
      renderCalendar();
    }
  }

  function markHourSaved(row) {
    row.classList.remove("unsaved");
    const button = row.querySelector(".inline-save-button");
    if (button) {
      button.classList.add("saved");
      button.textContent = "已保存";
    }
  }

  function saveCurrentDaySlots() {
    document.querySelectorAll(".hour-row").forEach((row) => {
      const hour = Number(row.dataset.hour);
      const textarea = row.querySelector("textarea");
      const select = row.querySelector(".task-ref");
      if (!Number.isFinite(hour)) return;
      setSlot(selectedDate, hour, {
        text: textarea?.value || "",
        taskId: select?.value || "",
      }, { saved: true });
      markHourSaved(row);
    });
  }

  function clearAllCalendarSlots() {
    if (!Object.keys(state.schedule || {}).length && !Object.keys(state.savedSlots || {}).length) {
      showSaved("没有可清除的小时计划");
      return;
    }
    const confirmed = window.confirm("确定要清除所有日期的小时计划吗？主计划不会被删除。");
    if (!confirmed) return;
    state.schedule = {};
    state.savedSlots = {};
    saveState();
    renderSelectedDay();
    renderCalendar();
    renderReminders();
    showSaved("已清除全部小时计划");
  }

  function renderHourActiveState() {
    document.querySelectorAll(".hour-row").forEach((row, index) => {
      row.classList.toggle("active", HOURS[index] === activeHour);
    });
  }

  function renderModuleCatalog() {
    const expanded = new Set([...el.moduleCatalog.querySelectorAll("details[open]")].map((item) => item.dataset.libraryTrack));
    el.moduleCatalog.innerHTML = ["research", "external"].map((module) => {
      const tasks = state.planningTasks.filter((task) => task.module === module);
      return `<details class="shared-library" data-library-track="${module}"${expanded.has(module) ? " open" : ""}>
        <summary>${safe(planModuleLabel(module))}<small>${tasks.length} 项</small></summary>
        ${planningAddForm(module)}
        <div class="shared-library-list">${tasks.map((task) => planningTaskMarkup(task, { library: true })).join("")}</div>
      </details>`;
    }).join("");
  }

  function moduleCatalogSectionMarkup(title, modules) {
    return `
      <section class="module-catalog-section">
        <h2 class="module-section-title">${safe(title)}</h2>
        <div class="module-catalog-grid">
          ${modules.map((module) => moduleCardMarkup(module)).join("")}
        </div>
      </section>
    `;
  }

  function moduleCardMarkup(module) {
      const items = getModuleItems(module);
      const itemRows = items.length
        ? items
            .map(
              (item) => `
                <div class="module-item-row" data-id="${safeAttr(item.id)}">
                  <input class="catalog-name-input" data-id="${safeAttr(item.id)}" value="${safeAttr(item.name)}" aria-label="${safeAttr(module)}项目名称" />
                  <input class="catalog-days-input" data-id="${safeAttr(item.id)}" type="number" min="1" max="90" step="1" value="${safeAttr(item.days || "")}" placeholder="天数" aria-label="${safeAttr(module)}预计天数" />
                  <button class="catalog-delete-button" type="button" data-id="${safeAttr(item.id)}"${item.locked ? " disabled" : ""}>删</button>
                </div>
              `,
            )
            .join("")
        : `<div class="module-empty">还没有自定义项目</div>`;
      return `
        <article class="module-card">
          <h2>${safe(module)}</h2>
          <div class="module-add-row">
            <input class="module-new-name" data-module="${safeAttr(module)}" placeholder="${safeAttr(module)}项目名" />
            <input class="module-new-days" data-module="${safeAttr(module)}" type="number" min="1" max="90" step="1" placeholder="天数" />
            <button class="module-add-button" type="button" data-module="${safeAttr(module)}">新增</button>
          </div>
          <div class="module-item-list">${itemRows}</div>
        </article>
      `;
  }

  function renderPlanTable() {
    const query = el.planSearch.value.trim().toLowerCase();
    const rows = mainPlan.filter((item) => {
      if (!query) return true;
      return Object.values(item).join(" ").toLowerCase().includes(query);
    });

    el.planTableBody.innerHTML = "";
    rows.forEach((item) => {
      const trainingItems = trainingItemsForPlan(item, { includeOptional: true });
      const ieltsFieldsHidden = trainingItems.length || movedAwayFrom(item.date).length;
      const row = document.createElement("tr");
      row.className = isRestDay(item) ? "plan-row-rest" : "plan-row-normal";
      row.classList.toggle("row-highlight", highlightedPlanDate === item.date);
      row.innerHTML = `
        <td data-label="日期">
          <input class="plan-edit-input plan-date-input" data-field="date" data-date="${safeAttr(item.date)}" type="date" value="${safeAttr(item.date)}" />
          <button class="date-button" type="button">${safe(item.weekday || weekdayZh(item.date))}</button>
        </td>
        <td data-label="日类型">
          <select class="plan-edit-input" data-field="dayType" data-date="${safeAttr(item.date)}">
            ${["正常", "考试日", "休息"].map((type) => `<option value="${type}">${type}</option>`).join("")}
          </select>
        </td>
        <td class="project-cell" data-track="research" data-label="研究主线">
          ${sharedDayMarkup(item.date, "research")}
        </td>
        <td data-label="会议 / 论文" class="conf-cell" data-track="external">
          ${sharedDayMarkup(item.date, "external")}
        </td>
        <td data-label="PhD 申请" class="conf-cell" data-track="application">
          ${sharedDayMarkup(item.date, "application")}
        </td>
        <td data-label="IELTS / 模块" class="ielts-cell" data-track="ielts">
          ${trainingItems.length ? renderTrainingItemsMarkup(trainingItems, { toggleDate: item.date }) : ""}
          ${trainingItems.length || !movedAwayFrom(item.date).length ? "" : `<span class="plan-moved-away">${safe(rescheduleAwayNote(movedAwayFrom(item.date)))}</span>`}
          <textarea class="plan-edit-textarea ${ieltsFieldsHidden ? "visually-hidden-field" : ""}" data-field="ieltsPlan" data-date="${safeAttr(item.date)}" placeholder="IELTS">${safe(item.ieltsPlan || "")}</textarea>
          <textarea class="plan-edit-textarea ${ieltsFieldsHidden ? "visually-hidden-field" : ""}" data-field="ieltsModule" data-date="${safeAttr(item.date)}" placeholder="模块">${safe(item.ieltsModule || "")}</textarea>
          <input class="plan-edit-input ${ieltsFieldsHidden ? "visually-hidden-field" : ""}" data-field="cambridge" data-date="${safeAttr(item.date)}" value="${safeAttr(item.cambridge || "")}" placeholder="Cambridge进度" />
        </td>
        <td data-label="备注"><textarea class="actual-input" data-date="${safeAttr(item.date)}" placeholder="备注">${safe(getPlanOverride(item.date, "actual") || item.actual || "")}</textarea></td>
        <td class="row-actions" data-label="操作">
          <button class="row-save-button" type="button" data-date="${safeAttr(item.date)}">已保存</button>
          <button class="row-action-button" type="button" data-action="up" data-date="${safeAttr(item.date)}">上</button>
          <button class="row-action-button" type="button" data-action="down" data-date="${safeAttr(item.date)}">下</button>
          <button class="row-action-button" type="button" data-action="insert" data-date="${safeAttr(item.date)}">插入</button>
          <button class="row-action-button" type="button" data-action="copy" data-date="${safeAttr(item.date)}">复制</button>
          <button class="row-action-button danger" type="button" data-action="delete" data-date="${safeAttr(item.date)}">删</button>
        </td>
      `;
      row.querySelector(".date-button").addEventListener("click", () => {
        selectedDate = item.date;
        visibleMonth = item.date.slice(0, 7);
        setView("calendar");
        renderCalendar();
        renderSelectedDay();
      });

      bindOptionalToggles(row);

      row.querySelectorAll(".plan-edit-input, .plan-edit-textarea").forEach((input) => {
        if (input.dataset.field === "dayType") input.value = normalizedDayType(item);
        else if (input.dataset.field === "projectType") input.value = normalizedProjectType(item);
        else if (input.dataset.field) input.value = item[input.dataset.field] || "";
        input.addEventListener("change", () => {
          if (input.dataset.field === "dayType") applyDayTypeDraft(row, input.value);
          if (input.dataset.field === "projectType") updateProjectPlannerDraft(row);
          markPlanRowUnsaved(row);
        });
        input.addEventListener("input", () => {
          if (input.dataset.field === "projectType") updateProjectPlannerDraft(row);
          markPlanRowUnsaved(row);
        });
      });

      const actualInput = row.querySelector(".actual-input");
      actualInput.addEventListener("input", () => {
        markPlanRowUnsaved(row);
      });

      bindProjectItemSelect(row);

      row.querySelector(".row-save-button").addEventListener("click", () => {
        savePlanRowFromElement(row, item.date);
        markPlanRowSaved(row);
        renderAll();
        showSaved("已保存");
      });

      row.querySelectorAll(".row-action-button").forEach((button) => {
        button.addEventListener("click", () => {
          const targetDate = handleRowAction(item.date, button.dataset.action);
          highlightedPlanDate = targetDate || "";
          renderAll();
          clearPlanHighlight(targetDate);
          showSaved("已更新行");
        });
      });

      el.planTableBody.appendChild(row);
    });

    const warningCount = mainPlan.reduce((count, item) => count + (missingTasksForDate(item.date).length ? 1 : 0), 0);
    el.planWarningStrip.textContent = !mainPlan.length
      ? "旧 IELTS 日期与安排已清空。点击“延伸7天”建立第一批空白日期。"
      : warningCount
        ? `还有 ${warningCount} 天的总体计划事项未排入小时表。`
        : "所有总体计划事项都已经排入小时表。";
  }

  function applyDailyTemplate(date) {
    const template = dailyByDate.get(date);
    if (!template) return;
    const mapping = [
      [7, template.morningEarly],
      [9, template.morningCore],
      [10, template.morningCore],
      [11, template.morningCore],
      [14, template.afternoon],
      [15, template.afternoon],
      [16, template.afternoon],
      [18, template.evening],
      [19, template.night],
      [20, template.night],
      [21, template.night],
    ];
    mapping.forEach(([hour, text]) => {
      if (text) setSlot(date, hour, { text });
    });
  }

  function placeMainTasks(date) {
    const taskHours = { ielts: 9, project: 14, daily: 18, swim: 20 };
    const usedHours = new Set();
    tasksForDate(date).forEach((task, index) => {
      let hour = task.preferredHour ?? taskHours[task.kind] ?? Math.min(23, 9 + index);
      while (usedHours.has(hour) && hour < 23) hour += 1;
      for (let offset = 0; offset < (task.blockHours || 1) && hour + offset <= 23; offset += 1) {
        if (usedHours.has(hour + offset)) continue;
        usedHours.add(hour + offset);
        setSlot(date, hour + offset, { text: task.text, taskId: task.id });
      }
    });
  }

  function tasksForDate(date) {
    const plan = mainByDate.get(date);
    const template = dailyByDate.get(date);
    const tasks = [];
    const noIelts = isNoIeltsDay(plan);
    const trainingItems = trainingItemsForPlan(plan, { date });
    // Papers rescheduled onto this day count even if the day itself is a rest
    // day or falls outside the generated plan range.
    if (trainingItems.length || (plan && !noIelts)) {
      if (trainingItems.length) {
        trainingItems.forEach((item) => {
          tasks.push({
            id: `${date}:ielts:${item.id}`,
            kind: "ielts",
            preferredHour: item.preferredHour,
            blockHours: item.blockHours,
            label: `${item.label}｜${item.title}`,
            text: [item.title, item.module, item.cambridge, item.duration ? `用时：${item.duration}` : ""].filter(Boolean).join(" - "),
            keywords: [item.title, item.cambridge, item.label, "IELTS"].filter(Boolean),
          });
        });
      } else {
        const hasSpecificPlan = plan.ieltsPlan && !/休息日|休息/.test(plan.ieltsPlan);
        tasks.push({
          id: `${date}:ielts`,
          kind: "ielts",
          label: hasSpecificPlan ? `IELTS｜${plan.ieltsPlan}` : "IELTS｜每日提醒",
          text: hasSpecificPlan
            ? [plan.ieltsPlan, plan.ieltsModule, plan.cambridge].filter(Boolean).join(" - ")
            : "IELTS每日提醒 - 10到20分钟单词、听力或口语轻量维护",
          keywords: hasSpecificPlan ? [plan.ieltsPlan, plan.cambridge, "IELTS"].filter(Boolean) : ["IELTS", "雅思"],
        });
      }
    }
    datedPlanNodes(date).forEach((node) => {
      const text = [taskLaneLabel(node), node.text].filter(Boolean).join(" · ");
      tasks.push({
        id: `${date}:planning:${node.id}`,
        kind: node.module === "research" ? "project" : "daily",
        label: text, text, keywords: [node.text],
      });
    });
    if (!trainingItems.length && template?.mainTask && !isRestText(template.mainTask) && !tasks.some((task) => task.text.includes(template.mainTask))) {
      tasks.push({
        id: `${date}:daily`,
        kind: "daily",
        label: `每日主任务｜${template.mainTask}`,
        text: [template.mainTask, template.notes].filter(Boolean).join(" - "),
        keywords: [template.mainTask].filter(Boolean),
      });
    }
    tasks.push({
      id: `${date}:swim`,
      kind: "swim",
      label: "游泳｜每日必须提醒",
      text: template?.swim ? `游泳 - ${template.swim}` : "游泳 - 晚泳 20:30-21:30；必要时早泳",
      keywords: ["游泳", "早泳", "晚泳"],
    });
    if (!tasks.length) {
      tasks.push({
        id: `${date}:free`,
        kind: "free",
        label: "自由安排",
        text: template?.notes || "自由安排",
        keywords: [],
      });
    }
    return tasks;
  }

  function missingTasksForDate(date) {
    const tasks = tasksForDate(date).filter((task) => !task.id.endsWith(":free"));
    const ids = scheduledTaskIds(date);
    const text = dayScheduleText(date);
    return tasks.filter((task) => {
      if (ids.has(task.id)) return false;
      return !task.keywords.some((keyword) => keyword && text.includes(keyword));
    });
  }

  function scheduledTaskIds(date) {
    const ids = new Set();
    Object.values(state.schedule[date] || {}).forEach((slot) => {
      const normalized = normalizeSlot(slot);
      if (normalized.taskId) ids.add(normalized.taskId);
    });
    return ids;
  }

  function isDayFullySaved(date) {
    const slots = state.savedSlots?.[date] || {};
    return HOURS.every((hour) => Object.prototype.hasOwnProperty.call(slots, hour));
  }

  function isHourSaved(date, hour) {
    return Object.prototype.hasOwnProperty.call(state.savedSlots?.[date] || {}, hour);
  }

  function dayScheduleText(date) {
    return Object.values(state.schedule[date] || {})
      .map((slot) => normalizeSlot(slot).text)
      .join("\n");
  }

  function setSlot(date, hour, patch, options = {}) {
    if (!state.schedule[date]) state.schedule[date] = {};
    const previous = normalizeSlot(state.schedule[date][hour]);
    state.schedule[date][hour] = {
      text: patch.text ?? previous.text,
      taskId: patch.taskId ?? previous.taskId,
    };
    if (!state.savedSlots) state.savedSlots = {};
    if (options.saved) {
      if (!state.savedSlots[date]) state.savedSlots[date] = {};
      state.savedSlots[date][hour] = true;
    } else if (state.savedSlots[date]) {
      delete state.savedSlots[date][hour];
      if (!Object.keys(state.savedSlots[date]).length) delete state.savedSlots[date];
    }
    saveState();
  }

  function normalizeSlot(slot) {
    if (!slot) return { text: "", taskId: "" };
    if (typeof slot === "string") return { text: slot, taskId: "" };
    return { text: slot.text || "", taskId: slot.taskId || "" };
  }

  function getPlanOverride(date, field) {
    return state.planOverrides[date]?.[field] || "";
  }

  function setPlanOverride(date, field, value) {
    if (!state.planOverrides[date]) state.planOverrides[date] = {};
    state.planOverrides[date][field] = value;
    saveState();
  }

  function markPlanRowUnsaved(row) {
    row.classList.add("unsaved");
    const button = row.querySelector(".row-save-button");
    if (button) {
      button.classList.add("unsaved");
      button.textContent = "保存";
    }
  }

  function markPlanRowSaved(row) {
    row.classList.remove("unsaved");
    const button = row.querySelector(".row-save-button");
    if (button) {
      button.classList.remove("unsaved");
      button.textContent = "已保存";
    }
  }

  function applyDayTypeDraft(row, dayType) {
    const projectType = row.querySelector('[data-field="projectType"]');
    const ieltsPlan = row.querySelector('[data-field="ieltsPlan"]');
    const ieltsModule = row.querySelector('[data-field="ieltsModule"]');
    const cambridge = row.querySelector('[data-field="cambridge"]');
    if (dayType === "休息") {
      if (projectType) {
        projectType.innerHTML = `<option value="休息">休息</option>`;
        projectType.value = "休息";
      }
      if (ieltsPlan) ieltsPlan.value = "休息";
      if (ieltsModule) ieltsModule.value = "休息";
      if (cambridge) cambridge.value = "";
      row.classList.remove("plan-row-normal");
      row.classList.add("plan-row-rest");
      updateProjectPlannerDraft(row);
      return;
    }
    if (projectType && projectType.value === "休息") {
      projectType.innerHTML = `<option value="">未安排</option><option value="实验专案">实验专案</option><option value="学务">学务</option>`;
      projectType.value = "";
    }
    if (ieltsPlan && isRestText(ieltsPlan.value)) ieltsPlan.value = "IELTS每日提醒";
    if (ieltsModule && isRestText(ieltsModule.value)) ieltsModule.value = "自由安排";
    row.classList.remove("plan-row-rest");
    row.classList.add("plan-row-normal");
    updateProjectPlannerDraft(row);
  }

  function updateProjectPlannerDraft(row) {
    const slot = row.querySelector(".project-planner-slot");
    const date = row.querySelector('[data-field="date"]')?.value || row.querySelector(".row-save-button")?.dataset.date || selectedDate;
    const projectType = row.querySelector('[data-field="projectType"]')?.value || "";
    if (!slot) return;
    if (projectType === "休息") {
      slot.innerHTML = "";
      return;
    }
    if (!projectType) {
      slot.innerHTML = "";
      return;
    }
    if (projectType === "学务") {
      const existing = mainByDate.get(date) || {};
      const draft = {
        ...existing,
        date,
        dayType: "正常",
        projectType: "学务",
        projectModule: ACADEMIC_MODULES.includes(existing.projectModule) ? existing.projectModule : ACADEMIC_MODULES[0],
      };
      slot.innerHTML = projectPlannerMarkup(draft);
      bindProjectItemSelect(row);
      return;
    }
    const existing = mainByDate.get(date) || {};
    const draft = {
      ...existing,
      date,
      dayType: "正常",
      projectType: "实验专案",
      projectModule: EXPERIMENT_MODULES.includes(existing.projectModule) ? existing.projectModule : EXPERIMENT_MODULES[0],
    };
    slot.innerHTML = projectPlannerMarkup(draft);
    bindProjectItemSelect(row);
  }

  function bindProjectItemSelect(row) {
    const projectItemSelect = row.querySelector(".project-item-select");
    if (!projectItemSelect) return;
    projectItemSelect.addEventListener("change", () => {
      const option = projectItemSelect.selectedOptions[0];
      const label = row.querySelector(".project-progress-label");
      if (label) label.textContent = option?.dataset.progress || option?.textContent || "";
      markPlanRowUnsaved(row);
    });
  }

  function savePlanRowFromElement(row, originalDate) {
    const dateInput = row.querySelector('[data-field="date"]');
    const nextDate = dateInput?.value || originalDate;
    const draft = {
      date: nextDate,
      dayType: row.querySelector('[data-field="dayType"]')?.value || "正常",
      projectType: mainByDate.get(originalDate)?.projectType || "",
      ieltsPlan: row.querySelector('[data-field="ieltsPlan"]')?.value || "",
      ieltsModule: row.querySelector('[data-field="ieltsModule"]')?.value || "",
      cambridge: row.querySelector('[data-field="cambridge"]')?.value || "",
      actual: row.querySelector(".actual-input")?.value || "",
      projectItemId: row.querySelector(".project-item-select")?.value || "",
    };
    updatePlanRow(originalDate, "date", draft.date);
    updatePlanRow(draft.date, "dayType", draft.dayType);
    updatePlanRow(draft.date, "projectType", draft.projectType);
    updatePlanRow(draft.date, "ieltsPlan", draft.ieltsPlan);
    updatePlanRow(draft.date, "ieltsModule", draft.ieltsModule);
    updatePlanRow(draft.date, "cambridge", draft.cambridge);
    setPlanOverride(draft.date, "actual", draft.actual);
    if (draft.projectItemId) setProjectItemSelected(draft.date, draft.projectItemId);
    highlightedPlanDate = draft.date;
    clearPlanHighlight(draft.date);
  }

  function updatePlanRow(date, field, value, options = {}) {
    if (!field) return;
    const index = mainPlan.findIndex((item) => item.date === date);
    if (index < 0) return;
    const row = mainPlan[index];
    const previousDate = row.date;
    row[field] = value;
    if (field === "date") {
      PlanningTasks.moveDate(state.planningTasks, previousDate, value);
      row.weekday = weekdayZh(value);
      moveDateKey(state.modulePlans, previousDate, value);
      moveDateKey(state.planOverrides, previousDate, value);
      moveDateKey(state.schedule, previousDate, value);
      moveDateKey(state.savedSlots, previousDate, value);
      Object.values(state.schedule[value] || {}).forEach((slot) => {
        if (slot?.taskId?.startsWith(previousDate + ":")) slot.taskId = value + slot.taskId.slice(previousDate.length);
      });
      if (selectedDate === previousDate) selectedDate = value;
    }
    if (field === "dayType") {
      applyDayTypeToRow(row, value);
    }
    if (field === "projectType" && value === "休息") {
      applyDayTypeToRow(row, "休息");
    }
    persistPlanRows();
    rebuildPlanIndexes();
    saveState();
  }

  function applyDayTypeToRow(row, dayType) {
    if (dayType === "休息") {
      row.dayType = "休息";
      row.ieltsPriority = "休息";
      row.ieltsPlan = "休息";
      row.ieltsModule = "休息";
      row.cambridge = "";
      row.projectType = "休息";
      row.projectModule = "";
      row.projectPlan = "";
      row.limits = "休息日";
      return;
    }
    row.dayType = "正常";
    if (isRestText(row.projectType)) row.projectType = "实验专案";
    if (isRestText(row.ieltsPlan)) row.ieltsPlan = "IELTS每日提醒";
    if (isRestText(row.ieltsModule)) row.ieltsModule = "自由安排";
    if (isRestText(row.ieltsPriority)) row.ieltsPriority = "自订";
    if (row.projectType === "实验专案" && !EXPERIMENT_MODULES.includes(row.projectModule)) row.projectModule = EXPERIMENT_MODULES[0];
    if (row.projectType === "学务" && !ACADEMIC_MODULES.includes(row.projectModule)) row.projectModule = ACADEMIC_MODULES[0];
    row.limits = row.limits === "休息日" ? "" : row.limits;
  }

  function handleRowAction(date, action) {
    const index = mainPlan.findIndex((item) => item.date === date);
    if (index < 0) return "";
    let highlightDate = date;
    if (action === "up" && index > 0) {
      [mainPlan[index - 1], mainPlan[index]] = [mainPlan[index], mainPlan[index - 1]];
    }
    if (action === "down" && index < mainPlan.length - 1) {
      [mainPlan[index], mainPlan[index + 1]] = [mainPlan[index + 1], mainPlan[index]];
    }
    if (action === "insert") {
      const inserted = createBlankPlanRow(addDays(mainPlan[index].date, 1));
      mainPlan.splice(index + 1, 0, inserted);
      highlightDate = inserted.date;
    }
    if (action === "copy") {
      const copied = clonePlanRow(mainPlan[index]);
      mainPlan.splice(index + 1, 0, copied);
      PlanningTasks.moveDate(state.planningTasks, date, copied.date, true);
      highlightDate = copied.date;
    }
    if (action === "delete" && mainPlan.length > 1) {
      const [removed] = mainPlan.splice(index, 1);
      state.planningTasks.forEach((task) => { task.dates = task.dates.filter((value) => value !== removed.date); });
      delete state.modulePlans[removed.date];
      delete state.planOverrides[removed.date];
      delete state.schedule[removed.date];
      delete state.savedSlots?.[removed.date];
      if (selectedDate === removed.date) selectedDate = mainPlan[Math.max(0, index - 1)].date;
      highlightDate = mainPlan[Math.min(index, mainPlan.length - 1)]?.date || "";
    }
    persistPlanRows();
    rebuildPlanIndexes();
    saveState();
    return highlightDate;
  }

  function clearPlanHighlight(date) {
    if (!date) return;
    window.setTimeout(() => {
      if (highlightedPlanDate !== date) return;
      highlightedPlanDate = "";
      renderPlanTable();
    }, 2200);
  }

  function createBlankPlanRow(date) {
    return {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date,
      weekday: weekdayZh(date),
      dayType: "延伸",
      ieltsPriority: "",
      ieltsPlan: "IELTS每日提醒",
      ieltsModule: "自由安排",
      cambridge: "",
      projectType: "实验专案",
      projectPlan: "",
      projectModule: "制程",
      limits: "",
      status: "未开始",
      actual: "",
    };
  }

  function clonePlanRow(row) {
    const nextDate = addDays(row.date, 1);
    return {
      ...JSON.parse(JSON.stringify(row)),
      id: `copy-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: nextDate,
      weekday: weekdayZh(nextDate),
      actual: "",
      status: "未开始",
    };
  }

  function persistPlanRows() {
    state.planRows = mainPlan;
  }

  function moveDateKey(object, from, to) {
    if (!object || from === to || !(from in object)) return;
    object[to] = object[from];
    delete object[from];
  }

  function projectPlannerMarkup(item) {
    const type = normalizedProjectType(item);
    if (type !== "实验专案" && type !== "学务") return "";
    const modules = modulesForProjectType(type);
    const selectedItem = getSelectedProjectItem(item);
    const progress = projectItemProgressForDate(item.date, selectedItem.id);
    const progressLabel = `${selectedItem.name}${progress ? ` ${progress}` : ""}`;
    const options = projectItemOptionsMarkup(item.projectModule, selectedItem.id, item.date, modules);
    return `
      <div class="module-planner">
        <select class="project-item-select" aria-label="选择${safeAttr(type)}" data-date="${safeAttr(item.date)}">${options}</select>
        <label>
          <span class="project-progress-label">${safe(progressLabel)}</span>
        </label>
      </div>
    `;
  }

  function getSelectedModule(item) {
    const selectedItem = getSelectedProjectItem(item);
    if (selectedItem?.module) return selectedItem.module;
    if (ALL_PLAN_MODULES.includes(item.projectModule)) return item.projectModule;
    return inferModule(item.projectPlan);
  }

  function inferModule(text) {
    const value = text || "";
    if (/光罩|黄光|显影|对准|Runcard|runcard|Pad|recess/.test(value)) return "光罩";
    if (/量测|Id|Vg|Vd|CV|TLM|曲线|指标/.test(value)) return "量测";
    if (/TCAD|AI-TCAD|baseline|run list|收敛/.test(value)) return "TCAD";
    return "制程";
  }

  function setModuleSelected(date, module) {
    if (!state.modulePlans[date]) state.modulePlans[date] = { selected: module };
    state.modulePlans[date].selected = module;
    saveState();
  }

  function setProjectItemSelected(date, itemId) {
    const item = getProjectItemById(itemId);
    if (!item) return;
    const row = mainByDate.get(date);
    if (row) row.projectModule = item.module;
    if (!state.modulePlans[date]) state.modulePlans[date] = {};
    state.modulePlans[date].itemId = itemId;
    state.modulePlans[date].selected = item.module;
    persistPlanRows();
    saveState();
  }

  function projectSummaryText(plan, date) {
    return datedPlanNodes(date).filter((task) => ["research", "external"].includes(task.module))
      .map((task) => [taskLaneLabel(task), task.text].filter(Boolean).join(" · ")).join("；");
  }

  function projectItemProgressForDate(date, itemId) {
    const item = getProjectItemById(itemId);
    if (!item) return "";
    const total = Number(item.days);
    if (!total) return "";
    const expectedType = ACADEMIC_MODULES.includes(item.module) ? "学务" : "实验专案";
    const projectDates = mainPlan
      .filter((row) => normalizedProjectType(row) === expectedType && getSelectedProjectItem(row).id === itemId)
      .map((row) => row.date)
      .sort();
    const index = projectDates.indexOf(date);
    if (index < 0) return "";
    return `${index + 1}/${total}天`;
  }

  function getProjectItemOptions(preferredModule, modules = EXPERIMENT_MODULES) {
    const preferred = modules.includes(preferredModule) ? preferredModule : "";
    const orderedModules = preferred
      ? [preferred, ...modules.filter((module) => module !== preferred)]
      : modules;
    return orderedModules.flatMap((module) => getModuleItemsWithDefault(module));
  }

  function projectItemOptionsMarkup(preferredModule, selectedId, date, modules = EXPERIMENT_MODULES) {
    const preferred = modules.includes(preferredModule) ? preferredModule : "";
    const orderedModules = preferred
      ? [preferred, ...modules.filter((module) => module !== preferred)]
      : modules;
    return orderedModules
      .map((module) => {
        const options = getModuleItemsWithDefault(module)
          .map((option) => {
            const selected = option.id === selectedId ? " selected" : "";
            const progress = projectItemProgressForDate(date, option.id);
            const suffix = progress || (option.days ? `预计${option.days}天` : "");
            const display = `${option.name}${suffix ? ` · ${suffix}` : ""}`;
            const progressLabel = `${option.name}${progress ? ` ${progress}` : ""}`;
            return `<option value="${safeAttr(option.id)}" data-progress="${safeAttr(progressLabel)}"${selected}>${safe(display)}</option>`;
          })
          .join("");
        return `<optgroup label="${safeAttr(module)}">${options}</optgroup>`;
      })
      .join("");
  }

  function getSelectedProjectItem(row) {
    const modules = modulesForProjectType(normalizedProjectType(row));
    const stored = state.modulePlans[row.date]?.itemId;
    const storedItem = getProjectItemById(stored);
    if (storedItem && modules.includes(storedItem.module)) return storedItem;
    const module = modules.includes(row.projectModule) ? row.projectModule : modules[0];
    return getModuleItemsWithDefault(module)[0];
  }

  function modulesForProjectType(type) {
    if (type === "学务") return ACADEMIC_MODULES;
    if (type === "实验专案") return EXPERIMENT_MODULES;
    return EXPERIMENT_MODULES;
  }

  function getModuleItems(module) {
    return state.moduleCatalog?.[module] || [];
  }

  function getModuleItemsWithDefault(module) {
    const items = getModuleItems(module);
    if (items.length) return items;
    return [{ id: `default:${module}`, module, name: module, days: "" }];
  }

  function getProjectItemById(itemId) {
    if (!itemId) return null;
    if (itemId.startsWith("default:")) {
      const module = itemId.slice("default:".length);
      if (ALL_PLAN_MODULES.includes(module)) return { id: itemId, module, name: module, days: "" };
    }
    return ALL_PLAN_MODULES.flatMap((module) => getModuleItems(module)).find((item) => item.id === itemId) || null;
  }

  function addModuleItem(module, name, days) {
    if (!ALL_PLAN_MODULES.includes(module)) return;
    if (!state.moduleCatalog) state.moduleCatalog = {};
    if (!state.moduleCatalog[module]) state.moduleCatalog[module] = [];
    const cleanName = name || `${module}${state.moduleCatalog[module].length + 1}`;
    state.moduleCatalog[module].push({
      id: `${module}:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`,
      module,
      name: cleanName,
      days: days || "",
    });
    saveState();
  }

  function updateModuleItem(itemId, patch) {
    const item = getProjectItemById(itemId);
    if (!item || itemId.startsWith("default:")) return;
    Object.assign(item, patch);
    saveState();
  }

  function deleteModuleItem(itemId) {
    const item = getProjectItemById(itemId);
    if (!item || itemId.startsWith("default:") || item.locked) return;
    state.moduleCatalog[item.module] = getModuleItems(item.module).filter((candidate) => candidate.id !== itemId);
    Object.values(state.modulePlans || {}).forEach((plan) => {
      if (plan.itemId === itemId) delete plan.itemId;
    });
    saveState();
  }

  function extendPlan(days) {
    const additions = [];
    let cursor = mainPlan.at(-1)?.date || addDays(isoToday(), -1);
    for (let index = 0; index < days; index += 1) {
      cursor = addDays(cursor, 1);
      additions.push({
        id: `extra-${cursor}`,
        date: cursor,
        weekday: weekdayZh(cursor),
        dayType: "延伸",
        ieltsPriority: "自订",
        ieltsPlan: "IELTS每日提醒",
        ieltsModule: "自由安排",
        cambridge: "",
        projectType: "实验专案",
        projectPlan: "",
        projectModule: "制程",
        limits: "延伸日程，可自行调整",
        status: "未开始",
        actual: "",
      });
    }
    state.extraPlanRows = [...(state.extraPlanRows || []), ...additions];
    mainPlan = [...mainPlan, ...additions];
    persistPlanRows();
    rebuildPlanIndexes();
    saveState();
  }

  function rebuildPlanIndexes() {
    mainByDate = new Map(mainPlan.map((item) => [item.date, item]));
    el.dateRangeLabel.textContent = planRangeLabel();
    el.planRangeTitle.textContent = planRangeLabel();
  }

  function renderVocabulary() {
    const cards = vocabularyCardsForDate(selectedDate);
    const allCards = allVocabularyCards();
    const starredCards = allCards.filter((card) => card.starred).reverse();
    const isStarredView = vocabularyViewMode === "starred";
    el.vocabularyDate.textContent = isStarredView ? "全部日期 · 口语常用词汇" : `${formatDate(selectedDate)} · ${weekdayZh(selectedDate)}`;
    const visibleTotal = isStarredView ? starredCards.length : allCards.length;
    el.vocabularyCount.textContent = `${visibleTotal} ${visibleTotal === 1 ? "CARD" : "CARDS"}`;
    el.vocabularyDayCount.textContent = String(cards.length);
    el.vocabularyButton.textContent = cards.length ? `单词卡 · ${cards.length}` : "单词卡";
    el.starredVocabularyButton.textContent = starredCards.length ? `口语常用词汇 · ${starredCards.length}` : "口语常用词汇";
    el.vocabularyForm.hidden = isStarredView;
    el.vocabularyDaySection.hidden = isStarredView;
    el.starredVocabulary.hidden = !isStarredView;
    el.vocabularyGrid.innerHTML = cards.map((card) => vocabularyCardMarkup(card, selectedDate)).join("");
    el.vocabularyEmpty.hidden = cards.length > 0;
    el.starredVocabularyCount.textContent = `${starredCards.length} ${starredCards.length === 1 ? "CARD" : "CARDS"}`;
    el.starredVocabularyGrid.innerHTML = starredCards.map((card) => `
      <div class="starred-vocabulary-item">
        <span class="starred-vocabulary-date">${formatDate(card.date)} · ${weekdayZh(card.date)}</span>
        ${vocabularyCardMarkup(card, card.date)}
      </div>
    `).join("");
    el.starredVocabularyEmpty.hidden = starredCards.length > 0;
    renderWeeklyVocabulary();
    hydrateMissingVocabularyTranslations();
  }

  function toggleVocabularyPanel(mode) {
    const isSameOpenView = !el.vocabularyPanel.hidden && vocabularyViewMode === mode;
    vocabularyViewMode = mode;
    el.vocabularyPanel.hidden = isSameOpenView;
    const isOpen = !el.vocabularyPanel.hidden;
    el.vocabularyButton.setAttribute("aria-expanded", String(isOpen && mode === "day"));
    el.vocabularyButton.setAttribute("aria-pressed", String(isOpen && mode === "day"));
    el.starredVocabularyButton.setAttribute("aria-expanded", String(isOpen && mode === "starred"));
    el.starredVocabularyButton.setAttribute("aria-pressed", String(isOpen && mode === "starred"));
    if (isOpen) renderVocabulary();
  }

  function addVocabularyCard(date, rawText, rawTranslation) {
    const text = `${rawText || ""}`.trim().replace(/\s+/g, " ");
    const translation = `${rawTranslation || ""}`.trim().replace(/\s+/g, " ");
    if (!text) {
      showSaved("请输入英文单词或短语");
      el.vocabularyInput.focus();
      return;
    }
    if (/[^\x20-\x7E]/.test(text)) {
      showSaved("卡片仅接受英文内容");
      el.vocabularyInput.focus();
      return;
    }
    if (!translation) {
      showSaved("请输入中文翻译");
      el.vocabularyTranslationInput.focus();
      return;
    }
    if (!/[\u3400-\u9fff]/.test(translation)) {
      showSaved("中文翻译中需要包含中文");
      el.vocabularyTranslationInput.focus();
      return;
    }
    const cards = vocabularyCardsForDate(date);
    if (cards.some((card) => card.text.toLowerCase() === text.toLowerCase())) {
      showSaved("这张卡片今天已经存在");
      return;
    }
    if (!state.vocabularyCards) state.vocabularyCards = {};
    if (!state.vocabularyCards[date]) state.vocabularyCards[date] = [];
    state.vocabularyCards[date].push({
      id: `vocab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text,
      translation,
      starred: false,
      flipped: false,
      createdAt: new Date().toISOString(),
    });
    el.vocabularyInput.value = "";
    el.vocabularyTranslationInput.value = "";
    saveState();
    renderVocabulary();
    showSaved("中英文卡片已保存");
  }

  function deleteVocabularyCard(date, cardId) {
    const cards = vocabularyCardsForDate(date).filter((card) => card.id !== cardId);
    if (cards.length) state.vocabularyCards[date] = cards;
    else delete state.vocabularyCards[date];
    saveState();
    renderVocabulary();
    showSaved("卡片已删除");
  }

  function findVocabularyCard(date, cardId) {
    return vocabularyCardsForDate(date).find((card) => card.id === cardId) || null;
  }

  function toggleVocabularyStar(date, cardId) {
    const card = findVocabularyCard(date, cardId);
    if (!card) return;
    card.starred = !Boolean(card.starred);
    saveState();
    renderVocabulary();
    showSaved(card.starred ? "已加星标" : "已取消星标");
  }

  function toggleVocabularyFace(date, cardId) {
    const card = findVocabularyCard(date, cardId);
    if (!card) return;
    card.flipped = !Boolean(card.flipped);
    saveState();
    syncVocabularyFace(cardId, date, card.flipped);
    showSaved(card.flipped ? "已显示中文，下次打开会保持" : "已显示英文，下次打开会保持");
  }

  function syncVocabularyFace(cardId, date, isFlipped) {
    document.querySelectorAll("[data-flip-vocabulary]").forEach((button) => {
      if (button.dataset.flipVocabulary !== cardId || button.dataset.vocabularyDate !== date) return;
      const card = button.closest(".word-card");
      card?.classList.toggle("is-flipped", isFlipped);
      button.setAttribute("aria-pressed", String(isFlipped));
      button.setAttribute("aria-label", isFlipped ? "显示英文" : "显示中文翻译");
      card?.querySelector(".word-card-front")?.setAttribute("aria-hidden", String(isFlipped));
      card?.querySelector(".word-card-back")?.setAttribute("aria-hidden", String(!isFlipped));
    });
  }

  function vocabularyCardsForDate(date) {
    const cards = state.vocabularyCards?.[date];
    return Array.isArray(cards) ? cards : [];
  }

  function allVocabularyCards() {
    return Object.entries(state.vocabularyCards || {})
      .flatMap(([date, cards]) => (Array.isArray(cards) ? cards.map((card) => ({ ...card, date })) : []))
      .sort((a, b) => a.date.localeCompare(b.date) || `${a.createdAt || ""}`.localeCompare(`${b.createdAt || ""}`));
  }

  function vocabularyCardMarkup(card, date) {
    const translation = `${card.translation || ""}`.trim();
    const flipped = Boolean(card.flipped);
    const starred = Boolean(card.starred);
    return `
      <article class="word-card${flipped ? " is-flipped" : ""}${starred ? " is-starred" : ""}">
        <button class="word-card-flip" type="button" data-flip-vocabulary="${safeAttr(card.id)}" data-vocabulary-date="${safeAttr(date)}" aria-pressed="${flipped}" aria-label="${flipped ? "显示英文" : "显示中文翻译"}">
          <span class="word-card-inner">
            <span class="word-card-face word-card-front" lang="en" aria-hidden="${flipped}">${safe(card.text)}</span>
            <span class="word-card-face word-card-back" lang="zh-Hans" aria-hidden="${!flipped}">${safe(translation || "中文翻译补充中…")}</span>
          </span>
        </button>
        <button class="word-card-star" type="button" data-star-vocabulary="${safeAttr(card.id)}" data-vocabulary-date="${safeAttr(date)}" aria-pressed="${starred}" aria-label="${starred ? "取消星标" : "加星标"} ${safeAttr(card.text)}" title="${starred ? "取消星标" : "加星标"}">${starred ? "★" : "☆"}</button>
        <button class="word-card-delete" type="button" data-delete-vocabulary="${safeAttr(card.id)}" data-vocabulary-date="${safeAttr(date)}" aria-label="删除 ${safeAttr(card.text)}">×</button>
      </article>
    `;
  }

  const vocabularyTranslationAttempts = new Set();
  let vocabularyTranslationPromise = null;

  function hydrateMissingVocabularyTranslations() {
    if (vocabularyTranslationPromise) return;
    const missing = allVocabularyCards().filter((card) => {
      return card.text && !`${card.translation || ""}`.trim() && !vocabularyTranslationAttempts.has(card.id);
    });
    if (!missing.length) return;
    missing.forEach((card) => vocabularyTranslationAttempts.add(card.id));
    vocabularyTranslationPromise = translateVocabularyCards(missing).finally(() => {
      vocabularyTranslationPromise = null;
      hydrateMissingVocabularyTranslations();
    });
  }

  async function translateVocabularyCards(cards) {
    showSaved(`正在补全 ${cards.length} 张旧词卡的中文翻译…`);
    let translatedCount = 0;
    for (let index = 0; index < cards.length; index += 3) {
      const batch = cards.slice(index, index + 3);
      const translations = await Promise.all(batch.map((card) => translateVocabularyText(card.text)));
      batch.forEach((card, batchIndex) => {
        const translation = translations[batchIndex];
        if (!translation) return;
        const storedCard = state.vocabularyCards?.[card.date]?.find((candidate) => candidate.id === card.id);
        if (!storedCard || `${storedCard.translation || ""}`.trim()) return;
        storedCard.translation = translation;
        translatedCount += 1;
      });
    }
    if (!translatedCount) {
      showSaved("旧词卡翻译暂时无法自动补全，下次打开应用时会重试");
      return;
    }
    saveState();
    renderVocabulary();
    showSaved(`已补全 ${translatedCount} 张旧词卡的中文翻译`);
  }

  async function translateVocabularyText(text) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12000);
    try {
      const url = new URL("https://api.mymemory.translated.net/get");
      url.searchParams.set("q", text);
      url.searchParams.set("langpair", "en|zh-CN");
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) return "";
      const result = await response.json();
      const translation = `${result.responseData?.translatedText || ""}`.trim();
      return /[\u3400-\u9fff]/.test(translation) ? translation : "";
    } catch {
      return "";
    } finally {
      window.clearTimeout(timer);
    }
  }

  function renderWeeklyVocabulary() {
    if (vocabularyViewMode !== "day") {
      el.weeklyVocabulary.hidden = true;
      el.weeklyVocabularyCount.textContent = "0 CARDS";
      el.weeklyVocabularyGroups.innerHTML = "";
      return;
    }
    const isSunday = new Date(`${selectedDate}T00:00:00Z`).getUTCDay() === 0;
    el.weeklyVocabulary.hidden = !isSunday;
    if (!isSunday) {
      el.weeklyVocabularyCount.textContent = "0 CARDS";
      el.weeklyVocabularyGroups.innerHTML = "";
      return;
    }
    const cardsToReview = allVocabularyCards().filter((card) => card.date <= selectedDate);
    el.weeklyVocabularyCount.textContent = `${cardsToReview.length} ${cardsToReview.length === 1 ? "CARD" : "CARDS"}`;
    if (!cardsToReview.length) {
      el.weeklyVocabularyGroups.innerHTML = '<p class="week-empty">NO CARDS BEFORE THIS SUNDAY</p>';
      return;
    }
    const cardsByWeek = new Map();
    cardsToReview.forEach((card) => {
      const start = weekStartMonday(card.date);
      if (!cardsByWeek.has(start)) cardsByWeek.set(start, []);
      cardsByWeek.get(start).push(card);
    });
    el.weeklyVocabularyGroups.innerHTML = [...cardsByWeek.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([start, cards]) => {
      const end = addDays(start, 6);
      return `
        <section class="weekly-vocabulary-group">
          <header><div><span>WEEK OF ${englishDateLabel(start)}</span><small>${englishDateRange(start, end)}</small></div><strong>${cards.length} ${cards.length === 1 ? "CARD" : "CARDS"}</strong></header>
          <div class="weekly-card-grid">${cards.map((card) => vocabularyCardMarkup(card, card.date)).join("")}</div>
        </section>
      `;
    }).join("");
  }

  function weekStartMonday(date) {
    const day = new Date(`${date}T00:00:00Z`).getUTCDay();
    return addDays(date, day === 0 ? -6 : 1 - day);
  }

  function englishDateRange(start, end) {
    const formatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    return `${formatter.format(new Date(`${start}T00:00:00Z`))} — ${formatter.format(new Date(`${end}T00:00:00Z`))}`.toUpperCase();
  }

  function englishDateLabel(date) {
    const formatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
    return formatter.format(new Date(`${date}T00:00:00Z`)).toUpperCase();
  }

  function exportVocabularyCards() {
    const cards = allVocabularyCards();
    if (!cards.length) {
      showSaved("目前没有单词卡可以导出");
      return;
    }
    if (!window.VocabularyXlsx?.exportVocabulary) {
      showSaved("Excel 导出组件尚未载入");
      return;
    }
    window.VocabularyXlsx.exportVocabulary(cards, `vocabulary-cards-${isoToday()}.xlsx`);
    showSaved("Excel 已导出");
  }

  function scheduleCalendarDateRefresh() {
    window.setInterval(() => {
      const nextToday = isoToday();
      if (nextToday === calendarToday) return;
      calendarToday = nextToday;
      selectedDate = nextToday;
      visibleMonth = nextToday.slice(0, 7);
      renderCalendar();
      renderSelectedDay();
    }, 60000);
  }

  function planRangeLabel() {
    if (!mainPlan.length) return "IELTS 日期尚未安排";
    return `${formatDate(mainPlan[0]?.date)} - ${formatDate(mainPlan.at(-1)?.date)}`;
  }

  function loadState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STATE_KEY) || "{}");
      const normalized = normalizeState(parsed);
      localStorage.setItem(STATE_KEY, JSON.stringify(normalized));
      return normalized;
    } catch {
      const normalized = normalizeState({});
      localStorage.setItem(STATE_KEY, JSON.stringify(normalized));
      return normalized;
    }
  }

  function saveState() {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
    scheduleCloudSave();
  }

  function normalizeState(parsed) {
    const normalized = {
      schedule: parsed.schedule || {},
      planOverrides: parsed.planOverrides || {},
      modulePlans: parsed.modulePlans || {},
      moduleTotals: parsed.moduleTotals || {},
      moduleCatalog: parsed.moduleCatalog || {},
      savedSlots: parsed.savedSlots || {},
      extraPlanRows: parsed.extraPlanRows || [],
      planRows: parsed.planRows || [],
      planVersion: parsed.planVersion || "",
      optionalPools: parsed.optionalPools || {},
      vocabularyCards: normalizeVocabularyCards(parsed.vocabularyCards),
      planNodes: Array.isArray(parsed.planNodes) ? parsed.planNodes : [],
      ieltsMoves: moves.normalize(parsed.ieltsMoves),
      planningTasks: Array.isArray(parsed.planningTasks) ? parsed.planningTasks : [],
      planningTasksVersion: parsed.planningTasksVersion || 0,
      seededMilestones: Array.isArray(parsed.seededMilestones) ? parsed.seededMilestones : [],
      outreachPlanVersion: Number(parsed.outreachPlanVersion) || 0,
      seededAdvisors: Array.isArray(parsed.seededAdvisors) ? parsed.seededAdvisors : [],
      advisorDataVersions: parsed.advisorDataVersions && typeof parsed.advisorDataVersions === "object" ? parsed.advisorDataVersions : {},
      phdTargetPortfolioVersion: Number(parsed.phdTargetPortfolioVersion) || 0,
      roadmap: {
        tasks: parsed.roadmap?.tasks || {},
        gates: parsed.roadmap?.gates || {},
        monthly: parsed.roadmap?.monthly || {},
      },
      phdTracker: normalizePhdTracker(parsed.phdTracker),
    };
    ensureAcademicCatalog(normalized);
    const migrated = PlanningTasks.migrate(migratePlanState(normalized), ROADMAP_MONTHS);
    migrateOutreachGroups(migrated);
    const seeded = typeof PlanningTasks.seedMilestones === "function"
      ? PlanningTasks.seedMilestones(migrated, APPLICATION_MILESTONES)
      : migrated;
    return seedPhdAdvisors(migratePhdTargetPortfolio(seeded));
  }

  function migrateOutreachGroups(candidate) {
    if (candidate.outreachPlanVersion >= 2) return;
    const list = candidate.planningTasks;
    const seeded = new Set(candidate.seededMilestones);
    const obsolete = new Set(["fr:cea-prepare-v1", "hk:email-prep-v2"]);
    const targets = new Map(APPLICATION_MILESTONES.map((m) => [m.id, m]));
    const scheduled = new Set(["eu:dc6-deadline-v1", "eu:glasgow-application-v1",
      ...FRANCE_APPLICATIONS.map((f) => `follow:${f.id}:v1`)]);
    const advisors = candidate.phdTracker.regions.flatMap((r) => r.schools.flatMap((s) => s.advisors));
    for (const r of ACTIVE_OUTREACH) {
      const id = sendId(r);
      const task = list.find((t) => t.id === id);
      const advisor = advisors.find((a) => a.id === r.advisors[0]);
      if (id !== rosterId(r)) {
        const duplicate = list.find((t) => t.id === rosterId(r));
        if (duplicate?.done && task) task.done = true;
        obsolete.add(rosterId(r));
      }
      if (task?.done || (!task && seeded.has(id)) || ["已联系", "待回复", "已送出", "面试", "Offer"].includes(advisor?.status)) {
        for (const n of [1, 2]) {
          const prepId = `outreach-prep:${r.advisors[0]}:${n}`;
          seeded.add(prepId);
          if (!list.find((t) => t.id === prepId)?.done) obsolete.add(prepId);
        }
        if (task && !task.done) task.done = true;
        if (!task) seeded.add(id);
      } else {
        scheduled.add(id);
        for (const n of [1, 2]) scheduled.add(`outreach-prep:${r.advisors[0]}:${n}`);
      }
      if (r.previousDate && advisor?.note) {
        const seed = PHD_ADVISOR_SEEDS.find((s) => s.id === advisor.id);
        const short = (day) => day.slice(5).replace("-", "/").replace(/^0/, "");
        if (seed?.note && (advisor.note === seed.note.replace(short(r.date), short(r.previousDate)) ||
            advisor.note.replace(/^\d{1,2}\/\d{2}/, "") === seed.note.replace(/^\d{1,2}\/\d{2}/, ""))) advisor.note = seed.note;
      }
    }
    candidate.planningTasks = list.filter((t) => !obsolete.has(t.id));
    for (const task of candidate.planningTasks) {
      const target = targets.get(task.id);
      if (scheduled.has(task.id) && !task.done && target) {
        task.dates = [target.date];
        task.text = target.text;
      }
      if (task.id.startsWith("monthly:") && task.module === "application" && !task.done &&
          /12\/12 两封信定稿|原定Kuball／HK／Padua日期不变|1\/07 Perpiñà|12\/13–14 准备两封信|12\/10 Kuball、Taube；12\/18|1\/05 Rorsman、Hueting|2\/08 黄敬源|3\/01 吴肇欣/.test(task.text)) {
        const month = ROADMAP_MONTHS.find((m) => task.id === `monthly:${m[0]}:application:${task.lane}`);
        if (month?.[5]?.[task.lane]) task.text = month[5][task.lane];
      }
    }
    const byId = new Map(candidate.planningTasks.map((t) => [t.id, t]));
    for (const [date, slots] of Object.entries(candidate.schedule || {})) {
      const prefix = date + ":planning:";
      for (const [hour, slot] of Object.entries(slots)) {
        if (!slot?.taskId?.startsWith(prefix)) continue;
        const id = slot.taskId.slice(prefix.length);
        if (!obsolete.has(id) && !(scheduled.has(id) && !byId.get(id)?.dates.includes(date))) continue;
        delete slots[hour];
        if (candidate.savedSlots?.[date]) delete candidate.savedSlots[date][hour];
      }
    }
    candidate.seededMilestones = [...seeded];
    candidate.outreachPlanVersion = 2;
  }

  function normalizeVocabularyCards(candidate) {
    return Object.fromEntries(Object.entries(candidate || {}).flatMap(([date, cards]) => {
      if (!Array.isArray(cards)) return [];
      return [[date, cards.map((card) => ({
        ...card,
        starred: Boolean(card.starred),
        flipped: Boolean(card.flipped),
      }))]];
    }));
  }

  function ensureAcademicCatalog(candidate) {
    if (!candidate.moduleCatalog) candidate.moduleCatalog = {};
    ACADEMIC_MODULES.forEach((module) => {
      if (!candidate.moduleCatalog[module]?.length) {
        candidate.moduleCatalog[module] = [{
          id: `default-academic:${module}`,
          module,
          name: module,
          days: "",
          locked: true,
        }];
      }
    });
  }

  function migratePlanState(candidate, plan = data) {
    const planVersion = plan.planVersion || "";
    if (!planVersion || candidate.planVersion === planVersion) return candidate;
    if (planVersion === "2026-12-19-weekend-v54" &&
        ["2026-11-29-c11t1-done-v49", "2026-12-06-catchup-v50", "2026-12-07-listening-v51",
          "2026-12-07-rest-v52", "2026-12-08-resume-v53"].includes(candidate.planVersion)) {
      migratePlanState(candidate, { ...plan, planVersion: "2026-12-08-resume-v53", mainPlan: plan.buildPriorPlan() });
      return migrateWeekendPlan(candidate, plan);
    }
    if (candidate.planVersion === "2026-12-07-rest-v52" && planVersion === "2026-12-08-resume-v53") {
      const oldItems = new Map(candidate.planRows.filter((r) => r.date >= "2026-12-07")
        .flatMap((r) => (r.trainingItems || []).map((item) => [item.kind === "full" ? item.cambridge : item.id, item])));
      const freshIds = new Set(plan.mainPlan.flatMap((r) => r.trainingItems.map((item) => item.id)));
      const retired = new Set([...oldItems.values()].filter((item) => !freshIds.has(item.id)).map((item) => item.id));
      for (const fresh of plan.mainPlan.filter((r) => r.date >= "2026-12-07")) {
        const row = candidate.planRows.find((r) => r.date === fresh.date);
        const trainingItems = fresh.trainingItems.map((item) => ({
          ...oldItems.get(item.kind === "full" ? item.cambridge : item.id), ...item,
          status: oldItems.get(item.kind === "full" ? item.cambridge : item.id)?.status || item.status,
        }));
        if (!row) candidate.planRows.push({ ...structuredClone(fresh), trainingItems });
        else {
          for (const key of ["cambridge", "ieltsPlan", "ieltsModule", "ieltsPriority", "limits"]) row[key] = fresh[key];
          row.trainingItems = trainingItems;
          if (row.projectPlan?.includes("IELTS")) row.projectPlan = fresh.projectPlan;
        }
      }
      candidate.ieltsMoves = candidate.ieltsMoves.filter((m) => !retired.has(m.itemId));
      for (const [date, slots] of Object.entries(candidate.schedule || {})) {
        const prefix = `${date}:ielts:`;
        for (const [hour, slot] of Object.entries(slots)) {
          if (!slot?.taskId?.startsWith(prefix) || !retired.has(slot.taskId.slice(prefix.length))) continue;
          delete slots[hour];
          if (candidate.savedSlots?.[date]) delete candidate.savedSlots[date][hour];
        }
      }
      candidate.planVersion = planVersion;
      return candidate;
    }
    const from49 = candidate.planVersion === "2026-11-29-c11t1-done-v49";
    const from51 = candidate.planVersion === "2026-12-07-listening-v51";
    if ((from49 || from51 || candidate.planVersion === "2026-12-06-catchup-v50") && ["2026-12-07-rest-v52", "2026-12-08-resume-v53"].includes(planVersion)) {
      const revised = plan.mainPlan.filter(({ date }) => (planVersion === "2026-12-08-resume-v53" && date >= "2026-12-07") || (from51
        ? ["2026-12-31", "2027-01-03", "2027-01-05", "2027-01-06"].includes(date)
        : date === "2026-12-06" || date === "2026-12-09"
          || (from49 && date >= "2026-12-07" && date <= "2026-12-08") || date >= "2026-12-13"));
      const retired = new Set();
      const updated = new Map();
      for (const fresh of revised) {
        const row = candidate.planRows.find((old) => old.date === fresh.date);
        if (!row) {
          candidate.planRows.push(structuredClone(fresh));
          continue;
        }
        for (const old of row.trainingItems || []) {
          if (!fresh.trainingItems.some((item) => item.id === old.id)) retired.add(old.id);
        }
        const items = fresh.trainingItems.map((item) => {
          const existing = row.trainingItems?.find((old) => old.id === item.id);
          if (fresh.date === "2026-12-06" && existing && existing.module !== item.module) {
            updated.set(item.id, item);
            return { ...existing, ...item, status: existing.status || item.status };
          }
          return existing || { ...item };
        });
        Object.assign(row, { trainingItems: items, cambridge: fresh.cambridge, ieltsPlan: fresh.ieltsPlan,
          ieltsModule: fresh.ieltsModule, ieltsPriority: fresh.ieltsPriority, limits: fresh.limits });
        if (/IELTS/.test(row.projectPlan || "")) row.projectPlan = fresh.projectPlan;
      }
      candidate.ieltsMoves = candidate.ieltsMoves.filter((move) => !retired.has(move.itemId));
      for (const move of candidate.ieltsMoves) {
        if (move.to === "2026-12-31") move.to = "";
        const item = updated.get(move.itemId);
        if (item) Object.assign(move, { label: item.label, module: item.module, duration: item.duration });
      }
      for (const [date, slots] of Object.entries(candidate.schedule || {})) {
        for (const [hour, slot] of Object.entries(slots)) {
          const prefix = `${date}:ielts:`;
          const changed = slot?.taskId?.startsWith(prefix) && updated.get(slot.taskId.slice(prefix.length));
          if (changed) slot.text = [changed.title, changed.module, changed.cambridge, `用时：${changed.duration}`].join(" - ");
          if (slot?.taskId?.startsWith(prefix) && (date === "2026-12-31" || retired.has(slot.taskId.slice(prefix.length)))) {
            delete slots[hour];
            if (candidate.savedSlots?.[date]) delete candidate.savedSlots[date][hour];
          }
        }
      }
      candidate.planVersion = planVersion;
      return candidate;
    }
    const resetFromDate = plan.resetFromDate || "2026-06-02";
    const recordStartDate = plan.recordStartDate || resetFromDate;
    const shouldDiscardDatedState = (date) => date < recordStartDate || date >= resetFromDate;
    candidate.planRows = JSON.parse(JSON.stringify(plan.mainPlan || []));
    candidate.extraPlanRows = [];
    candidate.modulePlans = candidate.modulePlans || {};
    Object.keys(candidate.modulePlans).forEach((date) => {
      if (shouldDiscardDatedState(date)) delete candidate.modulePlans[date];
    });
    candidate.moduleCatalog ||= {};
    for (const item of plan.projectCatalog || []) {
      candidate.moduleCatalog[item.module] ||= [];
      if (!candidate.moduleCatalog[item.module].some((existing) => existing.id === item.id)) {
        candidate.moduleCatalog[item.module].push({ ...item });
      }
    }
    for (const row of candidate.planRows) {
      if (row.projectItemId) candidate.modulePlans[row.date] = { itemId: row.projectItemId, selected: row.projectModule };
    }
    candidate.savedSlots = candidate.savedSlots || {};
    candidate.optionalPools = candidate.optionalPools || {};
    candidate.roadmap = candidate.roadmap || defaultRoadmapState();
    ensureAcademicCatalog(candidate);
    Object.keys(candidate.schedule || {}).forEach((date) => {
      if (shouldDiscardDatedState(date)) delete candidate.schedule[date];
    });
    Object.keys(candidate.planOverrides || {}).forEach((date) => {
      if (shouldDiscardDatedState(date)) delete candidate.planOverrides[date];
    });
    Object.keys(candidate.savedSlots || {}).forEach((date) => {
      if (shouldDiscardDatedState(date)) delete candidate.savedSlots[date];
    });
    Object.keys(candidate.optionalPools || {}).forEach((date) => {
      if (shouldDiscardDatedState(date)) delete candidate.optionalPools[date];
    });
    // planRows are replaced wholesale, so every reschedule points at a day that
    // no longer exists. Keeping any would leave phantom papers in the pool.
    candidate.ieltsMoves = [];
    candidate.planVersion = planVersion;
    return candidate;
  }

  function migrateWeekendPlan(candidate, plan) {
    const affected = candidate.planRows.filter((row) => row.date >= plan.carryoverFrom);
    const isQueued = (item) => item.kind === "full" && /^full-\d{4}-\d{2}-\d{2}-C\d+T\d+$/.test(item.id);
    const completed = new Set();
    const pending = new Map();
    const replaced = new Set();
    for (const row of affected) {
      for (const item of row.trainingItems || []) {
        if (!isQueued(item)) continue;
        if (item.status === "已完成" || row.status === "已完成") completed.add(item.cambridge);
        else {
          pending.set(item.cambridge, item);
          replaced.add(item.id);
        }
      }
    }

    const { mainPlan } = plan.buildWeekendPlan(completed);
    const freshRows = new Map(mainPlan.filter((row) => row.date >= plan.carryoverFrom).map((row) => [row.date, row]));
    const rows = new Map(candidate.planRows.map((row) => [row.date, row]));
    const newSlots = new Set();
    for (const date of new Set([...freshRows.keys(), ...affected.map((row) => row.date)])) {
      const fresh = freshRows.get(date);
      const row = rows.get(date);
      if (!fresh && !row.trainingItems?.some((item) => replaced.has(item.id))) continue;

      const kept = (row?.trainingItems || []).filter((item) => !replaced.has(item.id));
      const existingItems = new Map(kept.map((item) => [item.id, item]));
      const trainingItems = (fresh?.trainingItems || []).map((item) => {
        if (existingItems.has(item.id)) return existingItems.get(item.id);
        if (!isQueued(item)) return { ...item };
        const old = pending.get(item.cambridge);
        newSlots.add(`${date}:ielts:${item.id}`);
        return { ...old, ...item, status: old?.status || item.status };
      });
      for (const item of kept) {
        if (!trainingItems.some((next) => next.id === item.id)) trainingItems.push(item);
      }

      if (!row) {
        candidate.planRows.push({ ...structuredClone(fresh), trainingItems });
        continue;
      }
      row.trainingItems = trainingItems;
      if (trainingItems.length === (fresh?.trainingItems.length || 0) && fresh) {
        for (const key of ["cambridge", "ieltsPlan", "ieltsModule", "ieltsPriority", "limits"]) row[key] = fresh[key];
      } else if (trainingItems.length) {
        row.cambridge = trainingItems.map((item) => item.cambridge).filter(Boolean).join(" + ");
        row.ieltsPlan = trainingItems.map((item) => item.title).join("；");
        row.ieltsModule = trainingItems.map((item) => item.module).filter(Boolean).join("；");
        row.ieltsPriority = "固定";
        row.limits = trainingItems.map((item) => item.duration).filter(Boolean).join("＋");
      } else {
        Object.assign(row, { cambridge: "", ieltsPlan: "当日不排 IELTS", ieltsModule: "休息／其他事务", ieltsPriority: "暂停", limits: "当日不排 IELTS" });
      }
      if (fresh && row.projectPlan?.includes("IELTS") && trainingItems.length === fresh.trainingItems.length) row.projectPlan = fresh.projectPlan;
    }

    candidate.ieltsMoves = candidate.ieltsMoves.filter((move) => !replaced.has(move.itemId));
    for (const [date, slots] of Object.entries(candidate.schedule || {})) {
      const prefix = `${date}:ielts:`;
      for (const [hour, slot] of Object.entries(slots)) {
        const id = slot?.taskId;
        if (!id?.startsWith(prefix) || !replaced.has(id.slice(prefix.length)) || newSlots.has(id)) continue;
        delete slots[hour];
        if (candidate.savedSlots?.[date]) delete candidate.savedSlots[date][hour];
      }
    }
    candidate.planRows.sort((a, b) => a.date.localeCompare(b.date));
    candidate.planVersion = plan.planVersion;
    return candidate;
  }

  function defaultPhdTracker() {
    return {
      regions: PHD_REGION_PRESETS.map((preset) => ({
        id: preset.id,
        code: preset.code,
        name: preset.name,
        hint: preset.hint,
        schools: preset.schools.map((name, index) => ({
          id: `${preset.id}-school-${index + 1}`,
          name,
          advisors: [],
        })),
      })),
    };
  }

  function normalizePhdTracker(candidate) {
    const fallback = defaultPhdTracker();
    if (!Array.isArray(candidate?.regions)) return fallback;
    return {
      regions: PHD_REGION_PRESETS.map((preset) => {
        const incoming = candidate.regions.find((region) => region.id === preset.id);
        const defaultRegion = fallback.regions.find((region) => region.id === preset.id);
        const schools = Array.isArray(incoming?.schools) ? incoming.schools.map((school, schoolIndex) => ({
          id: `${school.id || `${preset.id}-school-${schoolIndex + 1}`}`,
          name: `${school.name || "未命名学校"}`,
          advisors: Array.isArray(school.advisors) ? school.advisors.map((advisor, advisorIndex) => ({
            id: `${advisor.id || `${preset.id}-advisor-${schoolIndex + 1}-${advisorIndex + 1}`}`,
            name: `${advisor.name || ""}`,
            email: `${advisor.email || ""}`,
            cvDone: Boolean(advisor.cvDone),
            status: PHD_APPLICATION_STATUSES.includes(advisor.status) ? advisor.status : "研究中",
            tier: `${advisor.tier || ""}`,
            match: `${advisor.match || ""}`,
            focus: `${advisor.focus || ""}`,
            note: `${advisor.note || ""}`,
            url: `${advisor.url || ""}`,
            studyOrder: Number(advisor.studyOrder) || 0,
            papersNote: `${advisor.papersNote || ""}`,
            papers: Array.isArray(advisor.papers) ? advisor.papers.map((paper) => ({
              y: Number(paper.y) || 0,
              v: `${paper.v || ""}`,
              t: `${paper.t || ""}`,
              doi: `${paper.doi || ""}`,
              url: `${paper.url || ""}`,
              source: `${paper.source || ""}`,
              key: Boolean(paper.key),
            })) : [],
          })) : [],
        })) : defaultRegion.schools;
        return { id: preset.id, code: preset.code, name: preset.name, hint: preset.hint, schools };
      }),
    };
  }

  function migratePhdTargetPortfolio(candidate) {
    if (candidate.phdTargetPortfolioVersion >= PHD_TARGET_PORTFOLIO_VERSION) return candidate;
    // Lille was previously a radar seed, removed when the portfolio was narrowed.
    const lille = FRANCE_APPLICATIONS.find((f) => f.id === "eu-adv-fr-farid-medjdoub");
    const eu = candidate.phdTracker?.regions?.find((r) => r.id === "eu");
    const oldSchool = eu?.schools.find((school) => school.advisors?.some((a) => a.id === lille.id));
    if (!oldSchool) {
      candidate.seededAdvisors = (candidate.seededAdvisors || []).filter((id) => id !== lille.id);
    } else if (oldSchool.name !== lille.school) {
      const advisor = oldSchool.advisors.find((a) => a.id === lille.id);
      let school = eu.schools.find((s) => s.name === lille.school);
      if (!school) {
        school = { id: "eu-school-lille-wind", name: lille.school, advisors: [] };
        eu.schools.push(school);
      }
      oldSchool.advisors = oldSchool.advisors.filter((a) => a.id !== lille.id);
      school.advisors.push({ ...advisor, focus: lille.focus, note: lille.note, url: lille.url });
    }
    if (candidate.phdTargetPortfolioVersion === 4) {
      candidate.phdTargetPortfolioVersion = PHD_TARGET_PORTFOLIO_VERSION;
      return candidate;
    }
    const seededDefaultIds = new Set(PHD_ADVISOR_SEEDS.map((seed) => seed.id));
    const targetIds = {
      hk: FOREIGN_TARGET_ADVISOR_IDS,
      eu: FOREIGN_TARGET_ADVISOR_IDS,
      tw: TAIWAN_TARGET_ADVISOR_IDS,
    };
    const targetSchools = {
      hk: new Set(["HKUST", "PolyU"]),
      eu: new Set([
        "EPFL", "University of Padua", "University of Bristol", "Ghent University", "University of Glasgow",
        "University of Twente", "Lukasiewicz-IMiF", "University of Southern Denmark",
        "Chalmers University of Technology", "University of Valencia", "IMB-CNM-CSIC／UAB",
        ...FRANCE_APPLICATIONS.map((f) => f.school),
      ]),
      tw: new Set(["NTHU", "NYCU", "NTU"]),
    };
    for (const regionId of ["hk", "eu", "tw"]) {
      const region = candidate.phdTracker?.regions?.find((item) => item.id === regionId);
      if (!region) continue;
      region.schools = (region.schools || []).flatMap((school) => {
        const advisors = (school.advisors || []).filter((advisor) =>
          targetIds[regionId].has(advisor.id) || !seededDefaultIds.has(advisor.id));
        if (!targetSchools[regionId].has(school.name) && !advisors.length) return [];
        return [{ ...school, advisors }];
      });
    }
    candidate.phdTargetPortfolioVersion = PHD_TARGET_PORTFOLIO_VERSION;
    return candidate;
  }

  // 导师种子同样只种一次（记在 state.seededAdvisors），删掉或改过的不会被种回来。
  function seedPhdAdvisors(candidate) {
    const tracker = candidate.phdTracker;
    if (!Array.isArray(tracker?.regions)) return candidate;
    const seeded = new Set(candidate.seededAdvisors || []);
    for (const seed of PHD_ADVISOR_SEEDS) {
      const regionId = seed.region || "hk";
      const isTarget = regionId === "tw"
        ? TAIWAN_TARGET_ADVISOR_IDS.has(seed.id)
        : FOREIGN_TARGET_ADVISOR_IDS.has(seed.id);
      if (!isTarget) continue;
      if (seeded.has(seed.id)) continue;
      const region = tracker.regions.find((item) => item.id === regionId);
      if (!region || !Array.isArray(region.schools)) continue;
      seeded.add(seed.id);
      let school = region.schools.find((item) => item.name === seed.school);
      if (!school) {
        school = { id: `${regionId}-school-${region.schools.length + 1}`, name: seed.school, advisors: [] };
        region.schools.push(school);
      }
      school.advisors = Array.isArray(school.advisors) ? school.advisors : [];
      const existing = school.advisors.find((advisor) => advisor.id === seed.id);
      if (existing) {
        if (!existing.papers?.length) existing.papers = PHD_ADVISOR_PAPERS[seed.id] || [];
        if (!existing.papersNote) existing.papersNote = PHD_ADVISOR_NO_PAPERS[seed.id] || "";
        continue;
      }
      school.advisors.push({
        id: seed.id, name: seed.name, email: seed.email || "", cvDone: Boolean(seed.cvDone),
        status: PHD_APPLICATION_STATUSES.includes(seed.status) ? seed.status : "研究中",
        tier: seed.tier, match: seed.match, focus: seed.focus, note: seed.note,
        url: seed.url, studyOrder: seed.studyOrder || 0,
        papers: PHD_ADVISOR_PAPERS[seed.id] || [],
        papersNote: PHD_ADVISOR_NO_PAPERS[seed.id] || "",
      });
    }
    candidate.seededAdvisors = [...seeded].sort();
    candidate.advisorDataVersions = candidate.advisorDataVersions || {};
    for (const [advisorId, version] of Object.entries(PHD_ADVISOR_CONTENT_REVISIONS)) {
      if (candidate.advisorDataVersions[advisorId] === version) continue;
      const seed = PHD_ADVISOR_SEEDS.find((item) => item.id === advisorId);
      const existing = tracker.regions
        .flatMap((region) => region.schools || [])
        .flatMap((school) => school.advisors || [])
        .find((advisor) => advisor.id === advisorId);
      if (!seed || !existing) continue;
      Object.assign(existing, {
        name: seed.name,
        email: seed.email || existing.email || "",
        tier: seed.tier,
        match: seed.match,
        focus: seed.focus,
        note: seed.note,
        url: seed.url,
        studyOrder: seed.studyOrder || 0,
        papers: (PHD_ADVISOR_PAPERS[advisorId] || []).map((paper) => ({ ...paper })),
        papersNote: PHD_ADVISOR_NO_PAPERS[advisorId] || "",
        ...(PHD_APPLICATION_STATUSES.includes(seed.status) ? { status: seed.status } : {}),
      });
      candidate.advisorDataVersions[advisorId] = version;
    }
    return candidate;
  }

  function defaultRoadmapState() {
    return { tasks: {}, gates: {}, monthly: {} };
  }

  function resolveApiBase() {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("api");
    if (fromUrl) {
      const cleaned = fromUrl.replace(/\/$/, "");
      localStorage.setItem(API_BASE_KEY, cleaned);
      return cleaned;
    }
    return (window.IELTS_API_BASE || localStorage.getItem(API_BASE_KEY) || "").replace(/\/$/, "");
  }

  async function loginRemote(password) {
    const response = await fetch(`${API_BASE}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!response.ok) throw new Error("cloud-login-failed");
    const result = await response.json();
    authToken = result.token || "";
    if (!authToken) throw new Error("cloud-token-missing");
    localStorage.setItem(TOKEN_KEY, authToken);
    const remoteState = await fetchRemoteState();
    if (hasUsefulState(remoteState)) {
      applyRemoteState(remoteState);
    } else {
      await pushRemoteState();
    }
  }

  async function refreshCloudState() {
    try {
      const remoteState = await fetchRemoteState();
      if (hasUsefulState(remoteState)) {
        applyRemoteState(remoteState);
        showSaved("Cloud sync updated");
      }
    } catch (error) {
      console.warn("Cloud refresh failed.", error);
    }
  }

  async function fetchRemoteState() {
    if (!authToken) return null;
    const response = await fetch(`${API_BASE}/api/state`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!response.ok) throw new Error("cloud-state-fetch-failed");
    const result = await response.json();
    return result.state || {};
  }

  function applyRemoteState(remoteState) {
    const incomingVersion = remoteState?.planVersion || "";
    const incomingTasksVersion = remoteState?.planningTasksVersion || 0;
    const incomingPortfolioVersion = Number(remoteState?.phdTargetPortfolioVersion) || 0;
    applyingRemoteState = true;
    state = normalizeState(remoteState || {});
    mainPlan = state.planRows?.length ? state.planRows : [...(data.mainPlan || []), ...(state.extraPlanRows || [])];
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
    rebuildPlanIndexes();
    if (!mainByDate.has(selectedDate)) {
      selectedDate = isoToday();
      visibleMonth = selectedDate.slice(0, 7);
    }
    renderAll();
    applyingRemoteState = false;
    if (authToken && (state.planVersion !== incomingVersion || state.planningTasksVersion !== incomingTasksVersion || state.phdTargetPortfolioVersion !== incomingPortfolioVersion || state.outreachPlanVersion !== (Number(remoteState?.outreachPlanVersion) || 0))) {
      pushRemoteState().catch((error) => console.warn("Cloud migration save failed.", error));
    }
  }

  function hasUsefulState(candidate) {
    if (!candidate) return false;
    return Boolean(
      candidate.planningTasks?.length ||
      candidate.planNodes?.length ||
      candidate.planRows?.length ||
        candidate.extraPlanRows?.length ||
        candidate.phdTracker?.regions?.some((region) => region.schools?.length) ||
        Object.keys(candidate.vocabularyCards || {}).length ||
        Object.keys(candidate.schedule || {}).length ||
        Object.keys(candidate.moduleCatalog || {}).length
    );
  }

  function scheduleCloudSave() {
    if (!authToken || applyingRemoteState) return;
    window.clearTimeout(cloudSaveTimer);
    cloudSaveTimer = window.setTimeout(() => {
      pushRemoteState().catch((error) => {
        console.warn("Cloud save failed.", error);
        if (el.saveStatus) el.saveStatus.textContent = "Cloud save failed; local cache kept.";
      });
    }, 450);
  }

  async function pushRemoteState() {
    if (!authToken) return;
    const response = await fetch(`${API_BASE}/api/state`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${authToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ state }),
    });
    if (!response.ok) throw new Error("cloud-state-save-failed");
  }

  function showSaved(message) {
    el.saveStatus.textContent = message;
    window.clearTimeout(showSaved.timer);
    showSaved.timer = window.setTimeout(() => {
      el.saveStatus.textContent = "";
    }, 1400);
  }

  function tagForDay(dayType) {
    const type = dayType === "考试日" ? "考试日" : dayType === "休息" ? "休息" : "正常";
    let cls = "";
    if (type.includes("休息")) cls = "rest";
    if (type.includes("考试")) cls = "exam";
    return `<span class="tag ${cls}">${safe(type)}</span>`;
  }

  function isRestText(text) {
    return `${text || ""}`.includes("休息") || `${text || ""}`.includes("考试周") || `${text || ""}`.includes("端午");
  }

  function isNoIeltsDay(plan) {
    if (!plan) return false;
    if (`${plan.ieltsPlan || ""}`.includes("端午听力")) return false;
    return isRestDay(plan) || /不排雅思|暂停/.test(`${plan.ieltsPlan} ${plan.ieltsModule}`);
  }

  function normalizedDayType(row) {
    if (isExamDay(row)) return "考试日";
    return isRestDay(row) ? "休息" : "正常";
  }

  function normalizedProjectType(row) {
    if (!row?.date) return "";
    if (isRestDay(row)) return "休息";
    if (row.projectType === "学务") return "学务";
    if (row.projectType === "实验专案") return "实验专案";
    return "";
  }

  function isRestDay(row) {
    if (!row) return false;
    return /休息|端午/.test(`${row.dayType || ""} ${row.projectType || ""} ${row.ieltsPlan || ""}`);
  }

  function isExamDay(row) {
    if (!row) return false;
    return /考试日|正式考试|IELTS 二战/.test(`${row.dayType || ""} ${row.ieltsPlan || ""}`);
  }

  function trimLabel(text) {
    const value = `${text || ""}`;
    return value.length > 24 ? `${value.slice(0, 24)}...` : value;
  }

  function monthLabel(monthValue) {
    const [year, month] = monthValue.split("-");
    return `${year} 年 ${Number(month)} 月`;
  }

  function formatDate(iso) {
    if (!iso) return "";
    const [year, month, day] = iso.split("-");
    return `${year}/${month}/${day}`;
  }

  function daysUntil(iso) {
    const target = new Date(`${iso}T00:00:00`);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.ceil((target.getTime() - today.getTime()) / 86400000);
  }

  function addMonths(monthValue, delta) {
    const [year, month] = monthValue.split("-").map(Number);
    const date = new Date(year, month - 1 + delta, 1);
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
  }

  function addDays(iso, days) {
    const date = new Date(`${iso}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }

  function weekdayZh(iso) {
    const names = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
    return names[new Date(`${iso}T00:00:00Z`).getUTCDay()];
  }

  function isoToday() {
    return toIso(new Date());
  }

  function toIso(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function safe(value) {
    return `${value ?? ""}`
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function safeAttr(value) {
    return safe(value).replace(/`/g, "&#096;");
  }

  function cssEscape(value) {
    if (window.CSS?.escape) return CSS.escape(value);
    return `${value}`.replace(/"/g, '\\"');
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      const shouldReloadOnUpdate = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!shouldReloadOnUpdate || serviceWorkerReloading) return;
        serviceWorkerReloading = true;
        window.location.reload();
      });
      navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then((registration) => registration.update()).catch(() => {});
    }
  }
})();
