/* AI4S 三年复盘 — local dashboard app.
   Reads site/data.json (built by scripts/build_site.py).
   No external network calls; no secrets. */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const NAV = [
    { id: "overview", label: "总览", icon: "◉" },
    { id: "report", label: "三年复盘", icon: "▤" },
    { id: "projects", label: "项目清单", icon: "◆" },
    { id: "deepdives", label: "深度研究", icon: "◇" },
    { id: "watchlist", label: "Watchlist", icon: "☰" },
    { id: "landscape", label: "格局与趋势", icon: "◈" },
    { id: "methodology", label: "方法与标准", icon: "▷" },
    { id: "thesis", label: "Thesis", icon: "◎" },
    { id: "sources", label: "数据源", icon: "⌁" },
  ];

  const state = {
    data: null,
    view: "overview",
    search: "",
    filters: { sector: "all", region: "all", role: "all" },
  };

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[m]));

  function normSector(s) {
    const x = String(s || "");
    if (x === "Bio" || x === "Materials" || x === "Cross") return x;
    if (x.includes("Bio") && x.includes("Materials")) return "Cross";
    if (x.includes("Bio") || x.includes("生物")) return "Bio";
    if (x.includes("Materials") || x.includes("材料")) return "Materials";
    return "Cross";
  }

  function sectorClass(s) {
    return s === "Bio" ? "s1" : s === "Materials" ? "s2" : s === "Cross" ? "s3" : "s0";
  }

  function sectorTag(s) {
    return `<span class="tag"><span class="swatch ${sectorClass(s)}"></span>${esc(s || "—")}</span>`;
  }

  function formatVersion(value) {
    if (typeof value === "number") return value.toFixed(1);
    return String(value || "?");
  }

  function opt(value, label, current) {
    return `<option value="${esc(value)}"${value === current ? " selected" : ""}>${esc(label)}</option>`;
  }

  function stat(label, value, note) {
    return `<div class="card stat">
      <div class="stat-label">${esc(label)}</div>
      <div><div class="stat-value">${esc(value)}</div><div class="stat-note">${esc(note)}</div></div>
    </div>`;
  }

  function tag(text) {
    return `<span class="tag">${esc(text)}</span>`;
  }

  function linkify(text) {
    return esc(text).replace(
      /(https?:\/\/[^\s；;]+)/g,
      '<a href="$1" target="_blank" rel="noopener">$1</a>'
    );
  }

  function tableHtml(columns, rows, rowAttrs = () => "", className = "") {
    if (!rows.length) return `<div class="empty">暂无数据</div>`;
    const clsFor = (c) =>
      [c.numeric ? "num" : "", c.wrap ? "wrap" : "", c.nowrap ? "nowrap" : ""]
        .filter(Boolean)
        .join(" ");
    return `<div class="table-wrap"><table class="data ${className}">
      <thead><tr>${columns.map((c) => `<th class="${clsFor(c)}">${esc(c.label)}</th>`).join("")}</tr></thead>
      <tbody>${rows
        .map(
          (r, i) =>
            `<tr ${rowAttrs(r, i)}>${columns
              .map(
                (c) =>
                  `<td class="${clsFor(c)}">${
                    c.html ? r[c.key] || "" : esc(r[c.key] ?? "")
                  }</td>`
              )
              .join("")}</tr>`
        )
        .join("")}</tbody>
    </table></div>`;
  }

  function filterAttrs({ sector = "", region = "", role = "", search = "" }) {
    return `data-filter-item data-sector="${esc(sector)}" data-region="${esc(region)}" data-role="${esc(role)}" data-search="${esc(String(search).toLowerCase())}"`;
  }

  function filterBar(roles) {
    const f = state.filters;
    return `<div class="filter-row">
      <select data-filter="sector" aria-label="按子方向筛选">
        ${opt("all", "全部子方向", f.sector)}
        ${opt("Bio", "Bio", f.sector)}
        ${opt("Materials", "Materials", f.sector)}
        ${opt("Cross", "Cross", f.sector)}
      </select>
      <select data-filter="region" aria-label="按地域筛选">
        ${opt("all", "全部地域", f.region)}
        ${opt("中国", "中国", f.region)}
        ${opt("全球", "全球", f.region)}
      </select>
      <select data-filter="role" aria-label="按角色筛选">
        ${opt("all", "全部角色", f.role)}
        ${(roles || []).map((r) => opt(r, r, f.role)).join("")}
      </select>
      <span class="filter-count" id="filterCount">—</span>
    </div>`;
  }

  function projectButton(name) {
    return `<button class="link-btn" type="button" data-project="${esc(name)}">${esc(name)}</button>`;
  }

  function renderToc(tokens) {
    if (!tokens || !tokens.length) return "";
    return tokens
      .map(
        (t) =>
          `<a class="toc-l${t.level}" href="#${esc(t.id)}">${esc(t.name)}</a>${
            t.children ? renderToc(t.children) : ""
          }`
      )
      .join("");
  }

  function chartSector(d) {
    const counts = d.projects.counts.sectors;
    const order = ["Bio", "Materials", "Cross"];
    const segments = order
      .filter((key) => counts[key])
      .map((key, i) => ({ label: key, value: counts[key], colorClass: `seg-${i + 1}` }));
    Charts.segmentedBar($("#chart-sector"), {
      title: "子方向分布",
      subtitle: `${d.kpis.projects} 个关键项目`,
      segments,
      total: d.kpis.projects,
    });
  }

  function chartRegion(d) {
    const counts = d.projects.counts;
    Charts.segmentedBar($("#chart-region"), {
      title: "中国 / 全球",
      subtitle: `${counts.china} 中国 · ${counts.global} 全球`,
      segments: [
        { label: "中国", value: counts.china, colorClass: "seg-1" },
        { label: "全球", value: counts.global, colorClass: "seg-2" },
      ],
      total: counts.total,
    });
  }

  function chartRole(d) {
    const counts = d.projects.counts.roles;
    const order = ["锚点", "可投/跟踪", "基础设施", "机构/生态", "新资本锚点"];
    const data = order
      .filter((key) => counts[key])
      .map((key) => ({ label: key, value: counts[key], colorClass: "series-1" }));
    Charts.barChart($("#chart-role"), {
      title: "角色分布",
      subtitle: "格局锚点 / 可投跟踪 / 基础设施",
      data,
      tableColumns: [
        { key: "label", label: "角色" },
        { key: "value", label: "数量", numeric: true },
      ],
    });
  }

  function chartScore(d) {
    Charts.barChart($("#chart-score"), {
      title: "评分分布",
      subtitle: "30 个项目 · 满分 5.0",
      data: (d.projects.score_bins || []).map((bin) => ({
        ...bin,
        colorClass: "series-1",
      })),
      tableColumns: [
        { key: "label", label: "评分区间" },
        { key: "value", label: "项目数", numeric: true },
      ],
    });
  }

  function chartDeepMatrix(d) {
    const colors = {
      Bio: "series-1",
      Materials: "series-2",
      Cross: "series-3",
    };
    const labels = { Bio: "Bio", Materials: "Materials", Cross: "Cross" };
    const rows = (d.deep_dives || [])
      .filter((item) => item.score)
      .map((item) => ({
        label: item.company.split(" ")[0],
        x: item.score,
        y: item.fit_value,
        meta: `${item.fit_label} · ${item.confidence}`,
        colorClass: colors[item.sector] || "series-1",
        sector: item.sector,
      }));
    const sectors = [...new Set(rows.map((row) => row.sector))];
    Charts.dotPlot($("#chart-deep-matrix"), {
      title: "Deep Dive 基金匹配矩阵",
      subtitle: "评分（x）vs 模拟基金支票匹配（y）",
      xMin: 3.7,
      xMax: 4.3,
      xLabel: "评分",
      yCategories: [
        { value: 3, label: "匹配" },
        { value: 2, label: "条件匹配" },
        { value: 1, label: "边缘" },
      ],
      data: rows,
      legend: sectors.map((sector) => ({
        label: labels[sector] || sector,
        colorClass: colors[sector] || "series-1",
      })),
      tableColumns: [
        { key: "label", label: "项目" },
        { key: "sector", label: "子方向" },
        { key: "x", label: "评分", numeric: true },
        { key: "meta", label: "支票匹配 / 置信度" },
      ],
    });
  }

  function chartWeights(d) {
    const rows = (d.methodology.weights || []).map((row) => ({
      label: row["维度"],
      value: parseInt(String(row["权重"] || "0").replace("%", ""), 10),
      colorClass: "series-1",
    }));
    Charts.barChart($("#chart-weights"), {
      title: "评分权重",
      subtitle: "技术 30% · 验证 25% · 资本 20% · 团队 15% · 中国 10%",
      data: rows,
      tableColumns: [
        { key: "label", label: "维度" },
        { key: "value", label: "权重 %", numeric: true },
      ],
    });
  }

  function chartCapital(d) {
    const segments = (d.landscape.capital_split || []).map((row, i) => ({
      label: row.label,
      value: row.value,
      colorClass: `seg-${i + 1}`,
    }));
    if (!segments.length) return;
    Charts.segmentedBar($("#chart-capital"), {
      title: "资本集中度",
      subtitle: "SVTR 2025-09—2026-09 · 约 75 亿美元",
      segments,
      total: 100,
      showValues: false,
    });
  }

  function timelineHtml(rows) {
    const years = [
      ...new Set(
        (rows || [])
          .map((row) => (String(row["时间"] || "").match(/\d{4}/) || [])[0])
          .filter(Boolean)
      ),
    ].sort();
    return `<div class="timeline-grid">${years
      .map((year) => {
        const events = (rows || []).filter(
          (row) => (String(row["时间"] || "").match(/\d{4}/) || [])[0] === year
        );
        return `<div class="timeline-col">
          <div class="timeline-year">${esc(year)}</div>
          ${events
            .map(
              (row) => `<div class="timeline-event">
                <div class="timeline-time">${esc(row["时间"] || "")}</div>
                <div class="timeline-title">${esc(row["事件"] || "")}</div>
                <p class="small ink-2">${esc(row["为什么重要"] || "")}</p>
              </div>`
            )
            .join("")}
        </div>`;
      })
      .join("")}</div>`;
  }

  function renderOverview() {
    const d = state.data;
    const top = d.projects.top.slice(0, 8);
    const topRows = top.map((p) => ({ ...p, name_html: projectButton(p.name) }));
    $("#view").innerHTML = `
      <section class="overview-top">
        <div class="card hero">
          <div>
            <div class="hero-label">AI for Science · 三年复盘</div>
            <div class="hero-value">${esc(d.kpis.projects)}</div>
            <div class="hero-sub">关键项目 · ${d.kpis.china} 中国 / ${d.kpis.global} 全球 · ${d.kpis.milestones} 个技术里程碑 · ${d.kpis.trends} 个趋势判断</div>
          </div>
          <div class="hero-quote">从“每日 15:00 日报”改为“2023-11—2026-11 的三年复盘”：项目清单、行业格局、趋势判断与投资 thesis。</div>
        </div>
        <div class="kpi-grid">
          ${stat("关键项目", d.kpis.projects, `编辑选择（${d.kpis.projects} 个）`)}
          ${stat("中国 / 全球", `${d.kpis.china} / ${d.kpis.global}`, "格局锚点 + 可投跟踪")}
          ${stat("技术里程碑", d.kpis.milestones, "论文/模型/临床/奖项")}
          ${stat("趋势判断", d.kpis.trends, "带证据与反向证据")}
          ${stat("最高评分", d.kpis.top_score.toFixed(1), d.projects.top[0]?.name || "—")}
        </div>
      </section>

      <section class="card">
        <div class="card-head"><div><div class="card-title">核心判断</div><div class="card-sub">来自三年复盘的执行摘要</div></div><a href="#/report">读全文 →</a></div>
        <ol class="list">${d.report.key_findings.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
      </section>

      <div class="section-head"><div><div class="section-title">结构</div><div class="section-sub">子方向、地域、角色</div></div></div>
      <section class="chart-grid">
        <div id="chart-sector"></div>
        <div id="chart-region"></div>
        <div id="chart-role"></div>
        <div id="chart-score"></div>
      </section>

      <div class="section-head"><div><div class="section-title">评分最高</div><div class="section-sub">按评分排序 · 点击项目查看来源与判断</div></div><a href="#/projects">全部 ${d.kpis.projects} 个 →</a></div>
      ${tableHtml(
        [
          { key: "name_html", label: "项目", html: true, wrap: true },
          { key: "sector", label: "子方向", nowrap: true },
          { key: "region", label: "地域", nowrap: true },
          { key: "role", label: "角色", wrap: true },
          { key: "score", label: "评分", numeric: true, nowrap: true },
          { key: "why", label: "为什么重要", wrap: true },
        ],
        topRows,
        () => "",
        "table-wide"
      )}

      <div class="section-head"><div><div class="section-title">研究动作</div><div class="section-sub">已完成的 deep dive 与 watchlist</div></div></div>
      <section class="chart-grid">
        <a class="card" href="#/deepdives"><div class="card-title">${d.kpis.deep_dives} 个中国项目 deep dive</div><p class="small ink-2">无界进化、华源智因、深度原理、创材深造、青葵智造；含关键风险、信息收集问题、模拟基金支票匹配。</p></a>
        <a class="card" href="#/watchlist"><div class="card-title">${d.kpis.watchlist} 个项目 watchlist</div><p class="small ink-2">Isomorphic、Insilico、Generate、Earendil、Chai、Periodic、CuspAI、Mirendil/Recursive、AISI、深势；事件驱动，不做季度评分更新。</p></a>
      </section>

      <div class="section-head"><div><div class="section-title">阅读顺序</div><div class="section-sub">先看结论，再看方法与证据</div></div></div>
      <section class="chart-grid">
        <a class="card" href="#/methodology"><div class="card-title">1 · 方法与标准</div><p class="small ink-2">时间窗口、入选门槛、评分权重、证据分级。先确认“为什么是这 ${d.kpis.projects} 个”。</p></a>
        <a class="card" href="#/projects"><div class="card-title">2 · 项目清单</div><p class="small ink-2">${d.kpis.projects} 个项目、${d.kpis.milestones} 个技术里程碑、watchlist；可按赛道/地域/角色筛选。</p></a>
        <a class="card" href="#/landscape"><div class="card-title">3 · 格局与趋势</div><p class="small ink-2">时间线、资本/技术/商业格局、中国 vs 全球、${d.kpis.trends} 个趋势判断。</p></a>
        <a class="card" href="#/thesis"><div class="card-title">4 · Thesis v${formatVersion(d.thesis.meta.version)}</div><p class="small ink-2">基于三年复盘的 Bio / Materials / Cross 投资含义与纪律。</p></a>
      </section>`;

    chartSector(d);
    chartRegion(d);
    chartRole(d);
    chartScore(d);
  }

  function renderReport() {
    const d = state.data;
    $("#view").innerHTML = `
      <section class="card hero" style="min-height:auto">
        <div class="hero-label">${esc(d.report.meta.date || "")} · ${esc(d.report.meta.window || "")}</div>
        <div class="card-title" style="font-size:24px;margin-top:8px">${esc(d.report.meta.title || "AI4S 三年复盘")}</div>
        <div class="hero-sub" style="margin-top:10px">${esc(d.report.meta.status || "")} · ${esc(d.report.meta.data_policy || "")}</div>
      </section>

      <section class="card">
        <div class="card-head"><div><div class="card-title">核心判断</div><div class="card-sub">${d.report.key_findings.length} 条</div></div></div>
        <ol class="list">${d.report.key_findings.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
      </section>

      <div class="doc-layout">
        <section class="card doc-main"><div class="prose">${d.report.html}</div></section>
        <aside class="toc" aria-label="目录"><div class="toc-title">目录</div>${renderToc(d.report.toc)}</aside>
      </div>`;
  }

  function renderProjects() {
    const d = state.data;
    const roles = Object.keys(d.projects.counts.roles).sort();
    const topRows = d.projects.top.map((p) => ({ ...p, name_html: projectButton(p.name) }));
    const rows = d.projects.items.map((p) => ({ ...p, name_html: projectButton(p.name) }));
    $("#view").innerHTML = `
      <section class="card">
        <div class="card-head">
          <div><div class="card-title">${d.kpis.projects} 个关键项目</div><div class="card-sub">${d.projects.counts.china} 中国 / ${d.projects.counts.global} 全球 · Bio ${d.projects.counts.sectors.Bio || 0} / Materials ${d.projects.counts.sectors.Materials || 0} / Cross ${d.projects.counts.sectors.Cross || 0}</div></div>
          <a href="#/methodology">选取标准 →</a>
        </div>
        <p class="small ink-2">评分是分析师主观分，不是估值/回报预测。项目按赛道排列；可筛选、点击查看关键事件、为什么重要与来源。</p>
      </section>

      <section class="card">
        <div class="card-head">
          <div><div class="card-title">子方向 × 地域</div><div class="card-sub">15 中国 / 15 全球</div></div>
          <div class="segmented-legend" aria-label="图例">
            <span class="legend-item"><span class="legend-swatch" style="background:var(--series-1)"></span>中国</span>
            <span class="legend-item"><span class="legend-swatch" style="background:var(--series-2)"></span>全球</span>
          </div>
        </div>
        <div class="matrix-list">
          ${d.projects.matrix
            .map((row) => {
              const total = row.china + row.global;
              return `<div class="matrix-row">
                <span class="matrix-label">${esc(row.sector)}</span>
                <span class="matrix-bar">
                  ${row.china ? `<span class="matrix-seg seg-1" style="flex:${row.china}"></span>` : ""}
                  ${row.global ? `<span class="matrix-seg seg-2" style="flex:${row.global}"></span>` : ""}
                </span>
                <span class="matrix-value">${row.china} / ${row.global} · ${total}</span>
              </div>`;
            })
            .join("")}
        </div>
      </section>

      <div class="section-head"><div><div class="section-title">评分最高</div><div class="section-sub">Top ${d.projects.top.length} · 点击查看详情</div></div></div>
      ${tableHtml(
        [
          { key: "name_html", label: "项目", html: true, wrap: true },
          { key: "sector", label: "子方向", nowrap: true },
          { key: "region", label: "地域", nowrap: true },
          { key: "role", label: "角色", wrap: true },
          { key: "score", label: "评分", numeric: true, nowrap: true },
        ],
        topRows,
        () => "",
        "table-wide"
      )}

      <div class="section-head"><div><div class="section-title">全部项目</div><div class="section-sub">筛选后查看</div></div></div>
      ${filterBar(roles)}
      ${tableHtml(
        [
          { key: "id", label: "#", numeric: true, nowrap: true },
          { key: "name_html", label: "项目", html: true, wrap: true },
          { key: "type", label: "类型", nowrap: true },
          { key: "sector", label: "子方向", nowrap: true },
          { key: "region", label: "地域", nowrap: true },
          { key: "role", label: "角色", wrap: true },
          { key: "time", label: "关键时点", wrap: true },
          { key: "score", label: "评分", numeric: true, nowrap: true },
          { key: "confidence", label: "置信度", nowrap: true },
        ],
        rows,
        (r) =>
          filterAttrs({
            sector: r.sector,
            region: r.region,
            role: r.role_group,
            search: [r.name, r.type, r.sector, r.region, r.role, r.key_event, r.why, r.time].join(" "),
          }),
        "table-wide"
      )}

      <div class="section-head"><div><div class="section-title">技术里程碑</div><div class="section-sub">${d.projects.milestones.length} 个 · 论文/模型/临床/奖项</div></div></div>
      ${tableHtml(
        [
          { key: "time", label: "时间", nowrap: true },
          { key: "name", label: "里程碑", wrap: true },
          { key: "org", label: "机构", wrap: true },
          { key: "sector", label: "子方向", nowrap: true },
          { key: "why", label: "为什么重要", wrap: true },
          { key: "sources_html", label: "来源", html: true, wrap: true },
        ],
        d.projects.milestones,
        () => "",
        "table-wide"
      )}

      <details>
        <summary>查看完整项目清单（Markdown 渲染）</summary>
        <div class="prose" style="margin-top:16px">${d.projects.html}</div>
      </details>`;
  }

  function renderDeepDives() {
    const d = state.data;
    const cards = d.deep_dives
      .map(
        (x) => `<article class="card">
          <div class="must-top">
            <span class="deep-kicker">${sectorTag(x.sector)} · ${esc(x.region)} · ${esc(x.stage)}</span>
            <span class="pill ${x.verdict.includes("Deep Dive") ? "info" : "neutral"}">${esc(x.verdict)}</span>
          </div>
          <h3>${esc(x.company)}</h3>
          <p class="deep-one">${esc(x.one_liner)}</p>
          <div class="must-meta">
            <span>置信度 ${esc(x.confidence || "—")}</span>
            <span>支票匹配：${esc(x.check_fit || "—")}</span>
          </div>
          <details>
            <summary>查看完整 deep dive（风险 / 问题 / 估值匹配 / 来源）</summary>
            <div class="prose" style="margin-top:16px">${x.html}</div>
          </details>
        </article>`
      )
      .join("");
    $("#view").innerHTML = `
      <section class="card">
        <div class="card-head">
          <div><div class="card-title">5 个中国项目深度研究</div><div class="card-sub">无界进化 · 华源智因 · 深度原理 · 创材深造 · 青葵智造</div></div>
          <a href="#/thesis">模拟基金参数 →</a>
        </div>
        <p class="small ink-2">每份包含：一句话结论、已核实事实、技术/商业拆解、竞争、与 Thesis 的关系、风险、信息收集问题、待收集材料、模拟基金支票匹配、初步判断与来源。支票匹配按 <a href="#/thesis">Thesis 第 0 节模拟参数</a>，不是真实估值判断。</p>
      </section>
      <section class="chart-grid">
        <div id="chart-deep-matrix" style="grid-column:1/-1"></div>
      </section>
      <section class="deep-grid">${cards}</section>`;
    chartDeepMatrix(d);
  }

  function renderWatchlist() {
    const d = state.data;
    const cards = d.watchlist.items
      .map(
        (item) => `<article class="card">
          <div class="must-top"><span class="tag">${esc(item.role)}</span></div>
          <h3>${esc(item.name)}</h3>
          <p class="deep-one">${esc(item.why)}</p>
          <div class="small ink-2"><strong>观察：</strong>${esc(item.signal)}</div>
        </article>`
      )
      .join("");
    $("#view").innerHTML = `
      <section class="card">
        <div class="card-head">
          <div><div class="card-title">${d.watchlist.items.length} 个项目 Watchlist</div><div class="card-sub">事件驱动跟踪 · 暂不做季度评分/趋势/失败案例更新</div></div>
          <a href="#/methodology">证据规则 →</a>
        </div>
        <p class="small ink-2">这不是可投清单；只在临床、订单/收入、IPO/M&A、技术复现、政策等重大事件发生时手动更新。满足条件时升级为 deep dive。</p>
      </section>

      <section class="chart-grid">${cards}</section>

      ${tableHtml(
        [
          { key: "id", label: "#", numeric: true, nowrap: true },
          { key: "name", label: "项目", wrap: true },
          { key: "role", label: "类型/角色", wrap: true },
          { key: "why", label: "为什么关注", wrap: true },
          { key: "signal", label: "关键观察信号", wrap: true },
          { key: "next", label: "下一次动作", wrap: true },
          { key: "sources_html", label: "来源", html: true, wrap: true },
        ],
        d.watchlist.items,
        () => "",
        "table-wide"
      )}

      <details>
        <summary>查看完整 Watchlist 说明（触发条件 / 口径）</summary>
        <div class="prose" style="margin-top:16px">${d.watchlist.html}</div>
      </details>`;
  }

  function renderLandscape() {
    const d = state.data;
    $("#view").innerHTML = `
      <section class="card">
        <div class="card-head">
          <div><div class="card-title">格局与趋势</div><div class="card-sub">2023-11—2026-11 · ${d.landscape.trends.length} 个趋势判断</div></div>
          <a href="#/report">执行摘要 →</a>
        </div>
        <p class="small ink-2">先看资本集中度与三年时间线，再看趋势判断、中国 vs 全球与观察清单。</p>
      </section>

      <div class="section-head"><div><div class="section-title">资本集中度</div><div class="section-sub">SVTR 2025-09—2026-09 · 约 75 亿美元</div></div></div>
      <section class="chart-grid">
        <div id="chart-capital"></div>
        <section class="card">
          <div class="card-title">怎么读</div>
          <p class="small ink-2">2025-09—2026-09 约 75 亿美元融资中，Isomorphic 一家占 28%；13 家过亿美元公司合计 73%；其余 162 家只占 27%。</p>
          <p class="small ink-2">含义：资本高度集中在少数“锚点”，早期长尾拿钱难；不要用锚点估值给中国早期项目定价。</p>
        </section>
      </section>

      <div class="section-head"><div><div class="section-title">三年时间线</div><div class="section-sub">${d.landscape.timeline.length} 个关键节点 · 按年份</div></div></div>
      ${timelineHtml(d.landscape.timeline)}

      <div class="section-head"><div><div class="section-title">${d.kpis.trends} 个趋势判断</div><div class="section-sub">证据 / 反向证据 / 投资含义 / 观察信号</div></div></div>
      ${tableHtml(
        [
          { key: "#", label: "#", numeric: true, nowrap: true },
          { key: "判断", label: "判断", wrap: true },
          { key: "证据", label: "证据", wrap: true },
          { key: "反向证据/风险", label: "反向证据/风险", wrap: true },
          { key: "投资含义", label: "投资含义", wrap: true },
          { key: "观察信号", label: "观察信号", wrap: true },
        ],
        d.landscape.trends,
        () => "",
        "table-wide"
      )}

      <div class="section-head"><div><div class="section-title">三年时间线</div><div class="section-sub">${d.landscape.timeline.length} 个关键节点</div></div></div>
      ${tableHtml(
        [
          { key: "时间", label: "时间", nowrap: true },
          { key: "事件", label: "事件", wrap: true },
          { key: "为什么重要", label: "为什么重要", wrap: true },
        ],
        d.landscape.timeline,
        () => "",
        "table-wide"
      )}

      <div class="section-head"><div><div class="section-title">中国 vs 全球</div><div class="section-sub">资本 / 技术 / 数据 / 商业化 / 退出</div></div></div>
      ${tableHtml(
        [
          { key: "维度", label: "维度", nowrap: true },
          { key: "中国", label: "中国", wrap: true },
          { key: "全球", label: "全球", wrap: true },
        ],
        d.landscape.china_global,
        () => "",
        "table-wide"
      )}

      <details>
        <summary>查看完整格局与趋势（Markdown 渲染）</summary>
        <div class="prose" style="margin-top:16px">${d.landscape.html}</div>
      </details>`;
    chartCapital(d);
  }

  function renderMethodology() {
    const d = state.data;
    $("#view").innerHTML = `
      <section class="card">
        <div class="card-head"><div><div class="card-title">方法与选取标准</div><div class="card-sub">${esc(d.methodology.meta.window || "")}</div></div><a href="#/projects">看项目 →</a></div>
        <p class="small ink-2">先过门槛，再打分；“最重要”不等于“最可投”。评分是分析师主观分，不是估值/回报预测。</p>
      </section>

      <section class="chart-grid">
        <div id="chart-weights"></div>
        <section class="card">
          <div class="card-title">评分分档</div>
          <ul class="list">
            <li><strong>≥4.3</strong>：格局锚点 / 必看项目。</li>
            <li><strong>3.8–4.2</strong>：关键项目 / 重点跟踪。</li>
            <li><strong>3.5–3.7</strong>：watchlist，持续观察。</li>
            <li><strong>&lt;3.5</strong>：不进入主榜。</li>
          </ul>
          <p class="small ink-2">评分是分析师主观分，不是估值/回报预测；定期更新已暂停。</p>
        </section>
      </section>

      <div class="section-head"><div><div class="section-title">入选门槛</div><div class="section-sub">Gates</div></div></div>
      ${tableHtml(
        [
          { key: "门槛", label: "门槛", nowrap: true },
          { key: "要求", label: "要求", wrap: true },
          { key: "不满足时", label: "不满足时", wrap: true },
        ],
        d.methodology.gates,
        () => "",
        "table-wide"
      )}

      <div class="section-head"><div><div class="section-title">评分标准</div><div class="section-sub">权重 / 评分要点</div></div></div>
      ${tableHtml(
        [
          { key: "维度", label: "维度", nowrap: true },
          { key: "权重", label: "权重", nowrap: true },
          { key: "评分要点", label: "评分要点", wrap: true },
        ],
        d.methodology.weights,
        () => "",
        "table-wide"
      )}

      <div class="section-head"><div><div class="section-title">角色分类</div><div class="section-sub">锚点 / 可投 / 基础设施 / 机构</div></div></div>
      ${tableHtml(
        [
          { key: "角色", label: "角色", nowrap: true },
          { key: "定义", label: "定义", wrap: true },
          { key: "在本报告中的用途", label: "用途", wrap: true },
        ],
        d.methodology.roles,
        () => "",
        "table-wide"
      )}

      <div class="section-head"><div><div class="section-title">证据分级</div><div class="section-sub">A / B / C / D</div></div></div>
      ${tableHtml(
        [
          { key: "等级", label: "等级", nowrap: true },
          { key: "标准", label: "标准", wrap: true },
          { key: "使用方式", label: "使用方式", wrap: true },
        ],
        d.methodology.evidence,
        () => "",
        "table-wide"
      )}

      <details>
        <summary>查看完整方法与标准（Markdown 渲染）</summary>
        <div class="prose" style="margin-top:16px">${d.methodology.html}</div>
      </details>`;
    chartWeights(d);
  }

  function renderThesis() {
    const d = state.data;
    const meta = d.thesis.meta || {};
    $("#view").innerHTML = `
      <section class="card hero" style="min-height:auto">
        <div class="hero-label">投资 Thesis · 总论点</div>
        <p class="lead" style="font-size:20px;margin-top:8px">${esc(d.thesis.total_thesis)}</p>
        <div class="hero-sub" style="margin-top:10px">v${esc(formatVersion(meta.version))} · ${esc(meta.status || "")} · ${esc(meta.window || "")}</div>
      </section>

      <div class="doc-layout">
        <section class="card doc-main"><div class="prose">${d.thesis.html}</div></section>
        <aside class="toc" aria-label="目录"><div class="toc-title">目录</div>${renderToc(d.thesis.toc)}</aside>
      </div>`;
  }

  function renderSources() {
    const d = state.data;
    const rows = d.sources.core.map((r) => ({ ...r, links_html: linkify(r["链接"] || "") }));
    $("#view").innerHTML = `
      <section class="card">
        <div class="card-head"><div><div class="card-title">数据源</div><div class="card-sub">公开免费 · 按需更新 · 不购买付费库</div></div><span class="pill info">free-only</span></div>
        <p class="small ink-2">优先 A 类一手来源；媒体数字标“据公开报道”；失败/阴性证据同样记录。完整方法见 <a href="#/methodology">方法与标准</a>。</p>
      </section>

      <div class="section-head"><div><div class="section-title">核心来源</div><div class="section-sub">${d.sources.core.length} 类</div></div></div>
      ${tableHtml(
        [
          { key: "类别", label: "类别", nowrap: true },
          { key: "来源", label: "来源", wrap: true },
          { key: "links_html", label: "链接", html: true, wrap: true },
          { key: "用途", label: "用途", wrap: true },
        ],
        rows,
        () => "",
        "table-wide"
      )}

      <details>
        <summary>查看完整数据源清单（Markdown 渲染）</summary>
        <div class="prose" style="margin-top:16px">${d.sources.html}</div>
      </details>`;
  }

  const VIEWS = {
    overview: renderOverview,
    report: renderReport,
    projects: renderProjects,
    deepdives: renderDeepDives,
    watchlist: renderWatchlist,
    landscape: renderLandscape,
    methodology: renderMethodology,
    thesis: renderThesis,
    sources: renderSources,
  };

  function eyebrowFor(id) {
    const d = state.data;
    if (id === "overview") return `${d.project.window} · 三年复盘`;
    if (id === "report") return `${d.report.meta.date || ""} · 主报告`;
    if (id === "projects") return `${d.kpis.projects} 个项目 · ${d.kpis.china} 中国 / ${d.kpis.global} 全球`;
    if (id === "deepdives") return `${d.kpis.deep_dives} 个中国项目 · Deep Dive`;
    if (id === "watchlist") return `${d.kpis.watchlist} 个项目 · 事件驱动`;
    if (id === "landscape") return `${d.kpis.trends} 个趋势判断 · ${d.landscape.timeline.length} 个节点`;
    if (id === "methodology") return "选取标准 · 评分 · 证据";
    if (id === "thesis") return `Thesis v${formatVersion((d.thesis.meta || {}).version)}`;
    if (id === "sources") return `Free-only · ${d.sources.core.length} 类来源`;
    return "AI4S 三年复盘";
  }

  function route() {
    if (!state.data) return;
    const raw = location.hash || "#/overview";
    const viewMatch = raw.match(/^#\/?([a-z][a-z-]*)$/);
    let id = viewMatch ? viewMatch[1] : "";
    if (!id || !VIEWS[id]) {
      let anchor = raw.startsWith("#") ? raw.slice(1) : "";
      try {
        anchor = decodeURIComponent(anchor);
      } catch {
        // Keep the raw hash if it is not valid percent-encoding.
      }
      const target = anchor ? document.getElementById(anchor) : null;
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      id = "overview";
      if (raw !== "#/overview" && raw !== "#overview") {
        history.replaceState(null, "", "#/overview");
      }
    }
    state.view = id;
    state.filters = { sector: "all", region: "all", role: "all" };
    $("#view").innerHTML = "";
    VIEWS[id]();
    applyFilters();
    $$("#nav button").forEach((b) =>
      b.classList.toggle("active", b.dataset.view === id)
    );
    const nav = NAV.find((n) => n.id === id);
    $("#pageTitle").textContent = nav ? nav.label : "AI4S 三年复盘";
    $("#pageEyebrow").textContent = eyebrowFor(id);
    window.scrollTo(0, 0);
  }

  function applyFilters() {
    const q = state.search;
    const { sector, region, role } = state.filters;
    const items = $$("[data-filter-item]");
    let visible = 0;
    items.forEach((node) => {
      const ds = node.dataset;
      const matchSector = sector === "all" || (ds.sector || "") === sector;
      const matchRegion = region === "all" || (ds.region || "") === region;
      const matchRole = role === "all" || (ds.role || "") === role;
      const matchQuery = !q || (ds.search || "").includes(q);
      const match = matchSector && matchRegion && matchRole && matchQuery;
      node.hidden = !match;
      if (match) visible += 1;
    });
    $$(".table-wrap").forEach((wrap) => {
      const rows = $$("tbody tr[data-filter-item]", wrap);
      if (rows.length) wrap.hidden = !rows.some((r) => !r.hidden);
    });
    const count = $("#filterCount");
    if (count) count.textContent = items.length ? `${visible} / ${items.length}` : "—";
  }

  function closeDrawer() {
    const drawer = $("#drawer");
    const backdrop = $("#drawerBackdrop");
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    backdrop.hidden = true;
    document.body.style.overflow = "";
  }

  function openProject(name) {
    if (!state.data) return;
    const p = state.data.projects.items.find((x) => x.name === name);
    if (!p) return;
    const drawer = $("#drawer");
    const backdrop = $("#drawerBackdrop");
    drawer.innerHTML = `
      <div class="drawer-head">
        <div>
          <div class="eyebrow">${esc(p.sector)} · ${esc(p.region)} · ${esc(p.type)}</div>
          <h2 class="drawer-title">${esc(p.name)}</h2>
          <div class="must-meta" style="margin-top:8px">
            <span class="pill info">${esc(p.score.toFixed(1))} / 5</span>
            <span class="pill neutral">置信度 ${esc(p.confidence || "—")}</span>
            <span class="tag">${esc(p.role)}</span>
          </div>
        </div>
        <button class="drawer-close" id="drawerClose" type="button">关闭</button>
      </div>
      <div class="drawer-section"><h3>关键事件</h3><p class="small ink-2">${esc(p.key_event)}</p></div>
      <div class="drawer-section"><h3>为什么重要</h3><p class="small ink-2">${esc(p.why)}</p></div>
      <div class="drawer-section two-col">
        <div><h3>关键时点</h3><p class="small ink-2">${esc(p.time)}</p></div>
        <div><h3>角色</h3><p class="small ink-2">${esc(p.role)}</p></div>
      </div>
      <div class="drawer-section"><h3>来源</h3><p class="small ink-2">${p.sources_html || "—"}</p></div>
      <div class="drawer-section"><div class="notice">评分是分析师主观分；详见方法与标准。金额/日期以公开来源为准。</div></div>`;
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    backdrop.hidden = false;
    document.body.style.overflow = "hidden";
    setTimeout(() => $("#drawerClose")?.focus(), 40);
  }

  function renderNav() {
    $("#nav").innerHTML = NAV.map(
      (n) =>
        `<button type="button" data-view="${esc(n.id)}"><span class="nav-icon" aria-hidden="true">${esc(
          n.icon
        )}</span>${esc(n.label)}</button>`
    ).join("");
    $("#nav").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-view]");
      if (btn) location.hash = `#/${btn.dataset.view}`;
    });
  }

  function updateThemeLabel() {
    const explicit = document.documentElement.dataset.theme;
    const isDark =
      explicit === "dark" ||
      (!explicit && window.matchMedia("(prefers-color-scheme: dark)").matches);
    $("#themeToggle").textContent = isDark ? "☀ 浅色" : "☾ 深色";
  }

  function initTheme() {
    const saved = localStorage.getItem("ai4s-theme");
    if (saved === "light" || saved === "dark") {
      document.documentElement.dataset.theme = saved;
    }
    updateThemeLabel();
    $("#themeToggle").addEventListener("click", () => {
      const explicit = document.documentElement.dataset.theme;
      const isDark =
        explicit === "dark" ||
        (!explicit && window.matchMedia("(prefers-color-scheme: dark)").matches);
      const next = isDark ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      localStorage.setItem("ai4s-theme", next);
      updateThemeLabel();
    });
  }

  function bindGlobal() {
    let resizeTimer = 0;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!state.data) return;
        $("#view").innerHTML = "";
        VIEWS[state.view]();
        applyFilters();
      }, 200);
    });
    document.addEventListener("click", (e) => {
      if (e.target.closest("#drawerClose")) {
        closeDrawer();
        return;
      }
      const project = e.target.closest("[data-project]");
      if (project) openProject(project.dataset.project);
    });
    document.addEventListener("change", (e) => {
      const sel = e.target.closest("[data-filter]");
      if (!sel) return;
      state.filters[sel.dataset.filter] = sel.value;
      applyFilters();
    });
    $("#globalSearch").addEventListener("input", (e) => {
      state.search = e.target.value.trim().toLowerCase();
      applyFilters();
    });
    $("#drawerBackdrop").addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeDrawer();
    });
    window.addEventListener("hashchange", route);
  }

  function renderError(err) {
    $("#view").innerHTML = `<section class="card">
      <div class="card-title">数据还没有生成</div>
      <p class="small ink-2" style="margin-top:8px">请在项目根目录运行：</p>
      <pre style="background:var(--surface-2);padding:12px;border-radius:8px;overflow:auto"><code>bash scripts/serve.sh</code></pre>
      <p class="small muted">然后打开 http://localhost:8000 。错误：${esc(err.message || err)}</p>
    </section>`;
  }

  async function init() {
    initTheme();
    try {
      const res = await fetch("data.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.data = await res.json();
    } catch (err) {
      renderError(err);
      return;
    }
    renderNav();
    bindGlobal();
    $("#buildTime").textContent = `生成于 ${state.data.meta.generated_at}`;
    $("#footMeta").textContent = `${state.data.meta.report_file} · ${state.data.meta.projects_file}`;
    route();
  }

  init();
})();
