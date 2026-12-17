"use client";

/* =========================================================================
   Report builder — the "Build a report" tab on /reports.

   The overview answers fixed questions; this one lets the person ask their
   own: which clients, which window (on the issue, due or payment date),
   which states — drafts and cancelled included only when they ask. What is
   on screen is exactly what the PDF and Excel exports contain: both come
   from the same query on the server.

   Cancelled invoices are listed, struck through, but never counted in the
   totals — same rule as everywhere else money is added up.
   ========================================================================= */

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  Check,
  ChevronDown,
  FileSpreadsheet,
  FileText,
  Loader2,
  Receipt,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { cn, formatCurrency, formatDate, num } from "@/lib/utils";
import type { Client, InvoiceStatus } from "@/types";
import { EASE_OUT } from "@/components/motion";
import { Button } from "@/components/app/button";
import { Checkbox, Select } from "@/components/app/form";
import { Panel } from "@/components/app/panel";
import { MetricCard } from "@/components/app/metric";
import {
  DateRangeFilter,
  type DateRangeValue,
} from "@/components/app/date-range-filter";
import StatusBadge from "@/components/ui/status-badge";
import EmptyState from "@/components/ui/empty-state";
import Toast, { type ToastType } from "@/components/ui/toast";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type ReportRow = {
  id: string;
  invoice_number: string;
  reference: string | null;
  client_id: string | null;
  client_name: string | null;
  status: InvoiceStatus;
  issue_date: string;
  due_date: string;
  payment_date: string | null;
  currency: string;
  subtotal: number;
  tax_amount: number;
  total: number;
  amount_paid: number;
  balance_due: number;
};

type ReportTotals = {
  currency: string;
  count: number;
  cancelled_count: number;
  total: number;
  amount_paid: number;
  balance_due: number;
};

type InvoiceReport = { rows: ReportRow[]; totals: ReportTotals[] };

type DateBasis = "issue" | "due" | "paid";

const STATUSES: { value: InvoiceStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
  { value: "cancelled", label: "Cancelled" },
];

const DEFAULT_STATUSES: InvoiceStatus[] = ["sent", "overdue", "paid"];

function thisYear(): DateRangeValue {
  const y = new Date().getFullYear();
  return { preset: "this_year", from: `${y}-01-01`, to: `${y}-12-31` };
}

/* ------------------------------------------------------------------ */
/* Client picker — many clients, searchable                            */
/* ------------------------------------------------------------------ */

function ClientPicker({
  clients,
  value,
  onChange,
}: {
  clients: Client[];
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...clients].sort((a, b) => a.company_name.localeCompare(b.company_name));
    return q ? sorted.filter((c) => c.company_name.toLowerCase().includes(q)) : sorted;
  }, [clients, query]);

  const label =
    value.length === 0
      ? "All clients"
      : value.length === 1
        ? clients.find((c) => c.id === value[0])?.company_name ?? "1 client"
        : `${value.length} clients`;

  const toggle = (id: string) =>
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={cn(
          "inline-flex h-10 max-w-[16rem] items-center gap-2 rounded-[10px] bg-card px-3 text-[13px] font-semibold ring-1 transition-colors",
          value.length ? "text-ink ring-brass" : "text-ink ring-line hover:ring-brass-soft"
        )}
      >
        <Building2 className="h-4 w-4 flex-none text-ink-muted" />
        <span className="truncate">{label}</span>
        {value.length ? (
          <span
            role="button"
            aria-label="Clear clients"
            onClick={(e) => {
              e.stopPropagation();
              onChange([]);
            }}
            className="-mr-1 rounded-full p-0.5 text-ink-muted hover:bg-elevated hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </span>
        ) : (
          <ChevronDown className="h-4 w-4 flex-none text-ink-muted" />
        )}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="absolute left-0 top-[calc(100%+6px)] z-30 w-72 origin-top-left rounded-[14px] bg-card p-2 shadow-[var(--shadow-card-hover)] ring-1 ring-line"
          >
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search clients…"
              className="mb-1 h-9 w-full rounded-[8px] bg-elevated px-3 text-[13px] text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-brass-soft"
            />
            <div className="max-h-64 overflow-y-auto">
              {shown.length === 0 ? (
                <p className="px-2 py-3 text-[12.5px] text-ink-muted">No client matches.</p>
              ) : (
                shown.map((c) => (
                  <label
                    key={c.id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2 py-2 text-[13px] text-ink hover:bg-elevated"
                  >
                    <Checkbox checked={value.includes(c.id)} onChange={() => toggle(c.id)} />
                    <span className="truncate">{c.company_name}</span>
                  </label>
                ))
              )}
            </div>
            {value.length ? (
              <button
                type="button"
                onClick={() => onChange([])}
                className="mt-1 w-full rounded-[8px] px-2 py-1.5 text-left text-[12px] font-semibold text-brass hover:bg-elevated"
              >
                Clear selection
              </button>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Status chips                                                        */
/* ------------------------------------------------------------------ */

function StatusChips({
  value,
  onChange,
}: {
  value: InvoiceStatus[];
  onChange: (next: InvoiceStatus[]) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Statuses">
      {STATUSES.map((s) => {
        const on = value.includes(s.value);
        /* Never let the last chip go: a report of nothing is a dead end. */
        const locked = on && value.length === 1;
        return (
          <motion.button
            key={s.value}
            type="button"
            aria-pressed={on}
            disabled={locked}
            whileTap={{ scale: 0.94 }}
            onClick={() =>
              onChange(on ? value.filter((v) => v !== s.value) : [...value, s.value])
            }
            className={cn(
              "relative inline-flex h-8 items-center gap-1.5 overflow-hidden rounded-full px-3 text-[12.5px] font-semibold ring-1 transition-colors duration-200",
              on
                ? "bg-brass text-white ring-brass"
                : "bg-card text-ink-muted ring-line hover:text-ink hover:ring-brass-soft",
              locked && "cursor-not-allowed"
            )}
          >
            <AnimatePresence initial={false}>
              {on ? (
                <motion.span
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: "auto", opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: EASE_OUT }}
                  className="inline-flex"
                >
                  <Check className="h-3.5 w-3.5" />
                </motion.span>
              ) : null}
            </AnimatePresence>
            <span className={cn(s.value === "cancelled" && !on && "line-through")}>{s.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Builder                                                             */
/* ------------------------------------------------------------------ */

export function ReportBuilder({ currency }: { currency: string }) {
  const [range, setRange] = useState<DateRangeValue>(thisYear);
  const [basis, setBasis] = useState<DateBasis>("issue");
  const [clientIds, setClientIds] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<InvoiceStatus[]>(DEFAULT_STATUSES);

  const [clients, setClients] = useState<Client[]>([]);
  const [report, setReport] = useState<InvoiceReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<"pdf" | "xlsx" | null>(null);
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  useEffect(() => {
    api
      .get<Client[]>("/clients/?limit=100")
      .then(setClients)
      .catch(() => setClients([]));
  }, []);

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (range.from) p.set("date_from", range.from);
    if (range.to) p.set("date_to", range.to);
    p.set("date_basis", basis);
    clientIds.forEach((id) => p.append("client_id", id));
    statuses.forEach((s) => p.append("status", s));
    return p.toString();
  }, [range, basis, clientIds, statuses]);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      setReport(await api.get<InvoiceReport>(`/reports/invoices?${query}`));
    } catch {
      setToast({ message: "Couldn't load the report.", type: "error" });
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const exportAs = async (format: "pdf" | "xlsx") => {
    setExporting(format);
    try {
      const res = await api.raw(`/reports/invoices/export?${query}&format=${format}`);
      if (!res.ok) {
        setToast({
          message: `Couldn't build the ${format === "pdf" ? "PDF" : "Excel file"}.`,
          type: "error",
        });
        return;
      }
      const name =
        /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ??
        `invoice-report.${format}`;
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setToast({ message: "Couldn't reach the server to build the file.", type: "error" });
    } finally {
      setExporting(null);
    }
  };

  const rows = report?.rows ?? [];
  const totals = report?.totals ?? [];
  const lead = totals[0];
  const leadCurrency = lead?.currency ?? currency;
  const money = (n: number, cur = leadCurrency) => formatCurrency(n, cur);
  const collected = lead && num(lead.total) ? Math.round((num(lead.amount_paid) / num(lead.total)) * 100) : 0;
  const otherTotals = totals.slice(1);
  const cancelledCount = totals.reduce((n, t) => n + t.cancelled_count, 0);

  const filtersDirty =
    clientIds.length > 0 ||
    basis !== "issue" ||
    range.preset !== "this_year" ||
    statuses.join() !== DEFAULT_STATUSES.join();

  const reset = () => {
    setRange(thisYear());
    setBasis("issue");
    setClientIds([]);
    setStatuses(DEFAULT_STATUSES);
  };

  return (
    <div className="space-y-6">
      {/* ── filters ─────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE_OUT }}
        className="relative z-20 rounded-[16px] bg-card p-4 shadow-[var(--shadow-card)] ring-1 ring-line sm:p-5"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                Client
              </p>
              <ClientPicker clients={clients} value={clientIds} onChange={setClientIds} />
            </div>
            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                Dates
              </p>
              <div className="flex items-center gap-2">
                <Select
                  aria-label="Which date the range applies to"
                  value={basis}
                  onChange={(e) => setBasis(e.target.value as DateBasis)}
                  className="w-auto"
                >
                  <option value="issue">Issued</option>
                  <option value="due">Due</option>
                  <option value="paid">Paid</option>
                </Select>
                <DateRangeFilter value={range} onChange={setRange} />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => exportAs("pdf")}
              disabled={exporting !== null || loading}
            >
              {exporting === "pdf" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
              PDF
            </Button>
            <Button
              variant="primary"
              onClick={() => exportAs("xlsx")}
              disabled={exporting !== null || loading}
            >
              {exporting === "xlsx" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-4 w-4" />
              )}
              Excel
            </Button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <StatusChips value={statuses} onChange={setStatuses} />
          <AnimatePresence>
            {filtersDirty ? (
              <motion.button
                type="button"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                onClick={reset}
                className="text-[12.5px] font-semibold text-brass hover:underline"
              >
                Reset filters
              </motion.button>
            ) : null}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* ── totals ──────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          key={`count-${query}`}
          index={0}
          label="Invoices"
          value={lead?.count ?? 0}
          format={(n) => String(Math.round(n))}
          icon={FileText}
          caption={
            cancelledCount
              ? `+ ${cancelledCount} cancelled, not counted`
              : `${rows.length} in this report`
          }
        />
        <MetricCard
          key={`total-${query}`}
          index={1}
          label="Invoiced"
          value={num(lead?.total)}
          format={(n) => money(n)}
          icon={Receipt}
          tone="brass"
          caption="billed in this window"
        />
        <MetricCard
          key={`paid-${query}`}
          index={2}
          label="Received"
          value={num(lead?.amount_paid)}
          format={(n) => money(n)}
          icon={TrendingUp}
          tone="positive"
          delta={lead && num(lead.total) ? `${collected}%` : undefined}
          deltaUp={collected >= 70}
          caption="of what was billed"
        />
        <MetricCard
          key={`due-${query}`}
          index={3}
          label="Outstanding"
          value={num(lead?.balance_due)}
          format={(n) => money(n)}
          icon={Wallet}
          tone={num(lead?.balance_due) > 0 ? "negative" : "default"}
          caption="still to collect"
        />
      </div>

      {otherTotals.length ? (
        <div className="flex flex-wrap gap-2">
          {otherTotals.map((t) => (
            <span
              key={t.currency}
              className="rounded-full bg-elevated px-3 py-1.5 text-[12px] text-ink-muted ring-1 ring-line"
            >
              <span className="font-bold text-ink">{t.currency}</span> · {t.count} invoices ·{" "}
              {money(num(t.total), t.currency)} billed · {money(num(t.balance_due), t.currency)}{" "}
              outstanding
            </span>
          ))}
        </div>
      ) : null}

      {/* ── rows ────────────────────────────────────────────────── */}
      {!loading && rows.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No invoices match these filters"
          description="Widen the dates, add a status, or pick another client."
          action={
            filtersDirty ? (
              <Button variant="secondary" onClick={reset}>
                Reset filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Panel padded={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b border-line text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                  <th className="px-5 py-3 font-semibold">Invoice</th>
                  <th className="px-3 py-3 font-semibold">Client</th>
                  <th className="px-3 py-3 font-semibold">Issued</th>
                  <th className="px-3 py-3 font-semibold">Due</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 text-right font-semibold">Total</th>
                  <th className="px-3 py-3 text-right font-semibold">Paid</th>
                  <th className="px-5 py-3 text-right font-semibold">Balance</th>
                </tr>
              </thead>
              <tbody className={cn("transition-opacity duration-200", loading && "opacity-40")}>
                {rows.map((r, i) => {
                  const cancelled = r.status === "cancelled";
                  return (
                    <motion.tr
                      key={`${query}-${r.id}`}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.35,
                        ease: EASE_OUT,
                        delay: Math.min(i, 24) * 0.025,
                      }}
                      className="group border-b border-line/70 text-[13px] last:border-0 hover:bg-elevated/60"
                    >
                      <td className="px-5 py-3">
                        <Link
                          href={`/invoices/${r.id}`}
                          className="font-bold text-ink underline-offset-4 group-hover:underline"
                        >
                          {r.invoice_number}
                        </Link>
                        {r.reference ? (
                          <span className="block text-[11.5px] text-ink-muted">{r.reference}</span>
                        ) : null}
                      </td>
                      <td className="max-w-[14rem] truncate px-3 py-3 text-ink">
                        {r.client_name ?? <span className="text-ink-muted">No client</span>}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums text-ink-muted">
                        {formatDate(r.issue_date)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums text-ink-muted">
                        {formatDate(r.due_date)}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={r.status} size="sm" />
                      </td>
                      <td
                        className={cn(
                          "whitespace-nowrap px-3 py-3 text-right font-bold tabular-nums",
                          cancelled ? "text-ink-muted line-through" : "text-ink"
                        )}
                      >
                        {formatCurrency(num(r.total), r.currency)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-positive">
                        {num(r.amount_paid) ? formatCurrency(num(r.amount_paid), r.currency) : "—"}
                      </td>
                      <td
                        className={cn(
                          "whitespace-nowrap px-5 py-3 text-right font-semibold tabular-nums",
                          num(r.balance_due) > 0 && !cancelled ? "text-negative" : "text-ink-muted"
                        )}
                      >
                        {num(r.balance_due) && !cancelled
                          ? formatCurrency(num(r.balance_due), r.currency)
                          : "—"}
                      </td>
                    </motion.tr>
                  );
                })}
                {loading && rows.length === 0
                  ? Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="border-b border-line/70">
                        <td colSpan={8} className="px-5 py-3">
                          <div className="h-5 animate-pulse rounded-md bg-elevated" />
                        </td>
                      </tr>
                    ))
                  : null}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {toast ? (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      ) : null}
    </div>
  );
}
