import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

const INT_FMT = new Intl.NumberFormat("en-US");

const btnCls =
  "btn-ghost press touch-manipulation group inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-medium sm:px-4";

export function Pagination({
  page,
  total,
  pageSize,
  basePath,
  params,
}: {
  page: number;
  total: number;
  pageSize: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  const pages = Math.min(Math.ceil(total / pageSize), 500);
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
    if (p > 1) q.set("page", String(p));
    else q.delete("page");
    return `${basePath}${q.size ? `?${q}` : ""}`;
  };

  return (
    <nav aria-label="Pagination" className="mt-8 flex min-w-0 items-center justify-between gap-3">
      {page > 1 ? (
        <Link href={href(page - 1)} prefetch={false} className={btnCls} rel="prev">
          <span className="flex items-center gap-1.5">
            <ChevronLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" /> Previous
          </span>
        </Link>
      ) : (
        <span className={`${btnCls} pointer-events-none select-none opacity-40`} aria-disabled="true">
          <span className="flex items-center gap-1.5">
            <ChevronLeft className="size-4" aria-hidden="true" /> Previous
          </span>
        </span>
      )}
      <span className="whitespace-nowrap text-center font-mono text-xs tabular-nums text-muted">
        Page {INT_FMT.format(page)} / {INT_FMT.format(pages)}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} prefetch={false} className={btnCls} rel="next">
          <span className="flex items-center gap-1.5">
            Next <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </Link>
      ) : (
        <span className={`${btnCls} pointer-events-none select-none opacity-40`} aria-disabled="true">
          <span className="flex items-center gap-1.5">
            Next <ChevronRight className="size-4" aria-hidden="true" />
          </span>
        </span>
      )}
    </nav>
  );
}
