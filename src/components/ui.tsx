import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function EmptyState({
  icon,
  title,
  children,
  action,
  headingAs = "h2",
}: {
  icon?: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  action?: { href: string; label: string };
  headingAs?: "h1" | "h2" | "h3";
}) {
  const Heading = headingAs;
  return (
    <div className="bg-dots relative flex flex-col items-center overflow-hidden rounded-3xl border border-dashed border-line-strong px-6 py-16 text-center">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-44 opacity-50"
        style={{ background: "radial-gradient(ellipse 60% 80% at 50% 0%, var(--glow), transparent 72%)" }}
        aria-hidden="true"
      />
      {icon ? (
        <div className="relative mb-4 inline-flex size-14 items-center justify-center rounded-2xl border border-line bg-surface text-accent shadow-sm">{icon}</div>
      ) : null}
      <Heading className="relative text-base font-semibold tracking-tight text-balance">{title}</Heading>
      {children ? <div className="relative mt-1.5 max-w-md text-sm text-muted text-pretty">{children}</div> : null}
      {action ? (
        <Link href={action.href} className="btn-primary press touch-manipulation mt-5 inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold">
          {action.label} <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
      <span className="h-[2px] w-6 rounded-full bg-gradient-to-r from-accent to-accent-3" aria-hidden="true" />
      {children}
    </p>
  );
}

export function SectionHeader({
  title,
  description,
  href,
  hrefLabel = "View all",
  icon,
  eyebrow,
  headingId,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  href?: string;
  hrefLabel?: string;
  icon?: React.ReactNode;
  eyebrow?: string;
  headingId?: string;
}) {
  return (
    <div className="reveal mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
      <div className="min-w-0">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <h2
          id={headingId}
          className="font-display mt-2 flex scroll-mt-24 items-center gap-2.5 text-[26px] uppercase leading-[1.02] tracking-[0.01em] text-balance sm:text-[34px]"
        >
          {icon ? (
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface shadow-sm">{icon}</span>
          ) : null}
          <span className="min-w-0">{title}</span>
        </h2>
        {description ? <p className="mt-1.5 max-w-2xl text-sm text-muted text-pretty">{description}</p> : null}
      </div>
      {href ? (
        <Link
          href={href}
          className="btn-ghost press touch-manipulation group inline-flex h-10 shrink-0 items-center gap-1.5 self-start rounded-xl px-4 text-sm font-medium sm:self-auto"
        >
          <span className="flex items-center gap-1.5">
            {hrefLabel} <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </Link>
      ) : null}
    </div>
  );
}

export function PageHeader({ title, description, children, eyebrow }: { title: React.ReactNode; description?: React.ReactNode; children?: React.ReactNode; eyebrow?: string }) {
  return (
    <div className="relative -mt-16 overflow-hidden border-b border-line pt-16">
      <div className="blueprint pointer-events-none absolute inset-0" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(ellipse 68% 58% at 50% -12%, var(--glow), transparent 72%)" }}
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6">
        <div className="animate-fade-up min-w-0">
          {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
          <h1 className="font-display mt-3 break-words text-[34px] uppercase leading-[1.0] tracking-[0.01em] text-balance sm:text-[54px]">{title}</h1>
          {description ? <p className="mt-3 max-w-2xl text-sm leading-6 text-fg-2 text-pretty sm:text-base">{description}</p> : null}
        </div>
        {children}
      </div>
    </div>
  );
}
