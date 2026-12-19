"use client";

import Link from "next/link";
import { ArrowRight, Compass, Download, GraduationCap, Layers, ShieldCheck, Sparkles, X, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { ScoutRobot } from "@/components/scout-robot";

interface Card {
  icon: LucideIcon;
  title: string;
  body: string;
}

const CARDS: Card[] = [
  {
    icon: Compass,
    title: "Find repositories without the guesswork",
    body: "RepoHunt sorts GitHub into 37 plain-English categories across app building, infrastructure, AI, dev tools and open source. Pick what you are building and see what exists — no perfect search term required.",
  },
  {
    icon: GraduationCap,
    title: "No Git or GitHub experience needed",
    body: "Every category explains in one line what that area is for, and each repository page spells out stars, licence, last code push and warnings in everyday language. You do not need to know Git commands or GitHub search syntax to begin.",
  },
  {
    icon: Download,
    title: "Copy or download in one tap",
    body: "Copy a repository's GitHub link straight into your prompt or notes, or download the official source ZIP from GitHub. Nothing is run automatically, and bookmarks stay in your browser — no account needed.",
  },
  {
    icon: Layers,
    title: "Every kind of repository",
    body: "Full apps, SaaS starter kits, UI components, databases, deployment tools, security scanners, AI agents, MCP servers, coding harnesses, CLI utilities and more — filtered to active, non-fork projects with real licences.",
  },
  {
    icon: ShieldCheck,
    title: "Check the facts before you trust",
    body: "Licence, last code push and archived status sit on every card. Popular is not the same as safe: read the licence and README before you ship anything, and treat missing licences as no permission to reuse.",
  },
];

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const emptySubscribe = () => () => {};

function useIsClient() {
  return useSyncExternalStore(emptySubscribe, () => true, () => false);
}

export function AboutGuide() {
  const [open, setOpen] = useState(false);
  const isClient = useIsClient();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const openFrom = useCallback((el: HTMLButtonElement | null) => {
    openerRef.current = el;
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    const target = openerRef.current ?? triggerRef.current;
    requestAnimationFrame(() => target?.focus());
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => dialogRef.current?.focus(), 0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey) {
          if (!active || active === first || active === dialogRef.current) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  return (
    <section className="about-guide funky-card relative overflow-hidden rounded-3xl border border-line p-5 sm:p-7" aria-labelledby="about-guide-title">
      <span className="card-rail" aria-hidden="true" />
      <div className="relative flex flex-col items-center gap-5 text-center sm:flex-row sm:gap-7 sm:text-left">
        <button
          ref={triggerRef}
          type="button"
          onClick={(e) => openFrom(e.currentTarget)}
          aria-label="Ask Scout how RepoHunt works"
          aria-haspopup="dialog"
          className="guide-bot-btn press touch-manipulation relative shrink-0 rounded-[1.75rem] border border-line bg-surface/70 p-2"
        >
          <span className="guide-bot-halo" aria-hidden="true" />
          <ScoutRobot />
        </button>
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-brand">
            <Sparkles className="size-3.5" aria-hidden="true" /> Scout&apos;s field guide
          </span>
          <h2 id="about-guide-title" className="mt-2 scroll-mt-24 text-xl font-semibold tracking-tight text-balance sm:text-2xl">
            New here? <span className="font-serif font-normal italic text-hero-grad">Tap Scout</span> to see how RepoHunt helps.
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted text-pretty">
            Five quick cards on finding repositories, copying or downloading them, and knowing what you are getting — no Git knowledge required.
          </p>
          <button
            type="button"
            onClick={(e) => openFrom(e.currentTarget)}
            aria-haspopup="dialog"
            className="btn-primary press touch-manipulation mt-4 inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold"
          >
            Explain RepoHunt <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {open && isClient
        ? createPortal(
            <div
              data-lenis-prevent
              className="animate-fade-in fixed inset-0 z-[80] flex items-end justify-center overflow-hidden overscroll-contain bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) close();
              }}
            >
              <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="guide-dialog-title"
                tabIndex={-1}
                data-lenis-prevent
                className="animate-modal-in relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden overscroll-contain rounded-t-3xl border border-line-strong bg-bg shadow-[0_32px_90px_-24px_rgba(0,0,0,0.85)] focus:outline-none sm:rounded-3xl"
                onMouseDown={(e) => e.stopPropagation()}
              >
                <div className="flex shrink-0 items-start gap-3 border-b border-line px-4 py-4 sm:px-6">
                  <span className="mt-0.5 hidden size-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2 text-brand sm:inline-flex">
                    <Sparkles className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 id="guide-dialog-title" className="text-base font-semibold tracking-tight text-balance sm:text-lg">
                      How RepoHunt helps you ship
                    </h2>
                    <p className="mt-0.5 text-xs text-muted text-pretty sm:text-sm">Scout&apos;s five-card tour — tap anywhere outside or press Esc to close.</p>
                  </div>
                  <button
                    type="button"
                    onClick={close}
                    aria-label="Close guide"
                    className="press touch-manipulation inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface-2 text-fg-2 transition-colors hover:border-fg hover:bg-surface-3 hover:text-fg"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>

                <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3.5 sm:px-6">
                  <ul className="guide-cards grid gap-2.5 sm:grid-cols-2">
                    {CARDS.map((card) => (
                      <li key={card.title} className="min-w-0 rounded-2xl border border-line bg-surface p-3.5 last:sm:col-span-2">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-2 text-brand">
                            <card.icon className="size-4" aria-hidden="true" />
                          </span>
                          <h3 className="min-w-0 text-sm font-semibold tracking-tight text-balance">{card.title}</h3>
                        </div>
                        <p className="mt-2 break-words text-xs leading-relaxed text-muted text-pretty sm:text-[13px]">{card.body}</p>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-line px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-3">
                  <button
                    type="button"
                    onClick={close}
                    className="press touch-manipulation inline-flex h-10 items-center rounded-xl border border-line-strong bg-surface px-4 text-sm font-medium text-fg-2 transition-colors hover:border-fg hover:bg-surface-2 hover:text-fg"
                  >
                    Close
                  </button>
                  <Link
                    href="/explore"
                    onClick={close}
                    className="btn-primary press touch-manipulation inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold"
                  >
                    Start exploring <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </section>
  );
}
