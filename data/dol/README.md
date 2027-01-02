# DOL disclosure files

Public H-1B LCA (and optional PERM) workbooks power the visa sponsor checker.

## Automated download (preferred)

From the repo root:

```bash
pnpm visa:dol-fetch --browser   # uses Playwright when Akamai blocks curl
pnpm visa:refresh
```

CI runs **`visa:dol-fetch --browser`** quarterly (see `.github/workflows/visa-disclosure-refresh.yml`), then `visa:refresh`, commits `lca-fy*.csv`, `visa-sponsors.json`, and auto-expanded `aliases.json` when fuzzy scores ≥ 93.

Flags:

- `--browser` — retry downloads through Chromium (needed on many networks).
- `--force` — download even if a workbook younger than ~45 days exists locally.

## Manual download

If automation is blocked, save workbooks from:

https://www.dol.gov/agencies/eta/foreign-labor/performance

**Direct links** use `/media/` paths, e.g.:

`https://www.dol.gov/media/LCA_Disclosure_Data_FY2026_Q4.xlsx`

Pick the **highest fiscal year** and **highest quarter** (Q4 = full Oct–Sep year).

## Expected files

- **LCA:** `LCA_Disclosure_Data_FY{year}_Q{n}.xlsx`
- **PERM (optional):** `PERM_Disclosure_Data_FY{year}_Q{n}.xlsx`

`pnpm visa:refresh` picks the **newest fiscal year + quarter** from the LCA filename, converts to slim CSV (`lca-fy{year}.csv`) via **Python 3 + openpyxl**, matches board employers, and writes `data/visa/visa-sponsors.json`.

Commit `lca-fy*.csv`, `match-review.json`, `aliases.json` (if changed), and `data/visa/visa-sponsors.json` after refresh. Keep `.xlsx` local only (gitignored).

## Aliases

Edit `aliases.json` — legal DOL `EMPLOYER_NAME` strings per board `companySlug`.

Fuzzy candidates (score ≥ 90) land in `match-review.json` after each refresh; names with score **≥ 93** are **auto-appended** to `aliases.json` on the next refresh.