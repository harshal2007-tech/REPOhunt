"use client";

import { RotateCcw } from "lucide-react";
import { EmptyState } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <EmptyState headingAs="h1" title="Something went wrong">RepoHunt could not load this page. The local database or GitHub may be unavailable.</EmptyState>
      <div className="mt-6 flex justify-center">
        <button
          type="button"
          onClick={reset}
          className="press inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-medium hover:border-line-strong"
        >
          <RotateCcw className="size-4" aria-hidden /> Try again
        </button>
      </div>
    </div>
  );
}
