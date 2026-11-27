/* Small, dependency-free chart layer.
   Forms: horizontal bar (magnitude/identity) and tall segmented bar (part-to-whole).
   Every chart ships a table-view twin; tooltips enhance, never gate. */
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const tooltip = document.getElementById("tooltip");

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[m]));

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function svgEl(tag, attrs = {}) {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  }

  function showTooltip(target, label, value, evt) {
    if (!tooltip) return;
    tooltip.textContent = "";
    const v = el("div", "tt-value", value);
    const l = el("div", "tt-label", label);
    tooltip.append(v, l);
    tooltip.classList.add("show");
    let x;
    let y;
    if (evt && evt.clientX !== undefined) {
      x = evt.clientX;
      y = evt.clientY;
    } else {
      const r = target.getBoundingClientRect();
      x = r.left + r.width / 2;
      y = r.top;
    }
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
  }

  function hideTooltip() {
    if (tooltip) tooltip.classList.remove("show");
  }

  function bindHover(node, label, value) {
    node.addEventListener("pointerenter", (e) => showTooltip(node, label, value, e));
    node.addEventListener("pointermove", (e) => showTooltip(node, label, value, e));
    node.addEventListener("pointerleave", hideTooltip);
    node.addEventListener("focus", () => showTooltip(node, label, value));
    node.addEventListener("blur", hideTooltip);
  }

  function makeTable(columns, rows) {
    const wrap = el("div", "table-wrap");
    const table = el("table", "data");
    const thead = el("thead");
    const tr = el("tr");
    for (const c of columns) {
      const th = el("th", c.numeric ? "num" : "", c.label);
      tr.appendChild(th);
    }
    thead.appendChild(tr);
    table.appendChild(thead);
    const tbody = el("tbody");
    for (const row of rows) {
      const r = el("tr");
      for (const c of columns) {
        const td = el("td", c.numeric ? "num" : "", row[c.key] ?? "");
        r.appendChild(td);
      }
      tbody.appendChild(r);
    }
    table.appendChild(tbody);
    wrap.appendChild(table);
    return wrap;
  }

  function makeLegend(items) {
    const box = el("div", "legend");
    for (const item of items) {
      const span = el("span", "legend-item");
      const sw = el("span", "legend-swatch");
      sw.style.background = `var(--${item.colorClass})`;
      span.append(sw, document.createTextNode(item.label));
      box.appendChild(span);
    }
    return box;
  }

  function makeSegmentedLegend(items, showValue = true) {
    const box = el("div", "segmented-legend");
    for (const item of items) {
      const span = el("span", "legend-item");
      const sw = el("span", "legend-swatch");
      sw.style.background = `var(--${item.colorClass})`;
      const share = item.__share;
      const text = showValue
        ? `${item.label}  ${item.value}${share ? ` · ${share}` : ""}`
        : `${item.label}  ${share || ""}`;
      span.append(sw, document.createTextNode(text));
      box.appendChild(span);
    }
    return box;
  }

  function roundedRightPath(x, y, w, h, r) {
    const rr = Math.min(r, w, h / 2);
    return `M${x},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h - rr} Q${x + w},${y + h} ${x + w - rr},${y + h} H${x} Z`;
  }

  function barChart(container, cfg) {
    if (!container) return;
    const data = (cfg.data || []).filter((d) => Number.isFinite(Number(d.value)));
    const title = esc(cfg.title || "");
    const subtitle = esc(cfg.subtitle || "");
    const fig = document.createElement("figure");
    fig.className = "chart-card card";
    fig.innerHTML = `
      <div class="chart-head">
        <div>
          <div class="chart-title">${title}</div>
          <div class="chart-sub">${subtitle}</div>
        </div>
        <button class="chart-toggle" type="button" aria-expanded="false">表格</button>
      </div>
      <div class="chart-body"></div>`;
    container.appendChild(fig);
    const body = fig.querySelector(".chart-body");
    const toggle = fig.querySelector(".chart-toggle");

    if (!data.length || data.every((d) => Number(d.value) === 0)) {
      body.appendChild(el("div", "empty", "暂无数据"));
      toggle.hidden = true;
      return;
    }

    const width = Math.max(300, Math.min(680, container.clientWidth || 680));
    const compact = width < 480;
    const labelWidth = compact ? 92 : 150;
    const rightPad = compact ? 42 : 64;
    const top = 8;
    const barH = compact ? 18 : 20;
    const gap = compact ? 12 : 14;
    const height = top + data.length * (barH + gap) + 8;
    const plotW = width - labelWidth - rightPad;
    const maxValue = cfg.maxValue || Math.max(...data.map((d) => Number(d.value)), 1) * 1.15;
    const fmt = cfg.valueFormat || ((v) => String(v));

    const svg = svgEl("svg", {
      class: "chart-svg",
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label": cfg.title || "bar chart",
    });

    for (let i = 0; i <= 4; i++) {
      const x = labelWidth + (plotW * i) / 4;
      const line = svgEl("line", {
        x1: x,
        y1: top - 2,
        x2: x,
        y2: height - 6,
        class: "grid-line",
      });
      svg.appendChild(line);
    }
    svg.appendChild(
      svgEl("line", {
        x1: labelWidth,
        y1: top - 2,
        x2: labelWidth,
        y2: height - 6,
        class: "baseline",
      })
    );

    data.forEach((d, i) => {
      const value = Number(d.value);
      const y = top + i * (barH + gap);
      const barW = Math.max(2, (value / maxValue) * plotW);
      const g = svgEl("g", {
        class: "bar-row",
        tabindex: "0",
        role: "img",
        "aria-label": `${d.label}: ${fmt(value)}`,
      });

      const hit = svgEl("rect", {
        x: 0,
        y: y - gap / 2,
        width: width,
        height: barH + gap,
        class: "hit",
        rx: 4,
      });
      g.appendChild(hit);

      const bar = svgEl("path", {
        d: roundedRightPath(labelWidth, y, barW, barH, 4),
        class: `bar ${d.colorClass || "series-1"}`,
      });
      g.appendChild(bar);

      const label = svgEl("text", {
        x: labelWidth - 10,
        y: y + barH * 0.72,
        class: "axis-label",
        "text-anchor": "end",
      });
      label.textContent = d.label;
      g.appendChild(label);

      const valueText = svgEl("text", {
        x: labelWidth + barW + 8,
        y: y + barH * 0.72,
        class: "value-label",
        "text-anchor": "start",
      });
      valueText.textContent = fmt(value);
      g.appendChild(valueText);

      bindHover(g, d.label, fmt(value));
      svg.appendChild(g);
    });

    body.appendChild(svg);
    if (cfg.legend && cfg.legend.length) body.appendChild(makeLegend(cfg.legend));

    const tableWrap = el("div", "chart-table is-hidden");
    const columns = cfg.tableColumns || [
      { key: "label", label: "类别" },
      { key: "value", label: "数值", numeric: true },
    ];
    tableWrap.appendChild(makeTable(columns, data));
    body.appendChild(tableWrap);

    toggle.addEventListener("click", () => {
      const hidden = tableWrap.classList.toggle("is-hidden");
      toggle.textContent = hidden ? "表格" : "图表";
      toggle.setAttribute("aria-expanded", String(!hidden));
    });
  }

  function segmentedBar(container, cfg) {
    if (!container) return;
    const segments = (cfg.segments || []).filter((d) => Number(d.value) > 0);
    const total = cfg.total || segments.reduce((s, d) => s + Number(d.value), 0);
    const fig = document.createElement("figure");
    fig.className = "chart-card card";
    fig.innerHTML = `
      <div class="chart-head">
        <div>
          <div class="chart-title">${esc(cfg.title || "")}</div>
          <div class="chart-sub">${esc(cfg.subtitle || "")}</div>
        </div>
        <button class="chart-toggle" type="button" aria-expanded="false">表格</button>
      </div>
      <div class="chart-body"></div>`;
    container.appendChild(fig);
    const body = fig.querySelector(".chart-body");
    const toggle = fig.querySelector(".chart-toggle");

    if (!segments.length || total <= 0) {
      body.appendChild(el("div", "empty", "暂无数据"));
      toggle.hidden = true;
      return;
    }

    const bar = el("div", "segmented-bar");
    bar.setAttribute("role", "img");
    bar.setAttribute("aria-label", cfg.title || "segmented bar");
    const legendItems = [];

    for (const seg of segments) {
      const value = Number(seg.value);
      const share = value / total;
      const pct = `${Math.round(share * 100)}%`;
      const node = el("div", `segmented-seg ${seg.colorClass || "seg-1"}`);
      node.style.flex = `${value} 1 0`;
      node.tabIndex = 0;
      node.setAttribute("role", "img");
      node.setAttribute("aria-label", `${seg.label}: ${value} (${pct})`);
      if (share >= 0.18 && seg.colorClass !== "seg-3") {
        node.appendChild(document.createTextNode(`${seg.label} ${pct}`));
      }
      bindHover(node, seg.label, `${value} · ${pct}`);
      bar.appendChild(node);
      legendItems.push({ ...seg, __share: pct });
    }
    body.appendChild(bar);
    body.appendChild(makeSegmentedLegend(legendItems, cfg.showValues !== false));

    const tableWrap = el("div", "chart-table is-hidden");
    const rows = segments.map((s) => ({
      label: s.label,
      value: s.value,
      share: `${Math.round((Number(s.value) / total) * 100)}%`,
    }));
    tableWrap.appendChild(
      makeTable(
        [
          { key: "label", label: "类别" },
          { key: "value", label: "数量", numeric: true },
          { key: "share", label: "占比", numeric: true },
        ],
        rows
      )
    );
    body.appendChild(tableWrap);

    toggle.addEventListener("click", () => {
      const hidden = tableWrap.classList.toggle("is-hidden");
      toggle.textContent = hidden ? "表格" : "图表";
      toggle.setAttribute("aria-expanded", String(!hidden));
    });
  }

  function dotPlot(container, cfg) {
    if (!container) return;
    const data = (cfg.data || []).filter(
      (d) => Number.isFinite(Number(d.x)) && Number.isFinite(Number(d.y))
    );
    const yCats = cfg.yCategories || [];
    const fig = document.createElement("figure");
    fig.className = "chart-card card";
    fig.innerHTML = `
      <div class="chart-head">
        <div>
          <div class="chart-title">${esc(cfg.title || "")}</div>
          <div class="chart-sub">${esc(cfg.subtitle || "")}</div>
        </div>
        <button class="chart-toggle" type="button" aria-expanded="false">表格</button>
      </div>
      <div class="chart-body"></div>`;
    container.appendChild(fig);
    const body = fig.querySelector(".chart-body");
    const toggle = fig.querySelector(".chart-toggle");

    if (!data.length || !yCats.length) {
      body.appendChild(el("div", "empty", "暂无数据"));
      toggle.hidden = true;
      return;
    }

    const width = Math.max(320, Math.min(680, container.clientWidth || 680));
    const compact = width < 480;
    const labelWidth = compact ? 74 : 96;
    const rightPad = compact ? 22 : 30;
    const topPad = 12;
    const rowH = compact ? 58 : 64;
    const bottomPad = 30;
    const plotW = width - labelWidth - rightPad;
    const height = topPad + yCats.length * rowH + bottomPad;
    const xValues = data.map((d) => Number(d.x));
    const xMin = cfg.xMin ?? Math.min(...xValues) - 0.1;
    const xMax = cfg.xMax ?? Math.max(...xValues) + 0.1;
    const xFormat = cfg.xFormat || ((value) => String(value));
    const xToPx = (value) =>
      labelWidth + ((Number(value) - xMin) / (xMax - xMin || 1)) * plotW;

    const svg = svgEl("svg", {
      class: "chart-svg",
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label": cfg.title || "dot plot",
    });

    for (let i = 0; i <= 4; i++) {
      const x = labelWidth + (plotW * i) / 4;
      svg.appendChild(
        svgEl("line", {
          x1: x,
          y1: topPad - 2,
          x2: x,
          y2: height - bottomPad + 2,
          class: "grid-line",
        })
      );
      const tick = svgEl("text", {
        x,
        y: height - 8,
        class: "axis-label",
        "text-anchor": "middle",
      });
      tick.textContent = xFormat(xMin + ((xMax - xMin) * i) / 4);
      svg.appendChild(tick);
    }

    yCats.forEach((cat, i) => {
      const y = topPad + i * rowH;
      const label = svgEl("text", {
        x: labelWidth - 10,
        y: y + rowH / 2 + 4,
        class: "axis-label",
        "text-anchor": "end",
      });
      label.textContent = cat.label;
      svg.appendChild(label);
      svg.appendChild(
        svgEl("line", {
          x1: labelWidth,
          y1: y,
          x2: width - rightPad,
          y2: y,
          class: "grid-line",
        })
      );
    });

    data.forEach((d) => {
      const yIndex = yCats.findIndex((cat) => Number(cat.value) === Number(d.y));
      if (yIndex < 0) return;
      const x = xToPx(d.x);
      const y = topPad + yIndex * rowH + rowH / 2;
      const g = svgEl("g", {
        class: "dot-row",
        tabindex: "0",
        role: "img",
        "aria-label": `${d.label}: ${d.x} ${cfg.xLabel || ""}${d.meta ? `, ${d.meta}` : ""}`,
      });
      g.appendChild(
        svgEl("circle", { cx: x, cy: y, r: 14, class: "hit", fill: "transparent" })
      );
      g.appendChild(
        svgEl("circle", {
          cx: x,
          cy: y,
          r: 6,
          class: `dot ${d.colorClass || "series-1"}`,
          stroke: "var(--surface)",
          "stroke-width": "2",
        })
      );
      const name = svgEl("text", {
        x,
        y: y - 11,
        class: "dot-label",
        "text-anchor": "middle",
      });
      name.textContent = d.label;
      g.appendChild(name);
      bindHover(g, d.label, `${d.x} · ${d.meta || ""}`);
      svg.appendChild(g);
    });

    body.appendChild(svg);
    if (cfg.legend && cfg.legend.length) body.appendChild(makeLegend(cfg.legend));

    const tableWrap = el("div", "chart-table is-hidden");
    tableWrap.appendChild(
      makeTable(
        cfg.tableColumns || [
          { key: "label", label: "项目" },
          { key: "x", label: cfg.xLabel || "评分", numeric: true },
          { key: "meta", label: "备注" },
        ],
        data
      )
    );
    body.appendChild(tableWrap);

    toggle.addEventListener("click", () => {
      const hidden = tableWrap.classList.toggle("is-hidden");
      toggle.textContent = hidden ? "表格" : "图表";
      toggle.setAttribute("aria-expanded", String(!hidden));
    });
  }

  window.Charts = { barChart, segmentedBar, dotPlot };
})();
