import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { BookmarksView } from "./bookmarks-view";

export const metadata: Metadata = { title: "Bookmarks", alternates: { canonical: "/bookmarks" } };

export default function BookmarksPage() {
  return (
    <>
      <PageHeader
        eyebrow="Your library"
        title={
          <>
            Saved for <span className="font-serif font-normal italic text-accent-grad">later</span>.
          </>
        }
        description="Repositories you saved. Stored privately in this browser only — no account, and nothing sent to a server."
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <BookmarksView />
      </div>
    </>
  );
}
