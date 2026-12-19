import Link from "next/link";
import { EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <EmptyState headingAs="h1" title="Page not found" action={{ href: "/explore", label: "Explore repositories" }}>
        This page or repository is not in the RepoHunt catalogue. It may have been removed, renamed or made private on GitHub.
      </EmptyState>
      <p className="mt-6 text-center text-sm text-muted">
        Looking for something specific? Try the search on the{" "}
        <Link href="/explore" className="underline underline-offset-2 hover:text-fg">
          explore page
        </Link>
        .
      </p>
    </div>
  );
}
