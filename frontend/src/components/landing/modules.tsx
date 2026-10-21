"use client";

/* =========================================================================
   Modules — the product, module by module, on a keynote stage.

   The ask was to explain everything MYNVOICE does, properly. So this is a
   guided tour: a list of modules on the left, and a dark "stage" on the
   right that reveals each one as a live, self-demonstrating mock — floor
   reflection, a slow specular sweep and hairline spec callouts, the way a
   product film frames a single hero object.

   Reference: the AI Style Atlas "Product Launch Reveal" look (one glossy
   object on a near-black stage, rim light, floor reflection, hairline spec
   callouts) — translated into Graphite & Brass. The stage is `graphite`;
   brass stays a highlight, never a fill.
   ========================================================================= */

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BarChart3,
  Check,
  Coins,
  FileText,
  GripVertical,
  Mail,
  Paperclip,
  Receipt,
  Send,
  Users,
  Wallet,
} from "lucide-react";
import {
  CountUp,
  EASE_OUT,
  Eyebrow,
  MaskText,
  Reveal,
  useCalmMotion,
} from "./primitives";
import { cn } from "@/lib/utils";

const AUTO_MS = 5600;

const money = (n: number) =>
  `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* ------------------------------------------------------------------ */
/* Shared mock shell                                                   */
/* ------------------------------------------------------------------ */

function Mock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="w-full max-w-[420px] overflow-hidden rounded-[18px] bg-card ring-1 ring-black/5 shadow-[0_40px_90px_-32px_rgba(0,0,0,0.65)]">
      <div className="flex items-center gap-1.5 border-b border-line/70 bg-elevated/60 px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#FEBC2E]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28C840]" />
        <span className="ml-3 text-[11px] font-medium text-ink-muted">{title}</span>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 01 · Invoices                                                       */
/* ------------------------------------------------------------------ */

const INV_ITEMS = [
  { id: "a", name: "Brand identity system", price: "£1,200.00" },
  { id: "b", name: "Website development", price: "£3,400.00" },
  { id: "c", name: "Monthly retainer", price: "£220.00" },
];
const INV_STATUS = [
  { k: "draft", label: "Draft", dot: "bg-ink-muted" },
  { k: "sent", label: "Sent", dot: "bg-brass" },
  { k: "paid", label: "Paid", dot: "bg-positive" },
] as const;

function InvoicesMock() {
  const reduce = useCalmMotion();
  const [items, setItems] = useState(INV_ITEMS);
  const [status, setStatus] = useState(0);
  const [lift, setLift] = useState<string | null>(null);

  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setStatus((s) => (s + 1) % INV_STATUS.length), 2400);
    return () => clearInterval(t);
  }, [reduce]);

  useEffect(() => {
    if (reduce) return;
    let c = 0;
    const t = setInterval(() => {
      setItems((prev) => {
        const next = [...prev];
        const moved = next.pop();
        if (!moved) return prev;
        setLift(moved.id);
        c = window.setTimeout(() => setLift(null), 700);
        return [moved, ...next];
      });
    }, 3600);
    return () => {
      clearInterval(t);
      window.clearTimeout(c);
    };
  }, [reduce]);

  const s = INV_STATUS[status];

  return (
    <Mock title="New invoice">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brass-ink">
            Invoice
          </p>
          <p className="mt-1 font-display text-2xl leading-none text-ink">INV-26-0042</p>
        </div>
        <span className="inline-flex h-[22px] items-center overflow-hidden rounded-full bg-surface px-2.5 ring-1 ring-line">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={s.k}
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -12, opacity: 0 }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-[10px] font-semibold text-ink"
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} />
              {s.label}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>

      <div className="mt-4 space-y-2">
        {items.map((it) => (
          <motion.div
            key={it.id}
            layout
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            animate={{ scale: lift === it.id ? 1.02 : 1 }}
            className="flex items-center gap-3 rounded-xl border border-line bg-card px-3 py-2.5"
          >
            <span
              className={cn(
                "flex h-6 w-6 flex-none items-center justify-center rounded-md transition-colors",
                lift === it.id ? "bg-brass/12 text-brass-ink" : "bg-surface text-ink-muted"
              )}
            >
              <GripVertical className="h-3.5 w-3.5" />
            </span>
            <span className="flex-1 truncate text-[13px] font-medium text-ink">{it.name}</span>
            <span className="text-[13px] font-semibold tabular-nums text-ink">{it.price}</span>
          </motion.div>
        ))}
      </div>

      <div className="mt-4 flex items-end justify-between border-t border-dashed border-line pt-4">
        <span className="text-[11px] uppercase tracking-wider text-ink-muted">Total due</span>
        <p className="text-[26px] font-extrabold leading-none tracking-tight tabular-nums text-ink">
          <CountUp to={4820} prefix="£" decimals={2} duration={2} />
        </p>
      </div>
    </Mock>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · Clients                                                        */
/* ------------------------------------------------------------------ */

function ClientsMock() {
  return (
    <Mock title="Client · Northside Studio">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brass text-[13px] font-bold text-white">
          NS
        </span>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold text-ink">Northside Studio</p>
          <p className="truncate text-[12px] text-ink-muted">hello@northside.studio</p>
        </div>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink ring-1 ring-line">
          <span className="h-1.5 w-1.5 rounded-full bg-positive" /> Active
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {[
          ["VAT number", "GB 429 8851 07"],
          ["Payment terms", "14 days"],
          ["Billing city", "Manchester"],
          ["On file since", "Mar 2024"],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-surface px-3 py-2.5">
            <p className="text-[10px] uppercase tracking-wider text-ink-muted">{k}</p>
            <p className="mt-0.5 text-[13px] font-semibold text-ink">{v}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between rounded-xl border border-line px-3.5 py-3">
        <div>
          <p className="text-[11px] text-ink-muted">Billed to date</p>
          <p className="text-lg font-extrabold tabular-nums text-ink">
            <CountUp to={24500} prefix="£" duration={1.6} />
          </p>
        </div>
        <div className="flex h-9 items-end gap-1">
          {[40, 55, 48, 70, 62, 85, 78, 96].map((h, i) => (
            <motion.span
              key={i}
              initial={{ height: 0 }}
              whileInView={{ height: `${h}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 + i * 0.05, ease: EASE_OUT }}
              className={cn("w-[7px] rounded-[2px]", i === 7 ? "bg-brass" : "bg-brass/25")}
            />
          ))}
        </div>
      </div>
    </Mock>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · Expenses                                                       */
/* ------------------------------------------------------------------ */

const EXP_ROWS = [
  { n: "Figma — team", t: "Software", v: "£45.00" },
  { n: "Train to Leeds", t: "Travel", v: "£82.40" },
  { n: "Studio rent", t: "Fixed", v: "£950.00" },
];
const EXP_CATS = [
  { n: "Software", v: 34, c: "bg-brass" },
  { n: "Travel", v: 24, c: "bg-brass/60" },
  { n: "Office", v: 22, c: "bg-brass/35" },
  { n: "Other", v: 20, c: "bg-ink-muted/25" },
];

function ExpensesMock() {
  return (
    <Mock title="Expenses · October">
      <div className="space-y-1.5">
        {EXP_ROWS.map((e, i) => (
          <motion.div
            key={e.n}
            initial={{ opacity: 0, x: -8 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: 0.1 + i * 0.08, ease: EASE_OUT }}
            className="flex items-center gap-3 rounded-lg bg-surface px-3 py-2.5"
          >
            <Receipt className="h-4 w-4 flex-none text-brass-ink" />
            <span className="flex-1 truncate text-[13px] text-ink">{e.n}</span>
            <span className="rounded-full bg-elevated px-2 py-0.5 text-[10px] font-medium text-ink-muted">
              {e.t}
            </span>
            <span className="text-[13px] font-semibold tabular-nums text-ink-muted">{e.v}</span>
          </motion.div>
        ))}
      </div>

      <div className="mt-5 flex items-end justify-between">
        <span className="text-[11px] uppercase tracking-wider text-ink-muted">This month</span>
        <span className="text-lg font-extrabold tabular-nums text-ink">
          <CountUp to={2187} prefix="£" decimals={2} duration={1.6} />
        </span>
      </div>
      <div className="mt-2.5 flex h-2.5 w-full gap-1 overflow-hidden rounded-full">
        {EXP_CATS.map((c, i) => (
          <motion.span
            key={c.n}
            initial={{ width: 0 }}
            whileInView={{ width: `${c.v}%` }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.15 + i * 0.1, ease: EASE_OUT }}
            className={cn("h-full rounded-full", c.c)}
          />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5">
        {EXP_CATS.map((c) => (
          <span key={c.n} className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
            <span className={cn("h-2 w-2 rounded-[3px]", c.c)} />
            {c.n}
          </span>
        ))}
      </div>
    </Mock>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · Dashboard                                                      */
/* ------------------------------------------------------------------ */

function DashboardMock() {
  const path = "M0 92 L34 80 L68 84 L102 58 L136 64 L170 40 L204 46 L238 24 L272 30 L306 10";
  const area = `${path} L306 112 L0 112 Z`;
  const bars = [24, 20, 29, 17, 32, 26, 22, 28, 19, 25, 23, 31];
  return (
    <Mock title="Dashboard · 2026">
      <div className="grid grid-cols-3 gap-2.5">
        {[
          { l: "Revenue", v: 42600, up: true, d: "+18%" },
          { l: "Paid", v: 31200, up: true, d: "+12%" },
          { l: "Overdue", v: 2100, up: false, d: "−4%" },
        ].map((m, i) => (
          <motion.div
            key={m.l}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.15 + i * 0.08, ease: EASE_OUT }}
            className="rounded-xl bg-surface p-3"
          >
            <p className="text-[10px] font-medium text-ink-muted">{m.l}</p>
            <p className="mt-1 text-[16px] font-extrabold tracking-tight tabular-nums text-ink">
              <CountUp to={m.v} prefix="£" duration={1.5} />
            </p>
            <span
              className={cn(
                "mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold",
                m.up ? "text-positive" : "text-negative"
              )}
            >
              {m.up ? "▲" : "▼"} {m.d}
            </span>
          </motion.div>
        ))}
      </div>

      <div className="mt-3 rounded-xl border border-line p-3.5">
        <div className="mb-2 flex items-center justify-between text-[11px]">
          <span className="font-semibold text-ink">Revenue trend</span>
          <span className="flex items-center gap-2.5 text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-brass" /> Revenue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-ink-muted/45" /> Expenses
            </span>
          </span>
        </div>
        <div className="relative h-[112px] w-full">
          <div className="absolute inset-0 flex items-end gap-1.5">
            {bars.map((h, i) => (
              <motion.span
                key={i}
                initial={{ height: 0 }}
                whileInView={{ height: `${h * 2.5}%` }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.15 + i * 0.04, ease: EASE_OUT }}
                className="w-full rounded-t-[3px] bg-ink-muted/[0.18]"
              />
            ))}
          </div>
          <svg viewBox="0 0 306 112" preserveAspectRatio="none" className="relative h-full w-full">
            <defs>
              <linearGradient id="mv-mod-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--brass)" stopOpacity="0.28" />
                <stop offset="100%" stopColor="var(--brass)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <motion.path
              d={area}
              fill="url(#mv-mod-area)"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1, delay: 0.6 }}
            />
            <motion.path
              d={path}
              fill="none"
              stroke="var(--brass)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.5, ease: EASE_OUT }}
            />
          </svg>
        </div>
      </div>
    </Mock>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · Send & PDF                                                     */
/* ------------------------------------------------------------------ */

function SendMock() {
  return (
    <Mock title="Send invoice">
      <div className="flex items-center gap-2 border-b border-line pb-3 text-[12px] text-ink-muted">
        <Mail className="h-3.5 w-3.5 text-brass-ink" /> New message
      </div>
      <dl className="mt-3 space-y-2 text-[12px]">
        {[
          ["To", "hello@northside.studio"],
          ["Subject", "Invoice INV-26-0042 from MYNVOICE"],
        ].map(([k, v]) => (
          <div key={k} className="flex gap-3 border-b border-line/70 pb-2">
            <dt className="w-14 flex-none text-ink-muted">{k}</dt>
            <dd className="truncate font-medium text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-surface px-3 py-2 text-[12px] font-medium text-ink">
        <Paperclip className="h-3.5 w-3.5 text-brass-ink" />
        INV-26-0042.pdf <span className="text-ink-muted">· 214 KB</span>
      </div>

      <div className="relative mt-4 h-[96px] overflow-hidden rounded-xl bg-surface">
        <svg viewBox="0 0 300 96" className="absolute inset-0 h-full w-full">
          <motion.path
            d="M18 74 C 90 74, 150 18, 282 22"
            fill="none"
            stroke="var(--brass-soft)"
            strokeWidth="1.5"
            strokeDasharray="4 5"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, delay: 0.35, ease: EASE_OUT }}
          />
        </svg>
        <motion.span
          className="absolute left-2 top-[60px] flex h-8 w-8 items-center justify-center rounded-full bg-brass text-white"
          initial={{ x: 0, y: 0, rotate: 0 }}
          whileInView={{ x: [0, 90, 176, 258], y: [0, -14, -42, -54], rotate: [0, -12, -22, -18] }}
          viewport={{ once: true }}
          transition={{ duration: 1.3, delay: 0.35, ease: EASE_OUT }}
        >
          <Send className="h-3.5 w-3.5" />
        </motion.span>
        <motion.span
          initial={{ opacity: 0, scale: 0.8 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 1.5, duration: 0.4, ease: EASE_OUT }}
          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1 text-[11px] font-semibold text-ink ring-1 ring-line"
        >
          <Check className="h-3 w-3 text-positive" /> Delivered
        </motion.span>
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-line px-3 py-2.5 text-[12px] text-ink-muted">
        <Mail className="h-3.5 w-3.5 flex-none text-brass-ink" />
        A copy lands in your own inbox automatically
      </div>
    </Mock>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · Multi-currency                                                 */
/* ------------------------------------------------------------------ */

const CURR = [
  { s: "£", n: "12,480", c: "GBP" },
  { s: "€", n: "14,610", c: "EUR" },
  { s: "$", n: "15,940", c: "USD" },
];

function CurrencyMock() {
  const reduce = useCalmMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((v) => (v + 1) % CURR.length), 2200);
    return () => clearInterval(t);
  }, [reduce]);
  const m = CURR[i];
  return (
    <Mock title="Invoice currency">
      <p className="text-[11px] uppercase tracking-wider text-ink-muted">Total, billed in</p>
      <div className="mt-2 flex h-14 items-baseline gap-2 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={m.c}
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -30, opacity: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT }}
            className="font-display text-[46px] leading-none tracking-tight tabular-nums text-ink"
          >
            {m.s}
            {m.n}
          </motion.span>
        </AnimatePresence>
        <span className="text-[11px] font-semibold uppercase tracking-widest text-brass-ink">
          {m.c}
        </span>
      </div>

      <div className="mt-5 space-y-2">
        {CURR.map((c, idx) => (
          <div
            key={c.c}
            className={cn(
              "flex items-center justify-between rounded-xl border px-3.5 py-2.5 transition-colors",
              idx === i ? "border-brass-soft/60 bg-brass/[0.05]" : "border-line"
            )}
          >
            <span className="inline-flex items-center gap-2.5">
              <span
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full text-[13px] font-bold",
                  idx === i ? "bg-brass text-white" : "bg-surface text-ink-muted"
                )}
              >
                {c.s}
              </span>
              <span className="text-[13px] font-semibold text-ink">{c.c}</span>
            </span>
            <span className="text-[13px] font-semibold tabular-nums text-ink">
              {c.s}
              {c.n}
            </span>
          </div>
        ))}
      </div>
    </Mock>
  );
}

/* ------------------------------------------------------------------ */
/* Module registry                                                     */
/* ------------------------------------------------------------------ */

type Callout = { label: string; at: "tl" | "tr" | "bl" | "br" };

const MODULES: {
  id: string;
  n: string;
  icon: React.ComponentType<{ className?: string }>;
  name: string;
  one: string;
  body: string;
  mock: ReactNode;
  callouts: Callout[];
}[] = [
  {
    id: "invoices",
    n: "01",
    icon: FileText,
    name: "Invoices",
    one: "Build one in under a minute.",
    body: "Drag line items into order, watch subtotals, VAT and discounts recalculate as you type, save drafts, and duplicate last month's invoice in a click. Every invoice walks a clean lifecycle — draft, sent, paid, overdue.",
    mock: <InvoicesMock />,
    callouts: [
      { label: "Drag to reorder", at: "tl" },
      { label: "Totals calculate live", at: "br" },
    ],
  },
  {
    id: "clients",
    n: "02",
    icon: Users,
    name: "Clients",
    one: "Saved once, reused forever.",
    body: "Addresses, contacts, VAT numbers and payment terms live on each client and drop onto every invoice you ever send them. See everything you've billed a client at a glance, with their history on one screen.",
    mock: <ClientsMock />,
    callouts: [
      { label: "Tax details on file", at: "tr" },
      { label: "Full billing history", at: "bl" },
    ],
  },
  {
    id: "expenses",
    n: "03",
    icon: Wallet,
    name: "Expenses",
    one: "Every cost, tidily tracked.",
    body: "Log fixed and variable costs against your own categories, and watch month-by-month totals that actually add up. The money going out is as clear as the money coming in — no spreadsheet required.",
    mock: <ExpensesMock />,
    callouts: [
      { label: "Your own categories", at: "tr" },
      { label: "Fixed vs variable", at: "bl" },
    ],
  },
  {
    id: "dashboard",
    n: "04",
    icon: BarChart3,
    name: "Dashboard",
    one: "Know where you stand.",
    body: "Revenue against expenses, paid versus unpaid, and receivables ageing before your client even notices — on one calm screen that respects your attention. Look once, understand, get back to the work.",
    mock: <DashboardMock />,
    callouts: [
      { label: "Revenue vs expenses", at: "tl" },
      { label: "Receivables ageing", at: "br" },
    ],
  },
  {
    id: "send",
    n: "05",
    icon: Mail,
    name: "Send & PDF",
    one: "One click. PDF attached.",
    body: "A clean, branded PDF carries your logo and company details, goes out on a tidy email, and a copy lands in your own inbox for the paper trail — so you always have the record without cc-ing yourself.",
    mock: <SendMock />,
    callouts: [
      { label: "Branded PDF attached", at: "tr" },
      { label: "Copy to your inbox", at: "bl" },
    ],
  },
  {
    id: "currency",
    n: "06",
    icon: Coins,
    name: "Multi-currency",
    one: "Bill the world, cleanly.",
    body: "Invoice in pounds, euros or dollars, chosen per invoice. Your dashboard and reports keep the currency beside every figure, so nothing that shouldn't be added together ever silently is.",
    mock: <CurrencyMock />,
    callouts: [
      { label: "GBP · EUR · USD", at: "tl" },
      { label: "Never silently summed", at: "br" },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Callout chip                                                        */
/* ------------------------------------------------------------------ */

const CALLOUT_POS: Record<Callout["at"], string> = {
  tl: "left-4 top-4 sm:left-6 sm:top-8",
  tr: "right-4 top-4 sm:right-6 sm:top-8",
  bl: "left-4 bottom-4 sm:left-6 sm:bottom-8",
  br: "right-4 bottom-4 sm:right-6 sm:bottom-8",
};

function CalloutChip({ c, delay }: { c: Callout; delay: number }) {
  const left = c.at === "tl" || c.at === "bl";
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.5, delay, ease: EASE_OUT }}
      className={cn(
        "pointer-events-none absolute z-20 hidden items-center gap-2 sm:flex",
        CALLOUT_POS[c.at],
        left ? "flex-row" : "flex-row-reverse"
      )}
    >
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[10.5px] font-medium text-white/80 backdrop-blur">
        <span className="h-1.5 w-1.5 rounded-full bg-brass-on-dark" />
        {c.label}
      </span>
      <span className="h-px w-6 bg-gradient-to-r from-brass-on-dark/60 to-transparent" />
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Section                                                             */
/* ------------------------------------------------------------------ */

export function Modules() {
  const reduce = useCalmMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reduce || paused) return;
    const t = setTimeout(() => setActive((a) => (a + 1) % MODULES.length), AUTO_MS);
    return () => clearTimeout(t);
  }, [active, paused, reduce]);

  const m = MODULES[active];

  return (
    <section id="modules" className="relative overflow-hidden bg-surface py-24 lg:py-32">
      <div className="mx-auto max-w-6xl px-5">
        <div className="max-w-2xl">
          <Eyebrow>Every module, up close</Eyebrow>
          <MaskText
            as="h2"
            className="mt-5 text-[clamp(2rem,4.6vw,3.4rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-ink"
            words={[
              "One",
              "tool",
              "for",
              { w: "the", br: true },
              "whole",
              {
                w: "money side.",
                className: "font-display font-normal italic text-brass-ink",
              },
            ]}
          />
          <Reveal delay={0.12}>
            <p className="mt-5 text-[17px] leading-relaxed text-ink-muted">
              Not a wall of settings — a handful of modules that each do one
              thing beautifully, and hand off to the next without you lifting a
              finger. Here is the whole product, one piece at a time.
            </p>
          </Reveal>
        </div>

        <div className="mt-14 grid items-center gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:gap-12">
          {/* ── module list ─────────────────────────────────────── */}
          <div className="flex flex-col gap-2">
            {MODULES.map((mod, i) => {
              const on = i === active;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setActive(i)}
                  className={cn(
                    "group relative overflow-hidden rounded-2xl p-4 text-left transition-colors sm:p-5",
                    on ? "bg-card ring-1 ring-brass-soft/40 shadow-card" : "hover:bg-elevated/60"
                  )}
                >
                  <div className="flex items-start gap-4">
                    <span
                      className={cn(
                        "mt-0.5 font-display text-2xl leading-none transition-colors",
                        on ? "text-brass-ink" : "text-ink-muted/50"
                      )}
                    >
                      {mod.n}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 inline-flex h-9 w-9 flex-none items-center justify-center rounded-xl ring-1 transition-colors",
                        on
                          ? "bg-brass/[0.08] text-brass-ink ring-brass/15"
                          : "bg-surface text-ink-muted ring-line"
                      )}
                    >
                      <mod.icon className="h-[17px] w-[17px]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          "text-[15.5px] font-bold tracking-[-0.01em] transition-colors",
                          on ? "text-ink" : "text-ink group-hover:text-brass-ink"
                        )}
                      >
                        {mod.name}
                      </p>
                      <AnimatePresence initial={false}>
                        {on ? (
                          <motion.p
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.35, ease: EASE_OUT }}
                            className="overflow-hidden text-[13px] leading-relaxed text-ink-muted"
                          >
                            <span className="block pt-1.5">{mod.body}</span>
                          </motion.p>
                        ) : (
                          <p className="truncate text-[13px] text-ink-muted">{mod.one}</p>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* auto-advance progress */}
                  {on && !reduce && !paused ? (
                    <motion.span
                      key={active}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: AUTO_MS / 1000, ease: "linear" }}
                      className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-brass/60"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* ── the stage ───────────────────────────────────────── */}
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div className="relative isolate overflow-hidden rounded-[28px] bg-graphite p-6 ring-1 ring-white/10 shadow-[0_60px_120px_-50px_rgba(0,0,0,0.9)] sm:p-10">
              {/* ambient stage light */}
              <div
                aria-hidden
                className="pointer-events-none absolute left-1/2 top-0 h-[60%] w-[80%] -translate-x-1/2 rounded-full blur-[90px]"
                style={{ background: "radial-gradient(circle, rgba(199,154,91,0.20), transparent 70%)" }}
              />
              {/* perspective floor grid */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3"
                style={{
                  backgroundImage:
                    "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
                  backgroundSize: "40px 40px",
                  maskImage: "linear-gradient(transparent, black)",
                  WebkitMaskImage: "linear-gradient(transparent, black)",
                }}
              />
              {/* slow specular sweep */}
              {!reduce ? (
                <motion.div
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 -left-1/3 z-10 w-1/3 skew-x-[-18deg]"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent)",
                  }}
                  animate={{ x: ["0%", "420%"] }}
                  transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", repeatDelay: 2.5 }}
                />
              ) : null}

              {/* stage content + reflection */}
              <div className="relative z-10 flex min-h-[380px] flex-col items-center justify-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 26, scale: 0.95, filter: "blur(10px)" }}
                    animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -22, scale: 0.97, filter: "blur(8px)" }}
                    transition={{ duration: 0.55, ease: EASE_OUT }}
                    className="flex w-full flex-col items-center"
                  >
                    {m.mock}
                    {/* floor reflection */}
                    <div
                      aria-hidden
                      className="relative mt-1 hidden h-16 w-full max-w-[420px] overflow-hidden opacity-25 blur-[1px] sm:block"
                      style={{
                        maskImage: "linear-gradient(black, transparent 85%)",
                        WebkitMaskImage: "linear-gradient(black, transparent 85%)",
                        transform: "scaleY(-1)",
                      }}
                    >
                      {m.mock}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* spec callouts */}
              <AnimatePresence mode="wait">
                <motion.div key={m.id + "-c"} className="absolute inset-0">
                  {m.callouts.map((c, i) => (
                    <CalloutChip key={c.label} c={c} delay={0.3 + i * 0.12} />
                  ))}
                </motion.div>
              </AnimatePresence>

              {/* module caption */}
              <div className="relative z-20 mt-6 border-t border-white/[0.08] pt-5">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={m.id + "-cap"}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.4, ease: EASE_OUT }}
                    className="flex items-center gap-3"
                  >
                    <span className="font-display text-xl text-brass-on-dark">{m.n}</span>
                    <span className="h-px w-5 bg-brass-on-dark/40" />
                    <span className="text-[13px] font-semibold text-white">{m.name}</span>
                    <span className="hidden text-[13px] text-white/45 sm:inline">— {m.one}</span>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
