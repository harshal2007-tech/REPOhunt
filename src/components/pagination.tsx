import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function Pagination({ page, total, pageSize, basePath, params }: { page: number; total: number; pageSize: number; basePath: string; params: Record<string, string | undefined> }) {
  const pages = Math.min(Math.ceil(total / pageSize), 500);
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
    if (p > 1) q.set("page", String(p));
    else q.delete("page");
    return `${basePath}${q.size ? `?${q}` : ""}`;
  };
  const cls =
    "btn-ghost press group inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-medium text-fg-2";
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-between gap-3">
      {page > 1 ? (
        <Link href={href(page - 1)} className={cls} rel="prev">
          <span className="flex items-center gap-1.5">
            <ChevronLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden /> Previous
          </span>
        </Link>
      ) : (
        <span className={`${cls} pointer-events-none opacity-40`}>
          <span className="flex items-center gap-1.5">
            <ChevronLeft className="size-4" aria-hidden /> Previous
          </span>
        </span>
      )}
      <span className="font-mono text-xs tabular-nums text-muted">
        Page {page} / {pages}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className={cls} rel="next">
          <span className="flex items-center gap-1.5">
            Next <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </Link>
      ) : (
        <span className={`${cls} pointer-events-none opacity-40`}>
          <span className="flex items-center gap-1.5">
            Next <ChevronRight className="size-4" aria-hidden />
          </span>
        </span>
      )}
    </nav>
  );
}
