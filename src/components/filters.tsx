"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

export interface Option {
  value: string;
  label: string;
  count?: number;
}

/** A labelled <select> bound to one URL search parameter. */
export function ParamSelect({ name, label, options, allLabel, resets = [] }: { name: string; label: string; options: Option[]; allLabel: string; resets?: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const current = params.get(name) ?? "";

  const onChange = (value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    next.delete("page");
    for (const r of resets) next.delete(r);
    start(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  };

  return (
    <label className="block">
      <span className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-muted">{label}</span>
      <select
        value={current}
        onChange={(e) => onChange(e.target.value)}
        className={`h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none transition-[border-color,box-shadow,transform] hover:-translate-y-px hover:border-line-strong focus:border-accent focus:shadow-[0_0_0_4px_var(--accent-soft)] ${pending ? "opacity-60" : ""}`}
      >
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
            {typeof o.count === "number" ? ` (${o.count})` : ""}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Segmented links (tabs) bound to one URL parameter. */
export function ParamTabs({ name, options, allLabel }: { name: string; options: Option[]; allLabel?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [, start] = useTransition();
  const current = params.get(name) ?? "";
  const set = (value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    next.delete("page");
    start(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  };
  const all = allLabel ? [{ value: "", label: allLabel }, ...options] : options;
  return (
    <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2" role="tablist">
      {all.map((o) => {
        const on = current === o.value;
        return (
          <button
            key={o.value || "all"}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => set(o.value)}
            className={`press shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
              on
                ? "border-transparent bg-gradient-to-br from-accent to-accent-3 text-white shadow-[0_10px_24px_-14px_var(--ring)]"
                : "border-line bg-surface text-fg-2 hover:-translate-y-px hover:border-accent/50 hover:text-fg"
            }`}
          >
            {o.label}
            {typeof o.count === "number" && <span className={`ml-1.5 tabular-nums ${on ? "text-white/80" : "text-muted"}`}>{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
