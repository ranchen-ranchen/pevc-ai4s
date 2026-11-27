# Bundled font

`ai4s-sans-regular.woff2` and `ai4s-sans-bold.woff2` are subsets of **Noto Sans SC** (Google Fonts / Noto CJK).

- License: SIL Open Font License 1.1 (see `OFL.txt`)
- Subset: characters used in `site/data.json` + the site UI (`index.html`, `app.js`, `charts.js`).
- Last refreshed: 2026-11-27 (三年复盘 + deep dive + watchlist + charts).

If new Markdown introduces characters outside the subset, the browser falls back to the system CJK font. To keep rendering consistent, regenerate the subset after major content changes:

```bash
# full Noto Sans SC Regular/Bold TTF from Google Fonts
pyftsubset NotoSansSC-Regular.ttf --text-file=chars.txt --flavor=woff2 \
  --layout-features='*' --output-file=ai4s-sans-regular.woff2
pyftsubset NotoSansSC-Bold.ttf --text-file=chars.txt --flavor=woff2 \
  --layout-features='*' --output-file=ai4s-sans-bold.woff2
```

`chars.txt` should contain the unique characters from the current site data/UI.
