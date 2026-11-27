---
title: 新手运行与演示指南
version: 1.0
date: 2026-11-27
audience: 第一次接触本项目的人
---

# 新手运行与演示指南

> 这个项目是一个**本地运行**的 AI4S 三年复盘网站：Markdown 内容 → 构建成 `site/data.json` → 浏览器里的可视化 dashboard。不需要后端、不需要数据库、不需要 Node/npm、不需要联网。

## 0. 先理解 3 件事

1. **内容是 Markdown**：`docs/`、`reports/`、`memos/`。
2. **构建器把 Markdown 变成 JSON**：`scripts/build_site.py` → `site/data.json`。
3. **网页只是读取 JSON**：`site/index.html` + `site/app.js`；必须通过本地 HTTP 服务打开，不能直接双击 HTML。

## 1. 你需要什么

- 一台能跑 Python 的电脑（Windows + WSL2 / macOS / Linux）。
- Python **3.11+**（本项目在 Python 3.13 上验证）。
- 一个现代浏览器（Firefox / Chrome；本项目主要用 Firefox 验证）。
- 不需要：Node.js、npm、数据库、API Key、`.env`。

## 2. 进入项目目录

```bash
cd /path/to/pevc_ai4s
# 例如：
# cd ~/work/pevc_ai4s
```

确认目录里有 `README.md`、`scripts/`、`site/`、`docs/`。

## 3. 安装依赖（推荐用虚拟环境）

```bash
python3 -m venv .venv
source .venv/bin/activate        # Windows WSL2 同样用这条
python3 -m pip install -r requirements.txt
```

只有两个运行依赖：`markdown`、`PyYAML`。

如果 PyPI 访问慢：

```bash
python3 -m pip install -r requirements.txt \
  -i https://pypi.tuna.tsinghua.edu.cn/simple
```

要做测试再安装开发依赖：

```bash
python3 -m pip install -r requirements-dev.txt
```

## 4. 构建数据

```bash
python3 scripts/build_site.py
```

正常输出类似：

```text
wrote /.../site/data.json
report=2026-11-27-ai4s-3y-retrospective.md projects=30 china=15 global=15 milestones=8 trends=10 deep_dives=5 watchlist=10
```

如果报 ERROR，说明 Markdown 缺了关键内容（项目、趋势、deep dive、watchlist 等）；按提示补，不要直接改 `site/data.json`。

## 5. 启动本地网站

```bash
bash scripts/serve.sh
```

然后打开：

```text
http://localhost:8000
```

停止：终端按 `Ctrl+C`。

端口被占用时：

```bash
PORT=8001 bash scripts/serve.sh
# 打开 http://localhost:8001
```

> `serve.sh` 会先执行一次构建，再启动静态服务器。  
> 不要直接双击 `site/index.html`；浏览器会因为 `fetch(data.json)` 的本地文件限制而加载失败。
>
> 安全提示：`python3 -m http.server` 默认监听所有网卡。只在可信网络演示；如果只在本机看，可手动运行 `python3 -m http.server 8000 --directory site --bind 127.0.0.1`。

## 6. 第一次打开看什么

按这个顺序看，5–10 分钟能建立整体印象：

| 页面 | 看什么 |
|---|---|
| **总览** | 30 个项目、15 中国/15 全球、6 条核心判断、4 个图表 |
| **三年复盘** | 主报告全文、执行摘要 |
| **项目清单** | 30 项目表；筛选“Bio”；点一个项目看详情抽屉 |
| **深度研究** | 5 个中国项目的 deep dive；先看“评分×基金匹配”矩阵 |
| **Watchlist** | 10 个跟踪项目；为什么关注、观察信号 |
| **格局与趋势** | 资本集中度、2023–2026 时间线、10 个趋势判断 |
| **方法与标准** | 为什么是这 30 个：Gates、权重、证据等级 |
| **Thesis** | 投资总论点 + 模拟基金参数 |
| **数据源** | 公开免费来源与覆盖缺口 |

### 快速体验三个交互

1. **筛选**：项目清单 → 子方向选 `Bio` → 只剩 Bio 项目。
2. **详情**：项目清单 → 点 `Isomorphic Labs` → 右侧抽屉显示关键事件/为什么重要/来源。
3. **图表表格**：任意图表右上角点“表格” → 切换到可读的数据表。

## 7. 给雇主/客户演示

先读：

- [一页 Case Study](CASE_STUDY.md)
- [5–7 分钟演示脚本](DEMO_SCRIPT.md)

### 5 分钟演示路线

1. **总览**：一句话定位 + 30/15/15 + 6 条核心判断。
2. **项目清单**：筛选 Bio → 点 Isomorphic → 说明“全球锚点 ≠ 中国早期可投”。
3. **深度研究**：评分×基金匹配矩阵 → 点创材深造 → 讲事实/风险/信息收集问题/支票匹配。
4. **格局与趋势**：资本集中度 + 时间线 + 2–3 个趋势判断。
5. **方法与 Thesis**：Gates/权重/证据分级；说明模拟基金参数。
6. **局限**：公开信息、人工策展、无实时管道、模拟基金、非投资建议。

### 演示前检查

- [ ] `bash scripts/serve.sh` 已启动，`http://localhost:8000` 可打开。
- [ ] 浏览器缩放 100%，关闭无关标签。
- [ ] 不展示 `.env`、真实基金/LP、未公开交易、个人敏感笔记。
- [ ] 明确说明：公开信息 + 模拟基金参数，不是投资建议。
- [ ] 服务起不来时，直接打开 [Case Study](CASE_STUDY.md) / README 讲，不现场 debug。

## 8. 修改内容后怎么更新

1. 改 `docs/`、`reports/`、`memos/` 里的 Markdown。
2. 重新构建：

```bash
python3 scripts/build_site.py
```

3. 如果 `serve.sh` 还在运行，刷新浏览器即可（`data.json` 用 `no-store`）。
4. 不要手动编辑 `site/data.json`，它会被构建覆盖。

## 9. 跑测试

```bash
python3 -m pytest -q
```

正常输出：

```text
10 passed
```

测试覆盖：项目解析、评分/矩阵、资本集中度、方法论、趋势、Thesis、deep dive、watchlist、TOC。

## 10. 常见问题

| 现象 | 原因/解决 |
|---|---|
| `python3: command not found` | 安装 Python 3.11+；Windows 用 WSL2 终端 |
| `ModuleNotFoundError: markdown` | `python3 -m pip install -r requirements.txt` |
| 页面显示“数据还没有生成” | 先 `python3 scripts/build_site.py`，或重启 `serve.sh` |
| 双击 `index.html` 页面空白 | 必须用 `serve.sh`/本地 HTTP 服务，不能 `file://` |
| 端口 8000 被占用 | `PORT=8001 bash scripts/serve.sh` |
| `pytest` 命令不存在 | `python3 -m pip install -r requirements-dev.txt` |
| 中文出现方框/缺字 | 字体子集未覆盖新内容；按 [site/fonts/README.md](../site/fonts/README.md) 重新生成 |
| 改了 Markdown 但页面没变 | 重跑 `python3 scripts/build_site.py`，再刷新 |
| WSL2 里 Windows 浏览器打不开 | 用 `http://localhost:8000`；确认服务在运行；必要时检查端口转发 |
| 构建报 ERROR | 缺关键 section；按报错补 Markdown，不要绕过校验 |

## 11. 分享/打包注意

如果要把项目发给雇主或客户：

- **不要打包** `.env`、`.venv/`、`data/`、`logs/`、`__pycache__/`、`.pytest_cache/`。
- 如果对方只做静态展示，可以保留 `site/data.json`；如果对方会自己构建，也可以不发（`serve.sh` 会重建）。
- 先确认内容已脱敏：真实基金/LP、未公开交易、个人笔记、客户数据不要出现。
- 明确标注：公开信息 + 模拟基金参数，非投资建议。
- 对外演示优先用 [Case Study](CASE_STUDY.md) + [Demo Script](DEMO_SCRIPT.md)。

## 12. 项目地图

```text
pevc_ai4s/
├── README.md                  # 项目总览
├── docs/
│   ├── GETTING_STARTED.md     # 本文件
│   ├── CASE_STUDY.md          # 雇主一页 case study
│   ├── DEMO_SCRIPT.md         # 5–7 分钟演示脚本
│   ├── METHODOLOGY.md         # 选取标准/评分
│   ├── PROJECTS_3Y.md         # 30 个项目
│   ├── LANDSCAPE_3Y.md        # 格局与趋势
│   ├── THESIS_3Y.md           # 投资 Thesis
│   ├── WATCHLIST_3Y.md        # 10 项目 watchlist
│   └── DATA_SOURCES.md        # 数据源
├── reports/                   # 主报告
├── memos/                     # 5 份 deep dive
├── scripts/
│   ├── build_site.py          # Markdown → site/data.json
│   └── serve.sh               # 构建 + 本地服务器
├── site/                      # 本地网页
└── tests/                     # pytest
```
