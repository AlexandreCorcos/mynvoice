"""The filtered invoice report: its totals and its Excel export (R3).

The money rule under test: totals are per currency and cancelled invoices are
listed but never summed. The Excel rule: text from the account (client names,
references) can never become a live formula in the owner's spreadsheet.
"""
from __future__ import annotations

import io
from datetime import date
from decimal import Decimal
from types import SimpleNamespace

import pytest

from app.services.report_export import (
    ReportFilters,
    build_xlsx,
    report_filename,
    summarise,
)


def row(**kw):
    base = dict(
        invoice_number="INV-00001",
        reference=None,
        client_name="Acme Ltd",
        status="sent",
        issue_date=date(2026, 3, 1),
        due_date=date(2026, 3, 31),
        payment_date=None,
        currency="GBP",
        subtotal=Decimal("100.00"),
        tax_amount=Decimal("20.00"),
        total=Decimal("120.00"),
        amount_paid=Decimal("0.00"),
        balance_due=Decimal("120.00"),
    )
    base.update(kw)
    return SimpleNamespace(**base)


def test_cancelled_is_counted_apart_and_never_summed():
    totals = summarise(
        [
            row(),
            row(status="paid", amount_paid=Decimal("120.00"), balance_due=Decimal("0.00")),
            row(status="cancelled", total=Decimal("999.00"), balance_due=Decimal("999.00")),
        ]
    )
    assert len(totals) == 1
    t = totals[0]
    assert t.count == 2
    assert t.cancelled_count == 1
    assert t.total == Decimal("240.00")
    assert t.amount_paid == Decimal("120.00")
    assert t.balance_due == Decimal("120.00")


def test_currencies_are_never_added_together():
    totals = summarise(
        [
            row(currency="EUR", total=Decimal("50.00")),
            row(currency="gbp", total=Decimal("500.00")),
            row(currency="GBP", total=Decimal("10.00")),
        ]
    )
    assert [(t.currency, t.total, t.count) for t in totals] == [
        ("GBP", Decimal("510.00"), 2),
        ("EUR", Decimal("50.00"), 1),
    ]


def test_status_enum_members_are_understood():
    status = SimpleNamespace(value="cancelled")
    (t,) = summarise([row(status=status)])
    assert t.count == 0 and t.cancelled_count == 1 and t.total == Decimal("0.00")


def test_filter_labels_and_filename():
    f = ReportFilters(
        date_from=date(2026, 1, 1),
        date_to=date(2026, 6, 30),
        date_basis="due",
        statuses=["paid", "cancelled"],
        client_names=["Acme Ltd", "Globex"],
    )
    assert f.date_label() == "Due date: 01 Jan 2026 – 30 Jun 2026"
    assert f.client_label() == "Acme Ltd, Globex"
    assert f.status_label() == "Paid, Cancelled"
    assert report_filename(f, "xlsx") == "invoice-report_2026-01-01_2026-06-30.xlsx"
    assert ReportFilters().date_label() == "Issue date: all time"
    assert ReportFilters().client_label() == "All clients"


def _load(content: bytes):
    openpyxl = pytest.importorskip("openpyxl")
    return openpyxl.load_workbook(io.BytesIO(content)).active


def test_xlsx_never_turns_account_text_into_formulas():
    hostile = '=HYPERLINK("http://evil.example","click")'
    rows = [row(client_name=hostile, reference="+1+1", invoice_number="@SUM(A1)")]
    content = build_xlsx(rows, summarise(rows), ReportFilters(), "=Biz", date(2026, 12, 17))
    ws = _load(content)
    formulas = [
        c.coordinate
        for r in ws.iter_rows()
        for c in r
        if c.data_type == "f"
    ]
    assert formulas == []
    values = [c.value for r in ws.iter_rows() for c in r]
    assert hostile in values


def test_xlsx_carries_rows_and_totals_as_numbers():
    rows = [
        row(),
        row(invoice_number="INV-00002", status="cancelled", total=Decimal("80.00")),
    ]
    ws = _load(build_xlsx(rows, summarise(rows), ReportFilters(), "Biz", date(2026, 12, 17)))
    cells = {c.value: c for r in ws.iter_rows() for c in r if c.value is not None}
    assert "INV-00001" in cells and "INV-00002" in cells
    total_label = next(v for v in cells if isinstance(v, str) and v.startswith("Total GBP"))
    assert "1 invoice" in total_label and "1 cancelled" in total_label
    total_row = cells[total_label].row
    # Total column (K) on the totals line is the sum of non-cancelled rows.
    assert ws[f"K{total_row}"].value == pytest.approx(120.0)
