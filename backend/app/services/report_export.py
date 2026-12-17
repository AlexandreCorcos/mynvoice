"""The filtered invoice report — its totals, and its PDF and Excel exports.

Everything here is pure: the route runs the (user-scoped) query and hands the
rows in, so the money maths and the file builders are unit-testable without a
database.

Totals are kept per currency, never summed across currencies: an account can
bill in GBP and EUR, and one figure adding both would be a number that means
nothing. Cancelled invoices are listed when the filter asks for them but are
never counted in the totals — a voided invoice is money you are no longer
asking for, the same rule the dashboard and the overview follow.
"""

from __future__ import annotations

import io
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from typing import Any

ZERO = Decimal("0.00")

STATUS_LABELS = {
    "draft": "Draft",
    "sent": "Sent",
    "overdue": "Overdue",
    "paid": "Paid",
    "cancelled": "Cancelled",
}

DATE_BASIS_LABELS = {
    "issue": "Issue date",
    "due": "Due date",
    "paid": "Payment date",
}

MONEY_FIELDS = ("subtotal", "tax_amount", "total", "amount_paid", "balance_due")


def _status(row: Any) -> str:
    s = getattr(row, "status", "")
    return getattr(s, "value", s) or ""


def _dec(value: Any) -> Decimal:
    if value is None:
        return ZERO
    return value if isinstance(value, Decimal) else Decimal(str(value))


@dataclass
class CurrencyTotals:
    currency: str
    count: int = 0
    cancelled_count: int = 0
    subtotal: Decimal = ZERO
    tax_amount: Decimal = ZERO
    total: Decimal = ZERO
    amount_paid: Decimal = ZERO
    balance_due: Decimal = ZERO


def summarise(rows: Iterable[Any]) -> list[CurrencyTotals]:
    """Totals per currency, cancelled invoices counted but not summed.

    Ordered by invoiced total, largest first, so the account's main currency
    leads.
    """
    by_currency: dict[str, CurrencyTotals] = {}
    for row in rows:
        cur = (getattr(row, "currency", None) or "GBP").upper()
        t = by_currency.setdefault(cur, CurrencyTotals(currency=cur))
        if _status(row) == "cancelled":
            t.cancelled_count += 1
            continue
        t.count += 1
        for f in MONEY_FIELDS:
            setattr(t, f, getattr(t, f) + _dec(getattr(row, f, None)))
    return sorted(by_currency.values(), key=lambda t: (-t.total, t.currency))


@dataclass
class ReportFilters:
    """What the report was asked for, in words, for the export's header."""

    date_from: date | None = None
    date_to: date | None = None
    date_basis: str = "issue"
    statuses: Sequence[str] = ()
    client_names: Sequence[str] = field(default_factory=list)

    def date_label(self) -> str:
        basis = DATE_BASIS_LABELS.get(self.date_basis, "Issue date")
        if self.date_from and self.date_to:
            span = f"{_d(self.date_from)} – {_d(self.date_to)}"
        elif self.date_from:
            span = f"from {_d(self.date_from)}"
        elif self.date_to:
            span = f"up to {_d(self.date_to)}"
        else:
            span = "all time"
        return f"{basis}: {span}"

    def client_label(self) -> str:
        if not self.client_names:
            return "All clients"
        return ", ".join(self.client_names)

    def status_label(self) -> str:
        if not self.statuses:
            return "All statuses"
        return ", ".join(STATUS_LABELS.get(s, s) for s in self.statuses)


def _d(value: date | None) -> str:
    return value.strftime("%d %b %Y") if value else ""


def report_filename(filters: ReportFilters, ext: str) -> str:
    parts = ["invoice-report"]
    if filters.date_from:
        parts.append(filters.date_from.isoformat())
    if filters.date_to:
        parts.append(filters.date_to.isoformat())
    return "_".join(parts) + f".{ext}"


# --------------------------------------------------------------------------
# Excel
# --------------------------------------------------------------------------

_FORMULA_LEADS = ("=", "+", "-", "@", "\t", "\r")


def _put_text(cell, value: Any) -> None:
    """Write text that Excel must never evaluate.

    openpyxl stores any string starting with ``=`` as a formula, and Excel
    evaluates ``+``/``-``/``@`` leads too — a client named ``=HYPERLINK(...)``
    would become live in the owner's spreadsheet. Force the cell to a string.
    """
    text = "" if value is None else str(value)
    cell.value = text
    cell.data_type = "s"


def _currency_format(currency: str) -> str:
    symbol = {"GBP": "£", "EUR": "€", "USD": "$"}.get(currency)
    if symbol:
        return f'"{symbol}"#,##0.00;-"{symbol}"#,##0.00'
    return f'#,##0.00 "{currency}";-#,##0.00 "{currency}"'


def build_xlsx(
    rows: Sequence[Any],
    totals: Sequence[CurrencyTotals],
    filters: ReportFilters,
    business_name: str,
    generated_on: date,
) -> bytes:
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
    from openpyxl.utils import get_column_letter

    wb = Workbook()
    ws = wb.active
    ws.title = "Invoices"

    bold = Font(bold=True)
    muted = Font(color="6E6862", size=10)
    head_fill = PatternFill("solid", fgColor="1C1917")
    head_font = Font(bold=True, color="FFFFFF")
    rule = Border(top=Side(style="thin", color="1C1917"))

    _put_text(ws.cell(row=1, column=1), f"{business_name} — Invoice report")
    ws.cell(row=1, column=1).font = Font(bold=True, size=14)
    meta = [
        filters.date_label(),
        f"Clients: {filters.client_label()}",
        f"Statuses: {filters.status_label()}",
        f"Generated {_d(generated_on)}",
    ]
    for i, line in enumerate(meta, start=2):
        _put_text(ws.cell(row=i, column=1), line)
        ws.cell(row=i, column=1).font = muted

    headers = [
        "Invoice", "Reference", "Client", "Status", "Issued", "Due", "Paid on",
        "Currency", "Subtotal", "Tax", "Total", "Paid", "Balance due",
    ]
    widths = [14, 18, 28, 11, 12, 12, 12, 9, 13, 12, 13, 13, 13]
    header_row = len(meta) + 3
    for col, (h, w) in enumerate(zip(headers, widths), start=1):
        c = ws.cell(row=header_row, column=col, value=h)
        c.font = head_font
        c.fill = head_fill
        c.alignment = Alignment(horizontal="right" if col >= 9 else "left")
        ws.column_dimensions[get_column_letter(col)].width = w

    r = header_row
    for row in rows:
        r += 1
        cur = (row.currency or "GBP").upper()
        fmt = _currency_format(cur)
        cancelled = _status(row) == "cancelled"
        _put_text(ws.cell(row=r, column=1), row.invoice_number)
        _put_text(ws.cell(row=r, column=2), row.reference or "")
        _put_text(ws.cell(row=r, column=3), row.client_name or "No client")
        _put_text(ws.cell(row=r, column=4), STATUS_LABELS.get(_status(row), _status(row)))
        for col, value in ((5, row.issue_date), (6, row.due_date), (7, row.payment_date)):
            c = ws.cell(row=r, column=col, value=value)
            c.number_format = "dd mmm yyyy"
        _put_text(ws.cell(row=r, column=8), cur)
        for col, f in enumerate(MONEY_FIELDS, start=9):
            c = ws.cell(row=r, column=col, value=float(_dec(getattr(row, f))))
            c.number_format = fmt
        if cancelled:
            for col in range(1, len(headers) + 1):
                ws.cell(row=r, column=col).font = Font(color="9A948D", strike=col >= 9)

    last_data_row = r
    if rows:
        ws.auto_filter.ref = f"A{header_row}:{get_column_letter(len(headers))}{last_data_row}"
    ws.freeze_panes = ws.cell(row=header_row + 1, column=1)

    # Totals, one line per currency, under the table.
    r += 1
    for t in totals:
        r += 1
        fmt = _currency_format(t.currency)
        label = f"Total {t.currency} · {t.count} invoice{'' if t.count == 1 else 's'}"
        if t.cancelled_count:
            label += f" ({t.cancelled_count} cancelled, not counted)"
        _put_text(ws.cell(row=r, column=1), label)
        ws.cell(row=r, column=1).font = bold
        for col, f in enumerate(MONEY_FIELDS, start=9):
            c = ws.cell(row=r, column=col, value=float(getattr(t, f)))
            c.number_format = fmt
            c.font = bold
            c.border = rule
    if not rows:
        _put_text(ws.cell(row=header_row + 1, column=1), "No invoices match these filters.")
        ws.cell(row=header_row + 1, column=1).font = muted

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


# --------------------------------------------------------------------------
# PDF
# --------------------------------------------------------------------------


def build_pdf(
    rows: Sequence[Any],
    totals: Sequence[CurrencyTotals],
    filters: ReportFilters,
    business_name: str,
    generated_on: date,
) -> bytes:
    from weasyprint import HTML

    from app.services.pdf import _esc, _format_date, fmt_currency
    from app.services.period_pdf import BRASS, GRAPHITE, INK_MUTED, LINE, NEGATIVE, POSITIVE

    body_rows = []
    for row in rows:
        status = _status(row)
        cur = (row.currency or "GBP").upper()
        cancelled = status == "cancelled"
        style = f' style="color:{INK_MUTED};text-decoration:line-through;"' if cancelled else ""
        balance = _dec(row.balance_due)
        bal_colour = NEGATIVE if balance > 0 and not cancelled else INK_MUTED
        body_rows.append(
            f"<tr>"
            f'<td style="font-weight:700;white-space:nowrap;">{_esc(row.invoice_number)}</td>'
            f"<td>{_esc(row.client_name or 'No client')}</td>"
            f'<td class="d">{_format_date(row.issue_date)}</td>'
            f'<td class="d">{_format_date(row.due_date)}</td>'
            f'<td><span class="st st-{_esc(status)}">{_esc(STATUS_LABELS.get(status, status))}</span></td>'
            f'<td class="n"{style}>{fmt_currency(_dec(row.total), cur)}</td>'
            f'<td class="n" style="color:{POSITIVE};">{fmt_currency(_dec(row.amount_paid), cur)}</td>'
            f'<td class="n" style="color:{bal_colour};">{fmt_currency(balance, cur)}</td>'
            f"</tr>"
        )
    rows_html = "".join(body_rows) or (
        f'<tr><td colspan="8" style="text-align:center;color:{INK_MUTED};padding:24px;">'
        f"No invoices match these filters.</td></tr>"
    )

    cards = []
    for t in totals:
        note = (
            f'<div class="card-note">{t.cancelled_count} cancelled, not counted</div>'
            if t.cancelled_count
            else ""
        )
        cards.append(
            f'<div class="cards">'
            f'<div class="card"><div class="card-label">Invoices · {_esc(t.currency)}</div>'
            f'<div class="card-value">{t.count}</div>{note}</div>'
            f'<div class="card"><div class="card-label">Invoiced</div>'
            f'<div class="card-value" style="color:{BRASS};">{fmt_currency(t.total, t.currency)}</div></div>'
            f'<div class="card"><div class="card-label">Received</div>'
            f'<div class="card-value" style="color:{POSITIVE};">{fmt_currency(t.amount_paid, t.currency)}</div></div>'
            f'<div class="card"><div class="card-label">Outstanding</div>'
            f'<div class="card-value" style="color:{NEGATIVE if t.balance_due > 0 else GRAPHITE};">'
            f"{fmt_currency(t.balance_due, t.currency)}</div></div>"
            f"</div>"
        )

    count = len(rows)
    html_string = f"""
    <html>
    <head><meta charset="utf-8"><style>
      @page {{ size: A4 landscape; margin: 14mm 14mm 16mm;
               @bottom-right {{ content: "Page " counter(page) " of " counter(pages);
                                font-size: 9px; color: {INK_MUTED};
                                font-family: Helvetica, Arial, sans-serif; }} }}
      * {{ box-sizing: border-box; }}
      body {{ font-family: 'Helvetica Neue', Arial, sans-serif; color: {GRAPHITE};
              font-size: 10.5px; margin: 0; }}
      .head {{ display: flex; justify-content: space-between; align-items: flex-start;
               border-bottom: 2px solid {GRAPHITE}; padding-bottom: 12px; }}
      .eyebrow {{ text-transform: uppercase; letter-spacing: .14em; font-size: 9px;
                  color: {BRASS}; font-weight: 700; }}
      .title {{ font-size: 20px; font-weight: 800; margin: 2px 0 0; }}
      .meta {{ color: {INK_MUTED}; font-size: 10.5px; margin-top: 3px; }}
      .biz {{ font-size: 14px; font-weight: 800; text-align: right; }}
      .cards {{ display: flex; gap: 10px; margin: 14px 0 0; }}
      .card {{ flex: 1; border: 1px solid {LINE}; border-radius: 8px; padding: 9px 12px; }}
      .card-label {{ font-size: 8.5px; text-transform: uppercase; letter-spacing: .1em;
                     color: {INK_MUTED}; font-weight: 700; }}
      .card-value {{ font-size: 15px; font-weight: 800; margin-top: 3px; }}
      .card-note {{ font-size: 9px; color: {INK_MUTED}; margin-top: 2px; }}
      table {{ width: 100%; border-collapse: collapse; margin-top: 18px; }}
      thead {{ display: table-header-group; }}
      tr {{ page-break-inside: avoid; }}
      th {{ text-align: left; font-size: 8.5px; text-transform: uppercase; letter-spacing: .1em;
            color: {INK_MUTED}; border-bottom: 1px solid {GRAPHITE}; padding: 6px 7px; }}
      th.n {{ text-align: right; }}
      td {{ padding: 6px 7px; border-bottom: 1px solid {LINE}; vertical-align: top; }}
      td.n {{ text-align: right; white-space: nowrap; font-weight: 700; }}
      td.d {{ white-space: nowrap; color: {INK_MUTED}; }}
      .st {{ display: inline-block; padding: 1px 7px; border-radius: 999px; font-size: 9px;
             font-weight: 700; border: 1px solid {LINE}; color: {INK_MUTED}; }}
      .st-paid {{ color: {POSITIVE}; border-color: {POSITIVE}; }}
      .st-overdue {{ color: {NEGATIVE}; border-color: {NEGATIVE}; }}
      .st-sent {{ color: {BRASS}; border-color: {BRASS}; }}
      .st-cancelled {{ text-decoration: line-through; }}
      .foot {{ margin-top: 12px; color: {INK_MUTED}; font-size: 9.5px; }}
    </style></head>
    <body>
      <div class="head">
        <div>
          <div class="eyebrow">Invoice report</div>
          <div class="title">{_esc(filters.date_label())}</div>
          <div class="meta">Clients: {_esc(filters.client_label())}</div>
          <div class="meta">Statuses: {_esc(filters.status_label())}</div>
        </div>
        <div>
          <div class="biz">{_esc(business_name)}</div>
          <div class="meta" style="text-align:right;">Generated {_d(generated_on)}</div>
        </div>
      </div>

      {"".join(cards)}

      <table>
        <thead><tr>
          <th>Invoice</th><th>Client</th><th>Issued</th><th>Due</th><th>Status</th>
          <th class="n">Total</th><th class="n">Paid</th><th class="n">Balance</th>
        </tr></thead>
        <tbody>{rows_html}</tbody>
      </table>

      <div class="foot">
        {count} invoice{'' if count == 1 else 's'} listed.
        Cancelled invoices are listed when selected but never counted in the totals.
      </div>
    </body>
    </html>
    """
    return HTML(string=html_string).write_pdf()
