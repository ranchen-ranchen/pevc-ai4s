from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import build_site  # noqa: E402


def flatten_toc(tokens):
    for token in tokens:
        yield token
        yield from flatten_toc(token.get("children", []))


def test_report_has_key_findings():
    report = build_site.parse_report(
        ROOT / "reports" / "2026-11-27-ai4s-3y-retrospective.md"
    )
    assert len(report["key_findings"]) >= 5
    assert report["html"]
    assert report["meta"]["window"] == "2023-11-01 — 2026-11-27"
    assert 'href="#/methodology"' in report["html"]


def test_projects_are_complete():
    projects = build_site.parse_projects(ROOT / "docs" / "PROJECTS_3Y.md")
    counts = projects["counts"]

    assert counts["total"] == 30
    assert counts["china"] == 15
    assert counts["global"] == 15
    assert counts["sectors"] == {"Bio": 13, "Materials": 9, "Cross": 8}
    assert len(projects["milestones"]) == 8
    assert projects["top"][0]["name"] == "Isomorphic Labs"
    assert projects["top"][0]["score"] == 4.8
    assert projects["items"][0]["sources_html"].startswith("<a ")
    assert sum(bin["value"] for bin in projects["score_bins"]) == 30
    assert sum(row["china"] for row in projects["matrix"]) == 15
    assert sum(row["global"] for row in projects["matrix"]) == 15

    errors, warnings = build_site.validate_projects(
        projects, ROOT / "docs" / "PROJECTS_3Y.md"
    )
    assert errors == []
    assert warnings == []


def test_projects_validation_rejects_bad_rows():
    projects = build_site.parse_projects(ROOT / "docs" / "PROJECTS_3Y.md")
    projects["items"] = projects["items"][:5]
    projects["items"][0]["sector"] = "Other"
    errors, _ = build_site.validate_projects(
        projects, ROOT / "docs" / "PROJECTS_3Y.md"
    )
    assert any("项目数" in error for error in errors)
    assert any("子方向" in error for error in errors)


def test_methodology_is_complete():
    method = build_site.parse_methodology(ROOT / "docs" / "METHODOLOGY.md")
    assert len(method["gates"]) == 5
    assert len(method["weights"]) == 5
    assert method["roles"]
    assert method["evidence"]
    errors, _ = build_site.validate_methodology(
        method, ROOT / "docs" / "METHODOLOGY.md"
    )
    assert errors == []


def test_landscape_has_trends_and_timeline():
    landscape = build_site.parse_landscape(ROOT / "docs" / "LANDSCAPE_3Y.md")
    assert len(landscape["trends"]) == 10
    assert len(landscape["timeline"]) >= 8
    assert len(landscape["china_global"]) == 7
    assert len(landscape["capital_split"]) == 3
    assert sum(row["value"] for row in landscape["capital_split"]) == 100
    errors, _ = build_site.validate_landscape(
        landscape, ROOT / "docs" / "LANDSCAPE_3Y.md"
    )
    assert errors == []


def test_thesis_and_unicode_toc():
    thesis = build_site.parse_thesis(ROOT / "docs" / "THESIS_3Y.md")
    assert "专有数据" in thesis["total_thesis"]
    ids = [token["id"] for token in flatten_toc(thesis["toc"])]
    assert any("总论点" in toc_id for toc_id in ids)
    assert 'id="1-总论点"' in thesis["html"]
    errors, _ = build_site.validate_thesis(thesis, ROOT / "docs" / "THESIS_3Y.md")
    assert errors == []


def test_sources_are_present():
    sources = build_site.parse_sources(ROOT / "docs" / "DATA_SOURCES.md")
    assert len(sources["core"]) >= 10
    assert sources["html"]
    errors, _ = build_site.validate_sources(sources, ROOT / "docs" / "DATA_SOURCES.md")
    assert errors == []


def test_deep_dives_are_complete():
    deep_dives = build_site.parse_deep_dives(ROOT / "memos")
    projects = build_site.parse_projects(ROOT / "docs" / "PROJECTS_3Y.md")
    build_site.enrich_deep_dives(deep_dives, projects)
    assert len(deep_dives) == 5
    assert {item["company"] for item in deep_dives} == {
        "无界进化 INFevo",
        "华源智因 GeneSight",
        "深度原理 Deep Principle",
        "创材深造 Deep Material",
        "青葵智造 QuikTech",
    }
    assert all(item["one_liner"] for item in deep_dives)
    assert all(item["verdict"].startswith("Deep Dive") for item in deep_dives)
    assert all(item["score"] > 0 for item in deep_dives)
    assert all(item["fit_value"] in {1, 2, 3} for item in deep_dives)
    assert any('href="#/thesis"' in item["html"] for item in deep_dives)
    errors, _ = build_site.validate_deep_dives(deep_dives, ROOT / "memos")
    assert errors == []


def test_watchlist_is_complete():
    watchlist = build_site.parse_watchlist(ROOT / "docs" / "WATCHLIST_3Y.md")
    assert len(watchlist["items"]) == 10
    assert watchlist["items"][0]["name"] == "Isomorphic Labs"
    assert watchlist["items"][-1]["name"] == "深势科技 DP Technology"
    errors, _ = build_site.validate_watchlist(
        watchlist, ROOT / "docs" / "WATCHLIST_3Y.md"
    )
    assert errors == []


def test_thesis_has_simulated_fund_parameters():
    thesis = build_site.parse_thesis(ROOT / "docs" / "THESIS_3Y.md")
    assert "模拟基金参数" in thesis["html"]
    assert "5 亿元人民币" in thesis["html"]
    assert "3,000-5,000 万元" in thesis["html"]
    assert len(thesis["fund_params"]) == 10
