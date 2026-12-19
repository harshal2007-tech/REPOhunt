"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useTransition } from "react";

export interface Option {
  value: string;
  label: string;
  count?: number;
}

/** A labelled <select> bound to one URL search parameter. */
export function ParamSelect({
  name,
  label,
  options,
  allLabel,
  resets = [],
}: {
  name: string;
  label: string;
  options: Option[];
  allLabel: string;
  resets?: string[];
}) {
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
        name={name}
        value={current}
        onChange={(e) => onChange(e.target.value)}
        className={`h-11 w-full rounded-xl border border-line bg-surface px-3 text-base text-fg outline-none transition-[border-color,box-shadow,transform,background-color] hover:-translate-y-px hover:border-line-strong focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] dark:border-white/14 dark:hover:border-white/28 dark:focus-visible:border-white/45 sm:h-10 sm:text-sm ${pending ? "opacity-60" : ""}`}
      >
        <option value="" className="bg-surface text-fg">
          {allLabel}
        </option>
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-surface text-fg">
            {o.label}
            {typeof o.count === "number" ? ` (${o.count.toLocaleString("en-US")})` : ""}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Segmented links (tabs) bound to one URL parameter. */
export function ParamTabs({ name, options, allLabel, label }: { name: string; options: Option[]; allLabel?: string; label?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [, start] = useTransition();
  const listRef = useRef<HTMLDivElement>(null);
  const current = params.get(name) ?? "";
  const set = (value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    next.delete("page");
    start(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  };
  const all = allLabel ? [{ value: "", label: allLabel }, ...options] : options;

  const onTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx = -1;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % all.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + all.length) % all.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = all.length - 1;
    if (nextIdx < 0) return;
    e.preventDefault();
    const btns = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    const target = btns?.[nextIdx];
    const opt = all[nextIdx];
    if (target && opt) {
      target.focus();
      set(opt.value);
    }
  };

  return (
    <div ref={listRef} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2" role="tablist" aria-label={label ?? name}>
      {all.map((o, idx) => {
        const on = current === o.value;
        return (
          <button
            key={o.value || "all"}
            type="button"
            role="tab"
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            onClick={() => set(o.value)}
            onKeyDown={(e) => onTabKeyDown(e, idx)}
            className={`press inline-flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-medium transition-[transform,background-color,border-color,color,box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] ${
              on
                ? "border-transparent bg-fg text-bg shadow-sm dark:bg-gradient-to-b dark:from-[#f3f5f8] dark:to-[#cdd4e0] dark:text-[#090b0f]"
                : "border-line bg-surface text-fg-2 hover:border-line-strong hover:text-fg dark:border-white/14 dark:hover:border-white/30"
            }`}
          >
            {o.label}
            {typeof o.count === "number" && (
              <span className={`ml-1.5 tabular-nums ${on ? "text-bg/75 dark:text-[#090b0f]/75" : "text-muted"}`}>
                {o.count.toLocaleString("en-US")}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
