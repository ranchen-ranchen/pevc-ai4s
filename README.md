# AI4S 三年复盘（2023-11—2026-11）

面向 AI for Science 早期投资的研究型情报项目。**不再做每日 15:00 日报**，改为整理 2023-11 至 2026-11 的公开信息，选出 30 个关键项目，给出选取标准，并基于三年证据判断行业格局与趋势。

## 一句话结论

AI4S 已经从“模型能力叙事”进入“数据-实验闭环 + 验证能力”的竞赛；长期价值不在模型最强，而在**专有数据 + 实验闭环 + 可验证客户/临床记录**。资本定价领先于科学验证，未来 12-24 个月是临床/订单兑现年。

## 新手入门

第一次接触：看 [新手运行与演示指南](docs/GETTING_STARTED.md)。

```bash
cd pevc_ai4s
python3 -m pip install -r requirements.txt
python3 scripts/build_site.py
bash scripts/serve.sh
# http://localhost:8000
```

不需要 Node/npm、数据库、API Key 或 `.env`；网页必须通过本地 HTTP 服务打开。

## 给雇主 / 面试官

- [一页 Case Study](docs/CASE_STUDY.md)：问题、方案、取舍、证据、局限、下一步。
- [5–7 分钟演示脚本](docs/DEMO_SCRIPT.md)：逐页点击、讲解词、常见追问、失败降级。
- [新手运行与演示指南](docs/GETTING_STARTED.md)：从零启动、页面导览、常见问题。
- 演示定位：**AI4S 早期投资 research copilot / decision dashboard**；公开信息 + 模拟基金参数；非投资建议。

## 核心数字

- **30 个关键项目**：15 中国 + 15 全球；Bio 13、Materials 9、Cross 8。
- **8 个技术里程碑**：GNoME/A-Lab、AlphaFold 3、ESM3、诺贝尔化学奖、AF3 开源/Boltz、MatterGen、Rentosertib IIa、AI Scientist/Agent。
- **10 个趋势判断**：每条带证据、反向证据、投资含义、观察信号。
- **1 个投资 Thesis v2.1（模拟基金参数）**：Bio / Materials / Cross 的 must-have、红旗与阶段纪律。
- **5 个中国项目 deep dive + 10 个项目 watchlist**：无界进化、华源智因、深度原理、创材深造、青葵智造；watchlist 事件驱动。

## 文档

| 文档 | 内容 |
|---|---|
| [主报告](reports/2026-11-27-ai4s-3y-retrospective.md) | 三年复盘执行摘要、关键项目、格局、趋势、下一步 |
| [方法与选取标准](docs/METHODOLOGY.md) | 时间窗口、Gates、评分权重、角色分类、证据分级、排除标准 |
| [30 个项目](docs/PROJECTS_3Y.md) | 项目表、技术里程碑、未入选 watchlist、选取结论 |
| [格局与趋势](docs/LANDSCAPE_3Y.md) | 时间线、资本/技术/商业格局、中国 vs 全球、10 个趋势判断 |
| [Thesis v2.1](docs/THESIS_3Y.md) | 模拟基金参数、投资论点、must-have、红旗、估值/仓位原则 |
| [5 个中国 deep dive](memos/README.md) | 无界进化、华源智因、深度原理、创材深造、青葵智造 |
| [10 项目 Watchlist](docs/WATCHLIST_3Y.md) | 全球/中国锚点、材料、模型、基础设施；事件驱动 |
| [数据源](docs/DATA_SOURCES.md) | 公开免费源、证据规则、覆盖缺口、更新节奏 |
| [雇主 Case Study](docs/CASE_STUDY.md) | 一页式问题/方案/证据/局限 |
| [演示脚本](docs/DEMO_SCRIPT.md) | 5–7 分钟逐页演示与 Q&A |
| [新手运行与演示指南](docs/GETTING_STARTED.md) | 环境/安装/启动/导览/排错 |
| [日报归档](archive/daily/README.md) | 旧版每日 15:00 日报/反馈/深挖样例，仅历史参考 |

## 本地可视化

```bash
bash scripts/serve.sh
```

打开 <http://localhost:8000>。前端只读取 `reports/`、`docs/` 的 Markdown，生成 `site/data.json`；**不读取 `.env`**。

页面：总览、三年复盘、项目清单、深度研究、Watchlist、格局与趋势、方法与标准、Thesis、数据源。

可视化：总览 4 个图表（子方向/地域/角色/评分分布）；项目清单含“赛道×地域”矩阵；深度研究含“评分×基金匹配”矩阵；格局页含资本集中度与三年时间线；所有图表带表格视图、悬停/键盘提示与明暗主题。

```bash
# 只重建数据
python3 scripts/build_site.py

# 测试
python3 -m pytest -q
```

构建会校验项目数、评分、必填字段、趋势/时间线/方法表、5 份 deep dive、10 个 watchlist；缺关键内容会非零退出，不会静默生成空页面。

## 目录结构

```text
pevc_ai4s/
├── README.md
├── .env                  # 密钥，永不提交
├── .gitignore
├── scripts/
│   ├── build_site.py     # Markdown → site/data.json（含校验）
│   └── serve.sh          # 构建 + 本地静态服务器
├── site/                 # 本地可视化前端（HTML/CSS/JS）
├── docs/
│   ├── METHODOLOGY.md    # 方法与选取标准
│   ├── PROJECTS_3Y.md    # 30 个项目 + 8 个里程碑
│   ├── LANDSCAPE_3Y.md   # 行业格局与 10 个趋势判断
│   ├── THESIS_3Y.md      # 投资 Thesis v2.1（模拟基金参数）
│   ├── WATCHLIST_3Y.md   # 10 项目 Watchlist
│   ├── DATA_SOURCES.md   # 公开免费源
│   └── TEMPLATES_*.md    # memo / 判断卡 / 人物 profile 模板
├── reports/
│   └── 2026-11-27-ai4s-3y-retrospective.md
├── tests/                # pytest：解析/校验
├── archive/daily/        # 旧日报工作流（已归档）
├── memos/                # 5 份中国项目 deep dive
├── profiles/             # 人物/实验室（预留）
├── data/                 # 原始/结构化数据（gitignored）
└── logs/                 # 运行日志（gitignored）
```

## 更新节奏（当前：暂停定期更新）

- **当前 v1.0 冻结**：不做季度更新项目评分/趋势判断/失败案例。
- **事件驱动**：重大临床、订单/收入、IPO/M&A、技术复现、政策变化时，手动更新 [Watchlist](docs/WATCHLIST_3Y.md)。
- **下一阶段**：完成 5 份 deep dive 的访谈/数据核验；需要时再决定是否恢复复盘。
- 不再设“每天 15:00”截止，也不再用日报条数/阅读率作为 KPI。

## 数据与安全

- 仅使用公开免费信息；不购买 Crunchbase/PitchBook/IT 桔子/企查查付费 API；不抓登录墙、不绕过 CAPTCHA。
- `.env` 权限 600；永不提交、永不打印、永不写入报告/日志。
- 报告默认本地；不生成 outreach/约见内容。
- 金额/日期以公开来源为准；未披露写“未披露”；传闻只进 watchlist。
- 失败/阴性/沉默项目覆盖不足是已知偏差；后续复盘时主动补反例。

## 下一步

1. [Thesis v2.1](docs/THESIS_3Y.md) 已用**模拟基金参数**填写（5 亿元基金/支票区间/储备/目标持股）；拿到真实基金参数后只替换第 0 节。
2. 5 份中国 deep dive 已完成（[索引](memos/README.md)）；下一步做访谈/数据核验：
   - 无界进化：付费客户/收入、数据权属、OCOO 独立复现。
   - 华源智因：订单金额/复购、数据合规、27 例 NSCLC 复核。
   - 深度原理：收入/毛利/估值、L4 实验室利用率。
   - 创材深造：客户集中度/毛利/复购、量产订单。
   - 青葵智造：利用率/订阅收入、AI 自主性。
3. [10 项目 Watchlist](docs/WATCHLIST_3Y.md) 已建立，按事件驱动跟踪。
4. **暂不按季度更新项目评分/趋势/失败案例**；等 deep dive 和 watchlist 有结论后再决定是否恢复。
