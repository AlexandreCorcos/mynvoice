"use client";

/* =========================================================================
   One connected system — the "tech glow" node diagram.

   Every module feeds one core, and this draws it literally: module tiles
   wired to a central MYNVOICE mark, with brass light pulses racing inward
   along the connectors. When an invoice is paid or an expense logged, the
   dashboard already knows — there are no silos to reconcile.

   Reference: the AI Style Atlas "Tech Glow Explainer" look (perspective
   grid, icon tiles wired into node diagrams, light pulses racing along the
   connectors, bloom on everything bright) — in Graphite & Brass. Brass is
   the glow and the pulse, never a fill.
   ========================================================================= */

import {
  ArrowUpRight,
  BarChart3,
  Coins,
  FileText,
  Github,
  Mail,
  Receipt,
  ServerCog,
  Users,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { Eyebrow, Grain, GridLines, MaskText, Reveal, useCalmMotion } from "./primitives";

/* viewBox the diagram is authored in */
const W = 1000;
const H = 620;
const CX = W / 2;
const CY = H / 2;

type Node = {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  x: number;
  y: number;
};

const NODES: Node[] = [
  { id: "invoices", label: "Invoices", icon: FileText, x: 170, y: 120 },
  { id: "clients", label: "Clients", icon: Users, x: 830, y: 120 },
  { id: "expenses", label: "Expenses", icon: Receipt, x: 90, y: 330 },
  { id: "dashboard", label: "Dashboard", icon: BarChart3, x: 910, y: 330 },
  { id: "send", label: "Send & PDF", icon: Mail, x: 300, y: 540 },
  { id: "currency", label: "Currency", icon: Coins, x: 700, y: 540 },
];

/* A gentle curve from a node into the core. */
function curve(x: number, y: number) {
  const mx = (x + CX) / 2;
  const my = (y + CY) / 2;
  const ctrlX = mx + (CY - y) * 0.12;
  const ctrlY = my + (x - CX) * 0.12;
  return `M ${x} ${y} Q ${ctrlX} ${ctrlY} ${CX} ${CY}`;
}

export function System() {
  const reduce = useCalmMotion();

  return (
    <section className="relative isolate overflow-hidden bg-graphite py-24 lg:py-32">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <GridLines
          size={64}
          colour="rgba(255,255,255,0.04)"
          mask="radial-gradient(ellipse 70% 60% at 50% 45%, black 25%, transparent 78%)"
        />
        <Grain opacity={0.045} />
        <div
          className="absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[130px]"
          style={{ background: "radial-gradient(circle, rgba(199,154,91,0.18), transparent 70%)" }}
        />
      </div>

      <div className="relative mx-auto max-w-6xl px-5">
        <div className="mx-auto max-w-2xl text-center">
          <Reveal>
            <Eyebrow tone="dark" className="justify-center">
              One connected system
            </Eyebrow>
          </Reveal>
          <MaskText
            as="h2"
            className="mt-5 text-[clamp(2rem,4.6vw,3.4rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-white"
            words={[
              "Everything",
              "talks",
              "to",
              {
                w: "everything.",
                className: "font-display font-normal italic text-brass-on-dark",
              },
            ]}
          />
          <Reveal delay={0.12}>
            <p className="mx-auto mt-5 max-w-xl text-[16.5px] leading-relaxed text-white/55">
              Mark an invoice paid and the dashboard already knows. Log an
              expense and the month-end total moves. Every module feeds one
              core — nothing to export, import or reconcile by hand.
            </p>
          </Reveal>
        </div>

        {/* ── the diagram ─────────────────────────────────────────── */}
        <Reveal delay={0.1} className="mt-14">
          <div
            className="relative mx-auto w-full max-w-4xl"
            style={{ aspectRatio: `${W} / ${H}` }}
          >
            {/* connectors + pulses */}
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="absolute inset-0 h-full w-full overflow-visible"
              aria-hidden
            >
              <defs>
                <radialGradient id="mv-core-glow">
                  <stop offset="0%" stopColor="rgba(199,154,91,0.5)" />
                  <stop offset="100%" stopColor="rgba(199,154,91,0)" />
                </radialGradient>
              </defs>

              {NODES.map((n) => {
                const d = curve(n.x, n.y);
                return (
                  <g key={n.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke="rgba(199,154,91,0.22)"
                      strokeWidth={1.5}
                      strokeLinecap="round"
                    />
                    {!reduce ? (
                      <circle r={3.5} fill="#C79A5B">
                        <animateMotion
                          dur={`${2.4 + (n.x % 7) * 0.14}s`}
                          begin={`${(n.y % 11) * 0.12}s`}
                          repeatCount="indefinite"
                          path={d}
                          keyPoints="0;1"
                          keyTimes="0;1"
                          calcMode="linear"
                        />
                        <animate
                          attributeName="opacity"
                          dur={`${2.4 + (n.x % 7) * 0.14}s`}
                          begin={`${(n.y % 11) * 0.12}s`}
                          values="0;1;1;0"
                          keyTimes="0;0.15;0.8;1"
                          repeatCount="indefinite"
                        />
                      </circle>
                    ) : null}
                  </g>
                );
              })}

              {/* core glow */}
              <circle cx={CX} cy={CY} r={120} fill="url(#mv-core-glow)">
                {!reduce ? (
                  <animate
                    attributeName="r"
                    values="110;130;110"
                    dur="4s"
                    repeatCount="indefinite"
                  />
                ) : null}
              </circle>
            </svg>

            {/* module tiles */}
            {NODES.map((n) => (
              <div
                key={n.id}
                className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2"
                style={{ left: `${(n.x / W) * 100}%`, top: `${(n.y / H) * 100}%` }}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-brass-on-dark backdrop-blur-sm transition-colors hover:border-brass-on-dark/40 sm:h-14 sm:w-14">
                  <n.icon className="h-5 w-5 sm:h-[22px] sm:w-[22px]" />
                </span>
                <span className="whitespace-nowrap text-[11px] font-semibold text-white/70 sm:text-[12.5px]">
                  {n.label}
                </span>
              </div>
            ))}

            {/* the core */}
            <div
              className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
              style={{ left: "50%", top: "50%" }}
            >
              <div className="relative flex h-20 w-20 items-center justify-center rounded-[22px] bg-graphite-soft ring-1 ring-white/12 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.9)] sm:h-24 sm:w-24">
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-[22px] ring-1 ring-brass-on-dark/30"
                />
                <LogoMark variant="bare" size={44} />
              </div>
            </div>
          </div>
        </Reveal>

        {/* ── and it's all yours to run ───────────────────────────── */}
        <Reveal delay={0.16} className="mt-16">
          <div className="relative overflow-hidden rounded-[22px] border border-white/[0.08] bg-white/[0.03] p-8 backdrop-blur sm:p-10">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-[100px]"
              style={{ background: "radial-gradient(circle, rgba(199,154,91,0.22), transparent 70%)" }}
            />
            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-lg">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.06] text-brass-on-dark ring-1 ring-white/10">
                  <ServerCog className="h-[18px] w-[18px]" />
                </span>
                <h3 className="mt-5 text-2xl font-extrabold tracking-[-0.02em] text-white">
                  And the whole core is yours to run.
                </h3>
                <p className="mt-2.5 text-[14.5px] leading-relaxed text-white/50">
                  MYNVOICE is MIT licensed and open on GitHub. Use our hosting
                  for free, or put the same Docker setup on your own box and keep
                  every byte of your business under your roof.
                </p>
                <a
                  href="https://github.com/AlexandreCorcos/mynvoice"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group mt-6 inline-flex items-center gap-2 rounded-full border border-white/12 px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:border-white/30 hover:bg-white/5"
                >
                  <Github className="h-4 w-4" />
                  Browse the repository
                  <ArrowUpRight className="h-3.5 w-3.5 text-brass-on-dark transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </div>

              <div className="w-full max-w-sm rounded-xl border border-white/10 bg-black/25 p-4 font-mono text-[12px] leading-6 text-white/60">
                <p className="text-white/30"># up and running in one command</p>
                <p>
                  <span className="text-brass-on-dark">$</span> git clone
                  github.com/…/mynvoice
                </p>
                <p>
                  <span className="text-brass-on-dark">$</span> docker compose up
                </p>
                <p className="text-positive-on-dark">✓ ready on http://localhost:3000</p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>

      <div className="hairline-brass absolute inset-x-0 bottom-0" />
    </section>
  );
}
