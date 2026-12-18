export function CardSkeleton() {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-line bg-surface" aria-hidden>
      <div className="skeleton h-[86px] rounded-none" />
      <div className="p-[18px]">
        <div className="skeleton h-4 w-40 max-w-full" />
        <div className="mt-3 flex gap-1.5">
          <div className="skeleton h-5 w-24 rounded-full" />
          <div className="skeleton h-5 w-20 rounded-full" />
        </div>
        <div className="skeleton mt-4 h-3 w-full" />
        <div className="skeleton mt-1.5 h-3 w-3/4" />
        <div className="mt-5 flex gap-3">
          <div className="skeleton h-3 w-16" />
          <div className="skeleton h-3 w-10" />
          <div className="skeleton h-3 w-20" />
        </div>
        <div className="mt-4 flex items-center gap-1">
          <div className="skeleton h-9 flex-1 rounded-xl" />
          <div className="skeleton size-9 rounded-xl" />
          <div className="skeleton size-9 rounded-xl" />
          <div className="skeleton size-9 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function GridSkeleton({ count = 9 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading repositories">
      {Array.from({ length: count }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div>
      <div className="border-b border-line bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="skeleton h-3 w-28" />
          <div className="skeleton mt-4 h-9 w-72 max-w-full" />
          <div className="skeleton mt-4 h-4 w-96 max-w-full" />
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <GridSkeleton />
      </div>
    </div>
  );
}
