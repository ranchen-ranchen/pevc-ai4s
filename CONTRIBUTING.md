# Contributing

Corrections and source-backed updates are welcome.

## Content policy

- Use public, free, traceable sources; do not use paid databases, login-walled pages, or CAPTCHA bypassing.
- Cite sources and label single-source or rumor claims; keep the A/B/C/D evidence levels in [docs/METHODOLOGY.md](docs/METHODOLOGY.md).
- Do not add personal contact details, sensitive personal data, or non-public deal terms.
- Do not add outreach, meeting, or solicitation content.
- Keep the simulated-fund label on all fund/valuation scenario material.

## Code

- Run `python3 -m pytest -q` and `python3 scripts/build_site.py` before submitting.
- The site must stay dependency-free (no CDN, analytics, or external requests) and must never read secrets.
- `site/data.json` is generated; do not commit it.
- Keep `data/`, `logs/`, `profiles/`, and `archive/` out of the repository unless they have been explicitly reviewed and redacted.

## Corrections and removal

Open an issue with the claim, the source, and the requested change. For a secret or sensitive personal data, do not open a public issue; use GitHub's private security advisory instead.
