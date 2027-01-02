"""Stream DOL LCA Disclosure .xlsx → slim CSV (columns needed for visa matching)."""
from __future__ import annotations

import csv
import re
import sys
from pathlib import Path

from openpyxl import load_workbook

OUT_COLUMNS = [
    "employer_name",
    "case_status",
    "visa_class",
    "job_title",
    "soc_title",
    "wage_from",
    "wage_to",
    "wage_unit",
    "worksite_city",
    "worksite_state",
    "decision_date",
    "fiscal_year",
]


def norm_header(h: str) -> str:
    return re.sub(r"\s+", "_", (h or "").strip().lower())


def find_col(headers: list[str], candidates: list[str]) -> int:
    lower = [norm_header(h) for h in headers]
    for c in candidates:
        key = c.lower()
        if key in lower:
            return lower.index(key)
    for i, h in enumerate(lower):
        for c in candidates:
            if c.lower() in h:
                return i
    return -1


def main() -> int:
    if len(sys.argv) != 4:
        print("usage: lca-xlsx-to-slim-csv.py <in.xlsx> <out.csv> <fiscal_year>", file=sys.stderr)
        return 2
    xlsx_path, csv_path, fiscal_year = sys.argv[1:4]
    path = Path(xlsx_path)
    if not path.is_file():
        print(f"missing {xlsx_path}", file=sys.stderr)
        return 1

    head = path.read_bytes()[:200].decode("utf-8", errors="ignore").lower()
    if "<!doctype" in head or "<html" in head:
        print(f"{xlsx_path} looks like HTML (Akamai 403?), not Excel", file=sys.stderr)
        return 1

    wb = load_workbook(xlsx_path, read_only=True, data_only=True)
    ws = wb.active
    rows_iter = ws.iter_rows(values_only=True)
    try:
        header_row = next(rows_iter)
    except StopIteration:
        print("empty workbook", file=sys.stderr)
        return 1
    headers = [str(c) if c is not None else "" for c in header_row]
    idx = {
        "employer": find_col(headers, ["employer_name", "employer"]),
        "status": find_col(headers, ["case_status", "status"]),
        "visa": find_col(headers, ["visa_class", "class_of_admission"]),
        "title": find_col(headers, ["job_title", "job title"]),
        "soc": find_col(headers, ["soc_title", "soc_code"]),
        "wf": find_col(headers, ["wage_rate_of_pay_from", "wage_from"]),
        "wt": find_col(headers, ["wage_rate_of_pay_to", "wage_to"]),
        "wu": find_col(headers, ["wage_unit_of_pay", "unit_of_pay", "wage_unit"]),
        "city": find_col(headers, ["worksite_city", "city"]),
        "state": find_col(headers, ["worksite_state", "state"]),
        "decision": find_col(headers, ["decision_date", "received_date"]),
    }

    def pick(row: tuple, i: int) -> str:
        if i < 0 or i >= len(row):
            return ""
        v = row[i]
        if v is None:
            return ""
        return str(v).strip()

    out_path = Path(csv_path)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    written = 0
    with out_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(OUT_COLUMNS)
        for row in rows_iter:
            if row is None:
                continue
            record = [
                pick(row, idx["employer"]),
                pick(row, idx["status"]),
                pick(row, idx["visa"]),
                pick(row, idx["title"]),
                pick(row, idx["soc"]),
                pick(row, idx["wf"]),
                pick(row, idx["wt"]),
                pick(row, idx["wu"]),
                pick(row, idx["city"]),
                pick(row, idx["state"]),
                pick(row, idx["decision"]),
                fiscal_year,
            ]
            if not record[0]:
                continue
            writer.writerow(record)
            written += 1

    wb.close()
    print(f"wrote {written} data rows → {csv_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())