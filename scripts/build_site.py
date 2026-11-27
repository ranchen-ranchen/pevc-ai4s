#!/usr/bin/env python3
"""Build the AI4S 3-year retrospective site from Markdown.

Reads only project Markdown (reports/, docs/) and writes site/data.json.
Never reads .env or any secret material.
"""
from __future__ import annotations

import datetime as dt
import html
import json
import re
import sys
from pathlib import Path
from typing import Any

import markdown
import yaml
from markdown.extensions.toc import slugify_unicode

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
SITE.mkdir(exist_ok=True)


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def split_frontmatter(text: str) -> tuple[dict[str, Any], str]:
    if text.startswith("---"):
        parts = text.split("---", 2)
        if len(parts) >= 3:
            meta = yaml.safe_load(parts[1]) or {}
            return meta, parts[2].lstrip("\n")
    return {}, text


DOC_ROUTES = {
    "METHODOLOGY.md": "#/methodology",
    "PROJECTS_3Y.md": "#/projects",
    "LANDSCAPE_3Y.md": "#/landscape",
    "THESIS_3Y.md": "#/thesis",
    "DATA_SOURCES.md": "#/sources",
    "WATCHLIST_3Y.md": "#/watchlist",
}


def rewrite_site_links(html_text: str) -> str:
    """Map repository-relative doc links to SPA routes when rendered in the site."""

    def docs_repl(match: re.Match[str]) -> str:
        target = DOC_ROUTES.get(match.group(1))
        return f'href="{target}"' if target else match.group(0)

    html_text = re.sub(r'href="\.\./docs/([^"]+\.md)"', docs_repl, html_text)
    html_text = re.sub(r'href="\.\./memos/[^"]+"', 'href="#/deepdives"', html_text)
    return html_text


def render_md(text: str) -> tuple[str, list[dict[str, Any]]]:
    md = markdown.Markdown(
        extensions=["tables", "fenced_code", "toc", "sane_lists", "attr_list"],
        extension_configs={"toc": {"slugify": slugify_unicode}},
    )
    out = md.convert(text)
    out = re.sub(r"<li>\[ \] ", '<li><input type="checkbox" disabled> ', out)
    out = re.sub(
        r"<li>\[[xX]\] ", '<li><input type="checkbox" checked disabled> ', out
    )
    return rewrite_site_links(out), md.toc_tokens


def inline(text: str) -> str:
    """Render a small, trusted subset of inline Markdown as HTML."""
    if not text:
        return ""
    text = text.strip()
    links: list[tuple[str, str]] = []

    def stash(m: re.Match[str]) -> str:
        links.append((m.group(1), m.group(2)))
        return f"\x00{len(links) - 1}\x00"

    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", stash, text)
    text = html.escape(text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)
    for i, (label, url) in enumerate(links):
        label_html = html.escape(label)
        url_html = html.escape(url, quote=True)
        text = text.replace(
            f"\x00{i}\x00",
            f'<a href="{url_html}" target="_blank" rel="noopener">{label_html}</a>',
        )
    return text


def plain(text: str) -> str:
    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r"\1", text or "")
    text = re.sub(r"[*`]", "", text)
    return re.sub(r"\s+", " ", text).strip()


NUMBERING_RE = re.compile(
    r"^(?:[一二三四五六七八九十百]+、|\d+(?:\.\d+)+\s+|\d+[.、]\s*)"
)


def heading_of(part: str) -> str:
    lines = part.splitlines()
    return lines[0].strip() if lines else ""


def norm_heading(text: str) -> str:
    return NUMBERING_RE.sub("", (text or "").strip()).strip()


def section(body: str, prefix: str) -> str:
    target = norm_heading(prefix)
    for part in re.split(r"(?m)^## ", body):
        heading = heading_of(part)
        if heading.startswith(prefix) or norm_heading(heading).startswith(target):
            return part
    return ""


def subsection(body: str, prefix: str) -> str:
    target = norm_heading(prefix)
    for part in re.split(r"(?m)^### ", body):
        heading = heading_of(part)
        if heading.startswith(prefix) or norm_heading(heading).startswith(target):
            return part
    return ""


def section_content(sec: str) -> str:
    lines = sec.splitlines()
    return "\n".join(lines[1:]) if lines else sec


def table_rows(body: str) -> list[list[str]]:
    rows: list[list[str]] = []
    started = False
    for line in body.splitlines():
        stripped = line.strip()
        if stripped.startswith("|"):
            started = True
            if re.match(r"^\|?\s*:?-{3,}", stripped):
                continue
            line = stripped.replace(r"\|", "\x01")
            cells = [
                c.strip().replace("\x01", "|")
                for c in line.strip().strip("|").split("|")
            ]
            rows.append(cells)
        elif started:
            break
    return rows


def table_dicts(body: str) -> list[dict[str, str]]:
    rows = table_rows(body)
    if len(rows) < 2:
        return []
    header = rows[0]
    out: list[dict[str, str]] = []
    for row in rows[1:]:
        if len(row) < len(header):
            row += [""] * (len(header) - len(row))
        out.append(dict(zip(header, row[: len(header)])))
    return out


def bullets(body: str) -> list[str]:
    out: list[str] = []
    for line in body.splitlines():
        m = re.match(r"^\s*[-*]\s+(.+)", line)
        if m and not m.group(1).startswith("["):
            out.append(plain(m.group(1)))
    return out


def numbered(body: str) -> list[str]:
    out: list[str] = []
    for line in body.splitlines():
        m = re.match(r"^\s*\d+\.\s+(.+)", line)
        if m:
            out.append(plain(m.group(1)))
    return out


def meta_value(value: Any) -> Any:
    if isinstance(value, (dt.date, dt.datetime)):
        return value.isoformat()
    if isinstance(value, dict):
        return {k: meta_value(v) for k, v in value.items()}
    if isinstance(value, list):
        return [meta_value(v) for v in value]
    return value


def float_value(value: str, default: float = 0.0) -> float:
    try:
        return float((value or "").strip())
    except ValueError:
        return default


def parse_doc(path: Path) -> dict[str, Any]:
    meta, body = split_frontmatter(read(path))
    html_body, toc = render_md(body)
    return {"meta": meta_value(meta), "html": html_body, "toc": toc}


def parse_report(path: Path) -> dict[str, Any]:
    meta, body = split_frontmatter(read(path))
    html_body, toc = render_md(body)
    key_findings = meta.get("key_findings") or []
    if not isinstance(key_findings, list):
        key_findings = [str(key_findings)]
    return {
        "meta": meta_value(meta),
        "key_findings": [plain(str(item)) for item in key_findings],
        "html": html_body,
        "toc": toc,
    }


def role_group(role: str) -> str:
    value = role or ""
    if "新资本" in value:
        return "新资本锚点"
    if "基础设施" in value:
        return "基础设施"
    if "机构" in value:
        return "机构/生态"
    if "可投" in value:
        return "可投/跟踪"
    if "锚点" in value:
        return "锚点"
    return value or "其他"


def parse_projects(path: Path) -> dict[str, Any]:
    meta, body = split_frontmatter(read(path))
    rows = table_dicts(section(body, "30 个关键项目"))
    items: list[dict[str, Any]] = []
    for row in rows:
        name = plain(row.get("项目", ""))
        if not name:
            continue
        score = float_value(row.get("评分", ""))
        role = plain(row.get("角色", ""))
        items.append(
            {
                "id": plain(row.get("#", "")),
                "name": name,
                "type": plain(row.get("类型", "")),
                "sector": plain(row.get("子方向", "")),
                "region": plain(row.get("地域", "")),
                "time": plain(row.get("关键时点", "")),
                "role": role,
                "role_group": role_group(role),
                "key_event": plain(row.get("关键事件", "")),
                "why": plain(row.get("为什么重要", "")),
                "score": score,
                "confidence": plain(row.get("置信度", "")),
                "sources_html": inline(row.get("来源", "")),
                "sources_text": plain(row.get("来源", "")),
            }
        )
    milestones = []
    for row in table_dicts(section(body, "技术里程碑")):
        milestones.append(
            {
                "time": plain(row.get("时间", "")),
                "name": plain(row.get("里程碑", "")),
                "org": plain(row.get("机构", "")),
                "sector": plain(row.get("子方向", "")),
                "why": plain(row.get("为什么重要", "")),
                "sources_html": inline(row.get("来源", "")),
            }
        )

    china = sum(1 for item in items if "中国" in item["region"])
    global_count = sum(1 for item in items if "全球" in item["region"])
    sector_counts: dict[str, int] = {}
    role_counts: dict[str, int] = {}
    for item in items:
        sector_counts[item["sector"]] = sector_counts.get(item["sector"], 0) + 1
        role_counts[item["role_group"]] = role_counts.get(item["role_group"], 0) + 1
    top = sorted(items, key=lambda item: item["score"], reverse=True)[:10]
    score_bins = []
    for low, high, label in [
        (3.8, 4.0, "3.8–3.9"),
        (4.0, 4.2, "4.0–4.1"),
        (4.2, 4.4, "4.2–4.3"),
        (4.4, 4.6, "4.4–4.5"),
        (4.6, 5.0, "4.6–4.8"),
    ]:
        score_bins.append(
            {
                "label": label,
                "value": sum(1 for item in items if low <= item["score"] < high),
            }
        )
    matrix = []
    for sector in ("Bio", "Materials", "Cross"):
        matrix.append(
            {
                "sector": sector,
                "china": sum(
                    1
                    for item in items
                    if item["sector"] == sector and "中国" in item["region"]
                ),
                "global": sum(
                    1
                    for item in items
                    if item["sector"] == sector and "全球" in item["region"]
                ),
            }
        )
    html_body, toc = render_md(body)
    return {
        "meta": meta_value(meta),
        "items": items,
        "milestones": milestones,
        "counts": {
            "total": len(items),
            "china": china,
            "global": global_count,
            "sectors": sector_counts,
            "roles": role_counts,
        },
        "top": top,
        "score_bins": score_bins,
        "matrix": matrix,
        "html": html_body,
        "toc": toc,
    }


def parse_methodology(path: Path) -> dict[str, Any]:
    meta, body = split_frontmatter(read(path))
    html_body, toc = render_md(body)
    return {
        "meta": meta_value(meta),
        "gates": table_dicts(section(body, "入选门槛")),
        "weights": table_dicts(section(body, "评分标准")),
        "roles": table_dicts(section(body, "角色分类")),
        "evidence": table_dicts(section(body, "证据分级")),
        "html": html_body,
        "toc": toc,
    }


def parse_landscape(path: Path) -> dict[str, Any]:
    meta, body = split_frontmatter(read(path))
    html_body, toc = render_md(body)
    capital_split = []
    for row in table_dicts(
        subsection(section(body, "资本格局"), "资本集中度")
    ):
        label = plain(row.get("分组", ""))
        raw = row.get("占比", "").replace("%", "").strip()
        if not label or not raw:
            continue
        capital_split.append(
            {
                "label": label,
                "value": float_value(raw),
                "note": plain(row.get("说明", "")),
            }
        )
    return {
        "meta": meta_value(meta),
        "timeline": table_dicts(section(body, "三年时间线")),
        "trends": table_dicts(section(body, "十个趋势判断")),
        "china_global": table_dicts(section(body, "中国 vs 全球")),
        "capital_split": capital_split,
        "html": html_body,
        "toc": toc,
    }


def parse_thesis(path: Path) -> dict[str, Any]:
    meta, body = split_frontmatter(read(path))
    html_body, toc = render_md(body)
    total = ""
    for line in section_content(section(body, "总论点")).splitlines():
        if line.strip() and not line.strip().startswith(("#", "|", "-")):
            total = plain(line)
            break
    return {
        "meta": meta_value(meta),
        "total_thesis": total,
        "fund_params": table_dicts(section(body, "模拟基金参数")),
        "html": html_body,
        "toc": toc,
    }


def parse_sources(path: Path) -> dict[str, Any]:
    meta, body = split_frontmatter(read(path))
    html_body, toc = render_md(body)
    return {
        "meta": meta_value(meta),
        "core": table_dicts(section(body, "核心来源")),
        "html": html_body,
        "toc": toc,
    }


def parse_deep_dives(memos_dir: Path) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    for path in sorted(memos_dir.glob("*.md")):
        meta, body = split_frontmatter(read(path))
        if meta.get("type") != "deep-dive":
            continue
        html_body, toc = render_md(body)
        one_liner = ""
        for line in section_content(section(body, "一句话结论")).splitlines():
            if line.strip():
                one_liner = plain(line)
                break
        items.append(
            {
                "file": str(path.relative_to(ROOT)),
                "meta": meta_value(meta),
                "company": str(meta.get("company") or meta.get("title") or path.stem),
                "sector": str(meta.get("sector") or ""),
                "region": str(meta.get("region") or ""),
                "stage": str(meta.get("stage") or ""),
                "verdict": str(meta.get("verdict") or ""),
                "confidence": str(meta.get("confidence") or ""),
                "check_fit": str(meta.get("check_fit") or ""),
                "status": str(meta.get("status") or ""),
                "one_liner": one_liner,
                "html": html_body,
                "toc": toc,
            }
        )
    return items


def parse_watchlist(path: Path) -> dict[str, Any]:
    meta, body = split_frontmatter(read(path))
    items = []
    for row in table_dicts(section(body, "Watchlist")):
        items.append(
            {
                "id": plain(row.get("#", "")),
                "name": plain(row.get("项目", "")),
                "role": plain(row.get("类型/角色", "")),
                "why": plain(row.get("为什么关注", "")),
                "signal": plain(row.get("关键观察信号", "")),
                "next": plain(row.get("下一次动作", "")),
                "sources_html": inline(row.get("来源", "")),
            }
        )
    html_body, toc = render_md(body)
    return {
        "meta": meta_value(meta),
        "items": items,
        "html": html_body,
        "toc": toc,
    }


def validate_projects(projects: dict[str, Any], path: Path) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    items = projects.get("items", [])
    if len(items) < 20:
        errors.append(f"项目数 {len(items)} < 20，清单不完整")
    if len(items) != 30:
        warnings.append(f"项目数 {len(items)}（当前版本目标 30）")
    names = set()
    for item in items:
        label = item.get("name") or "?"
        if not item.get("name"):
            errors.append("存在空项目名")
        if item.get("name") in names:
            errors.append(f"项目重复：{item['name']}")
        names.add(item.get("name"))
        if item.get("sector") not in {"Bio", "Materials", "Cross"}:
            errors.append(f"{label}: 子方向必须是 Bio/Materials/Cross")
        if not item.get("region"):
            errors.append(f"{label}: 地域为空")
        if not item.get("role"):
            errors.append(f"{label}: 角色为空")
        if not item.get("key_event"):
            errors.append(f"{label}: 关键事件为空")
        if not item.get("why"):
            errors.append(f"{label}: 为什么重要为空")
        if not 0 < item.get("score", 0) <= 5:
            errors.append(f"{label}: 评分必须在 0-5")
        if not item.get("sources_html"):
            warnings.append(f"{label}: 来源为空")
    if len(projects.get("milestones", [])) < 5:
        errors.append("技术里程碑少于 5 个")
    return errors, warnings


def validate_landscape(landscape: dict[str, Any], path: Path) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    if len(landscape.get("trends", [])) < 5:
        errors.append("趋势判断少于 5 条")
    if len(landscape.get("timeline", [])) < 8:
        warnings.append("时间线少于 8 条")
    return errors, warnings


def validate_methodology(method: dict[str, Any], path: Path) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    if not method.get("gates"):
        errors.append("入选门槛表为空")
    if not method.get("weights"):
        errors.append("评分标准表为空")
    if len(method.get("roles", [])) < 3:
        warnings.append("角色分类少于 3 类")
    return errors, warnings


def validate_report(report: dict[str, Any], path: Path) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    if not report.get("key_findings"):
        errors.append("key_findings 为空")
    if not report.get("html"):
        errors.append("报告正文为空")
    return errors, warnings


def validate_thesis(thesis: dict[str, Any], path: Path) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    if not thesis.get("total_thesis"):
        errors.append("总论点为空")
    if not thesis.get("html"):
        errors.append("Thesis 正文为空")
    return errors, warnings


def validate_sources(sources: dict[str, Any], path: Path) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    if not sources.get("core"):
        errors.append("核心来源表为空")
    return errors, warnings


def validate_deep_dives(items: list[dict[str, Any]], path: Path) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    if len(items) < 5:
        errors.append(f"deep dive 只有 {len(items)} 份，目标 5 份")
    for item in items:
        label = item.get("company") or "?"
        if not item.get("one_liner"):
            errors.append(f"{label}: 一句话结论为空")
        if not item.get("verdict"):
            warnings.append(f"{label}: verdict 为空")
        if not item.get("html"):
            errors.append(f"{label}: 正文为空")
    return errors, warnings


def validate_watchlist(watchlist: dict[str, Any], path: Path) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    items = watchlist.get("items", [])
    if len(items) < 10:
        errors.append(f"watchlist 只有 {len(items)} 个项目，目标 10 个")
    for item in items:
        label = item.get("name") or "?"
        if not item.get("name"):
            errors.append("watchlist 存在空项目名")
        if not item.get("signal"):
            warnings.append(f"{label}: 观察信号为空")
    return errors, warnings


def report_validation(
    name: str, path: Path, result: tuple[list[str], list[str]]
) -> int:
    errors, warnings = result
    for warning in warnings:
        print(f"WARN [{name}] {path}: {warning}")
    for error in errors:
        print(f"ERROR [{name}] {path}: {error}")
    return len(errors)


def enrich_deep_dives(
    deep_dives: list[dict[str, Any]], projects: dict[str, Any]
) -> None:
    items = projects.get("items", [])
    for dive in deep_dives:
        company = dive.get("company", "")
        match = next(
            (
                item
                for item in items
                if item["name"] in company or company in item["name"]
            ),
            None,
        )
        if match:
            dive["score"] = match["score"]
            dive["project_role"] = match["role"]
            dive["project_id"] = match["id"]
        else:
            dive["score"] = 0
            dive["project_role"] = ""
            dive["project_id"] = ""
        fit = dive.get("check_fit", "")
        if "边缘" in fit:
            dive["fit_value"], dive["fit_label"] = 1, "边缘"
        elif "条件" in fit:
            dive["fit_value"], dive["fit_label"] = 2, "条件匹配"
        elif "匹配" in fit:
            dive["fit_value"], dive["fit_label"] = 3, "匹配"
        else:
            dive["fit_value"], dive["fit_label"] = 0, "未评估"


def main() -> None:
    report_files = sorted(
        path
        for path in (ROOT / "reports").glob("*.md")
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}.*\.md", path.name)
    )
    if not report_files:
        sys.exit("ERROR: reports/ 下没有 YYYY-MM-DD*.md 主报告")
    report_path = report_files[-1]
    projects_path = ROOT / "docs" / "PROJECTS_3Y.md"
    methodology_path = ROOT / "docs" / "METHODOLOGY.md"
    landscape_path = ROOT / "docs" / "LANDSCAPE_3Y.md"
    thesis_path = ROOT / "docs" / "THESIS_3Y.md"
    sources_path = ROOT / "docs" / "DATA_SOURCES.md"
    watchlist_path = ROOT / "docs" / "WATCHLIST_3Y.md"

    report = parse_report(report_path)
    projects = parse_projects(projects_path)
    methodology = parse_methodology(methodology_path)
    landscape = parse_landscape(landscape_path)
    thesis = parse_thesis(thesis_path)
    sources = parse_sources(sources_path)
    deep_dives = parse_deep_dives(ROOT / "memos")
    enrich_deep_dives(deep_dives, projects)
    watchlist = parse_watchlist(watchlist_path)

    errors = 0
    errors += report_validation("report", report_path, validate_report(report, report_path))
    errors += report_validation(
        "projects", projects_path, validate_projects(projects, projects_path)
    )
    errors += report_validation(
        "methodology", methodology_path, validate_methodology(methodology, methodology_path)
    )
    errors += report_validation(
        "landscape", landscape_path, validate_landscape(landscape, landscape_path)
    )
    errors += report_validation(
        "thesis", thesis_path, validate_thesis(thesis, thesis_path)
    )
    errors += report_validation(
        "sources", sources_path, validate_sources(sources, sources_path)
    )
    errors += report_validation(
        "deep-dives", ROOT / "memos", validate_deep_dives(deep_dives, ROOT / "memos")
    )
    errors += report_validation(
        "watchlist", watchlist_path, validate_watchlist(watchlist, watchlist_path)
    )
    if errors:
        sys.exit(f"ERROR: {errors} 个构建校验失败，未写入 site/data.json")

    trend_count = len(landscape.get("trends", []))
    data = {
        "project": {
            "name": "AI4S 三年复盘",
            "tagline": "2023-11 — 2026-11 · 项目、格局与趋势",
            "window": report["meta"].get("window", "2023-11-01 — 2026-11-27"),
            "status": "本地研究 · 公开免费信息",
        },
        "kpis": {
            "projects": projects["counts"]["total"],
            "china": projects["counts"]["china"],
            "global": projects["counts"]["global"],
            "milestones": len(projects["milestones"]),
            "trends": trend_count,
            "top_score": projects["top"][0]["score"] if projects["top"] else 0,
            "deep_dives": len(deep_dives),
            "watchlist": len(watchlist["items"]),
        },
        "report": report,
        "methodology": methodology,
        "projects": projects,
        "deep_dives": deep_dives,
        "watchlist": watchlist,
        "landscape": landscape,
        "thesis": thesis,
        "sources": sources,
        "meta": {
            "generated_at": dt.datetime.now().strftime("%Y-%m-%d %H:%M"),
            "report_file": str(report_path.relative_to(ROOT)),
            "projects_file": str(projects_path.relative_to(ROOT)),
        },
    }
    (SITE / "data.json").write_text(
        json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"wrote {SITE / 'data.json'}")
    print(
        f"report={report_path.name} projects={projects['counts']['total']} "
        f"china={projects['counts']['china']} global={projects['counts']['global']} "
        f"milestones={len(projects['milestones'])} trends={trend_count} "
        f"deep_dives={len(deep_dives)} watchlist={len(watchlist['items'])}"
    )


if __name__ == "__main__":
    main()
