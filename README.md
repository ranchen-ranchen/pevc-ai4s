# AI4S Three-Year Retrospective (Nov 2023 – Nov 2026)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![CI](https://github.com/ranchen-ranchen/pevc-ai4s/actions/workflows/ci.yml/badge.svg)](https://github.com/ranchen-ranchen/pevc-ai4s/actions/workflows/ci.yml)

An early-stage AI-for-Science investment research project built from public information: 30 key projects, explicit selection criteria, an industry landscape, and investment implications.

> **Thesis:** Long-term value belongs to companies that turn proprietary data, experimental throughput, and validation into compounding assets — not to the strongest model. Capital pricing currently runs ahead of scientific validation; the next 12–24 months are the clinical/order delivery test.

## Quick start

Python 3.11+ is required. No Node.js, database, API key, or `.env` file is needed.

```bash
python3 -m pip install -r requirements.txt
python3 scripts/build_site.py
bash scripts/serve.sh
# open http://localhost:8000
```

Run the tests:

```bash
python3 -m pip install -r requirements-dev.txt
python3 -m pytest -q
```

Open the site through the local server, not by double-clicking `site/index.html`. The build validates required sections, projects, and counts, and exits non-zero on missing content.

## Contents

- **30 projects** — 15 China / 15 global; Bio 13 / Materials 9 / Cross 8.
- **8 technical milestones, 10 trend calls, Thesis v2.1** — simulated fund parameters, must-haves, red flags, and stage discipline.
- **5 China deep dives + 10-company watchlist** — event-driven tracking, not an investable list.
- **Documents (in Chinese):** [main report](reports/2026-11-27-ai4s-3y-retrospective.md) · [methodology](docs/METHODOLOGY.md) · [projects](docs/PROJECTS_3Y.md) · [landscape & trends](docs/LANDSCAPE_3Y.md) · [thesis](docs/THESIS_3Y.md) · [deep dives](memos/README.md) · [watchlist](docs/WATCHLIST_3Y.md) · [data sources](docs/DATA_SOURCES.md)
- **Reviewers:** [case study](docs/CASE_STUDY.md) · [demo script](docs/DEMO_SCRIPT.md) · [getting started](docs/GETTING_STARTED.md)

## Dashboard

The site is a static single-page app. Markdown in `docs/`, `reports/`, and `memos/` is converted to `site/data.json`; the browser reads only that JSON. There is no backend, database, or external request. It has 9 views, filters/search, dependency-free SVG charts with table views, dark/light themes, and local fonts.

## Scope and caveats

- Public, free, traceable sources only; no paid databases or login-walled content.
- Amounts and dates follow public sources; undisclosed data is marked, and rumors stay in the watchlist.
- Fund parameters are simulated (RMB 500 million fund); this is not a real fund or investment advice.
- Known biases: free-source coverage, survivor bias, unverified company/media claims, and 2026 deals still in progress. There is no real-time data pipeline.
- v1.0 is frozen; updates are event-driven via the [watchlist](docs/WATCHLIST_3Y.md).
- Do not commit `.env` files, API keys, or other secrets. The site does not read them.
- See [DISCLAIMER.md](DISCLAIMER.md) for the full research/investment disclaimer.

## Repository layout

```text
scripts/    build_site.py, serve.sh
docs/       methodology, projects, landscape, thesis, watchlist, sources
reports/    main report
memos/      five China deep dives
site/       HTML/CSS/JS dashboard
tests/      pytest validation
.github/    CI workflow
LICENSE · DISCLAIMER.md · CONTRIBUTING.md
```

## Contributing

Corrections with sources are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md). For secrets or sensitive personal data, do not open a public issue.

## License

Code and original content are released under the [MIT License](LICENSE). Bundled fonts are under the SIL Open Font License 1.1 (see [site/fonts/OFL.txt](site/fonts/OFL.txt)). Third-party source articles remain the property of their publishers. See [DISCLAIMER.md](DISCLAIMER.md).

---

Public information + simulated fund parameters. Not investment advice.
