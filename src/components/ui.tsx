import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Aurora } from "@/components/decor";

export function EmptyState({ icon, title, children, action }: { icon?: React.ReactNode; title: string; children?: React.ReactNode; action?: { href: string; label: string } }) {
  return (
    <div className="bg-dots relative flex flex-col items-center overflow-hidden rounded-3xl border border-dashed border-line-strong px-6 py-16 text-center">
      <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-2/3 -translate-x-1/2 rounded-full bg-accent/25 blur-3xl" aria-hidden />
      {icon && (
        <div className="relative mb-4 inline-flex size-14 items-center justify-center rounded-2xl border border-line bg-surface text-accent shadow-sm">{icon}</div>
      )}
      <h3 className="relative text-base font-semibold tracking-tight">{title}</h3>
      {children && <div className="relative mt-1.5 max-w-md text-sm text-muted">{children}</div>}
      {action && (
        <Link href={action.href} className="btn-primary press mt-5 inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold">
          {action.label} <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      )}
    </div>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
      <span className="h-[2px] w-6 rounded-full bg-gradient-to-r from-accent to-accent-3" aria-hidden />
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
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  href?: string;
  hrefLabel?: string;
  icon?: React.ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="reveal mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
      <div className="min-w-0">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h2 className="font-display mt-2 flex items-center gap-2.5 text-[26px] uppercase leading-[1.02] tracking-[0.01em] text-balance sm:text-[34px]">
          {icon && (
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface shadow-sm">{icon}</span>
          )}
          {title}
        </h2>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="btn-ghost press group inline-flex h-10 shrink-0 items-center gap-1.5 self-start rounded-xl px-4 text-sm font-medium text-fg-2 sm:self-auto"
        >
          <span className="flex items-center gap-1.5">
            {hrefLabel} <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </Link>
      )}
    </div>
  );
}

export function PageHeader({ title, description, children, eyebrow }: { title: React.ReactNode; description?: React.ReactNode; children?: React.ReactNode; eyebrow?: string }) {
  return (
    <div className="noise relative -mt-16 overflow-hidden border-b border-line pt-16">
      <div className="blueprint parallax-far pointer-events-none absolute inset-0" aria-hidden />
      <Aurora className="parallax-far" />
      <div className="hero-spotlight pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6">
        <div className="animate-fade-up">
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h1 className="font-display mt-3 text-[34px] uppercase leading-[1.0] tracking-[0.01em] text-balance sm:text-[54px]">{title}</h1>
          {description && <p className="mt-3 max-w-2xl text-sm leading-6 text-fg-2 sm:text-base">{description}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}
