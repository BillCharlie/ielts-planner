# 研究与 IELTS 规划记事薄

这是一个可安装的个人规划网站，现已把原 IELTS 日历与完整的硕士研究／PhD 路线整合到同一个项目中。

## 主要页面

- **研究路线**：老师沟通节点、GaN FinFET 研究 Gate、台湾／HK／欧洲申请 Gate、可勾选月度甘特任务表、IELTS、IEDMS / IWN 与 Plan A / B。
- **PhD 申请**：独立栏目，按 HK、TW、EU 分区，再按学校／机构与导师管理；台湾默认名单固定为清大黄敬源、交大吴添立、交大李义明、台大吴肇欣。海外保留原有 HKUST、PolyU、EPFL、Padua、Bristol 与 Ghent 目标及既定时间，并新增 Glasgow David Moran／Edward Wasige、Twente Ray Hueting、IMiF Andrzej Taube、SDU Samaneh Sharbati、Chalmers Niklas Rorsman、Valencia Enrique Maset、IMB-CNM Xavier Perpiñà。
- **日历**：按小时安排 06:00–24:00 的任务。
- **总体计划**：建立日期后，可编辑、复制、插入、删除与延伸计划行。

任务、Gate、PhD 学校与导师、日期与小时安排都会保存在浏览器；连接 Railway 后也会同步到云端。

PhD 申请追踪可在每个地区自行新增或删除学校，并在学校下新增或删除导师。每位导师都有可编辑的 Email、对应 CV 完成勾选和状态栏；状态包括研究中、准备联系、已联系、待回复、准备申请、已送出、面试、Offer 与暂停。

研究路线中的 Gate 以甘特图呈现：研究与申请分成上下两条泳道，共用 2026/09—2027/06 的月份刻度。条带表示准备／执行区间，末端菱形表示 Gate 截止点；HK 与欧洲的重叠申请期会在同一申请泳道中错层显示。EPFL 与 Ghent 已提交；12/10 Bristol Martin Kuball、12/13 HK 两位、12/22 Padua 等原定日期不变。导师每组最多两位，连续准备两天、第三天寄出；跟进另择有余量的日期，并将 Glasgow 1/31 奖学金流程拆成导师确认、正式申请、推荐信检查与截止节点。

PhD 申请页的香港时间线只保留 HKUST Kevin Chen 与 PolyU Yi Zhang；欧洲保留既有 13 项，新增法国四案：CEA-Leti 与 LAAS（12/16）、Lille IEMN 与 LAPLACE（12/19）。这些是内部联络日，不是博士截止日。Smith 与 Kuball 同属 CDTR，因此 12/10 只先寄 Kuball；Glasgow 则先联系 Moran，Wasige 仅在 Moran 没有正面回覆或方向不合时启动。页面同时区分官方硬截止、内部目标、条件备选与预计日期。

IEDMS 与 IWN 两项投稿均已接受，目前追踪的是 poster、现场表达与参会节点。

IELTS 二战考试日已定于 `2026/11/06`；Speaking 的具体时间与地点待通知后补登。

日历会自动定位当天，并已预排：

- `2026/09/01`：`C9T1`；`09/02`：`C9T4`；`09/03`：`C9T3`
- `2026/09/04、09/06`：不排真题；`09/05`：`C10T1`、`C10T2`
- 从 `2026/09/07` 起：周一、周四、周五各 2 份；周二、周三、周六各 1 份；周日不排
- 周二保留全天制程；周三保留半天制程＋书报讨论＋Meeting；周四至周六保留半天制程
- `2026/09/24–09/30`：中秋旅行，整段不排真题、制程、Meeting 或其他任务，后续题号顺延
- `2026/11/06`：IELTS 二战考试日，不排制程与其他真题

日历中的“单词卡”按钮可同时输入英文单词／短语和中文翻译；点击卡片会在英文正面与中文背面之间翻转，再次点击即可翻回。旧版中只保存了英文的卡片会在打开单词卡面板时自动补全中文并保存。卡片可随时删除；选择任一周日时，会显示截至该周日为止的全部历史卡片，并依自然周分组累计，不限制周数。全部卡片可导出为 `.xlsx`，其中 `Cards` 工作表会同时包含英文和中文，另有 `Weekly Summary` 工作表。

12/9、12/16 各补六个 Part 的听力，不排完整模考。12/13、12/20 各一份模考，加作文笔记整理背诵与 GPT 口语整理复习；12/26、12/27 只做这两项复习。12/28 至 12/30 每天两份；12/31、1/1、1/2 和 1/4 雅思休息。12/7因身体不适休息，12/8从C13T2、T3恢复；后续顺延，1/7完成C21T3、T4。考试日维持 2027/1/15。

## 本次资料重置

版本 `2026-08-28-mid-autumn-travel-v10` 会在首次打开时自动：

- 清空旧 IELTS 日期与 Cambridge 题目安排
- 清空旧小时表、完成记录与备注
- 清空旧专案行与模块进度
- 将新的研究任务与 Gate 归零，并初始化独立的 PhD 学校／导师追踪栏

旧内容仍可从 Git 历史找回，但不会继续出现在新计划中。

## 本地运行

```powershell
npm install
npm run dev
```

默认打开：

```text
http://localhost:3000
```

登录密码仍为 `Bill`。

## Railway 云端同步

项目可直接部署到 Railway。建议连接 Postgres，并设置：

- `BILL_PASSWORD`
- `SESSION_SECRET`
- `DATABASE_URL`

GitHub Pages 若要连接 Railway API，可在 `config.js` 填入地址，或首次打开时加上 `?api=https://你的-railway-域名`。

## Android Widget

Android 工程位于 `android-widget/`，Widget 会读取相同后端的 `/api/widget/today`。日期归零期间会显示没有当日主计划，直到你重新建立日期。

## 2026/12/07 联络排程更新

12/10 Kuball、Taube；12/13 HK两位；12/16 CEA、LAAS；12/19 Lille、LAPLACE；12/22 Padua、Wasige（条件）。12/25–1/4外出，不寄信，12/28–30仅准备文书。1/5寄黄敬源、吴添立并提交Chalmers FR3职缺；1/6寄李义明、吴肇欣；1/7寄Rorsman；1/10寄Hueting、Sharbati；1/13寄Perpiñà、Maset。台湾1/13–20预留约谈窗口。Chalmers正式职缺申请与Rorsman套磁分开。

排程迁移版本2仅更新未完成的联络、准备、跟进任务及其旧日历时段；保留完成记录、已联系状态、手动删除和其他资料。
