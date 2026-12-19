"use client";

import { ArrowUpRight, Bookmark as BookmarkIcon, BookmarkCheck, Check, Copy, Download, ExternalLink } from "lucide-react";
import { memo, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/toast";
import { toBookmark, useBookmarks, type Bookmark } from "@/lib/bookmarks";
import { githubArchiveUrl, isSafeGithubRepoUrl } from "@/lib/security/url";
import { play } from "@/lib/sound";
import type { RepoWithMeta } from "@/lib/types";

/**
 * Minimal serializable payload required across the RSC → Client boundary.
 * Avoids shipping unused RepoWithMeta fields (topics, nodeId, avatar, etc.)
 * into every card's flight payload while remaining compatible with full types.
 */
export type RepoActionData = Omit<Bookmark, "savedAt"> & { savedAt?: string };

function buildBookmark(repo: RepoActionData | RepoWithMeta | Bookmark): Bookmark {
  if ("categories" in repo) return toBookmark(repo);
  return toBookmark({ ...repo, savedAt: repo.savedAt ?? new Date().toISOString() });
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers that block the async clipboard API.
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.setAttribute("aria-hidden", "true");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    ta.style.top = "0";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

/**
 * 40px on phones, 32px from `sm` up so the primary label never has to truncate.
 * `.tip` + `data-tip` renders the animated tooltip; the `aria-label` stays the
 * accessible name, and `title` is deliberately omitted so the browser's own
 * tooltip cannot double up with ours.
 */
const iconBtn =
  "icon-btn tip group/btn press touch-manipulation size-10 shrink-0 sm:size-8 disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:scale-100";
const primaryBtn =
  "btn-primary group/btn press touch-manipulation inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold sm:h-8 sm:text-[12px]";
const savedBtn = "border-fg bg-accent-soft text-fg";

export const RepoActions = memo(function RepoActions({
  repo,
  compact = false,
}: {
  repo: RepoActionData | RepoWithMeta | Bookmark;
  compact?: boolean;
}) {
  const toast = useToast();
  const { isBookmarked, add, remove } = useBookmarks();
  const [copied, setCopied] = useState(false);
  const [popKey, setPopKey] = useState(0);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saved = isBookmarked(repo.id);
  const safeUrl = isSafeGithubRepoUrl(repo.htmlUrl) ? repo.htmlUrl : null;
  const zip = githubArchiveUrl(repo.owner, repo.name, repo.defaultBranch);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const onCopy = async () => {
    if (!safeUrl) return;
    const ok = await copyText(safeUrl);
    if (ok) {
      setCopied(true);
      play("success");
      toast("Repository link copied");
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1600);
    } else {
      toast("Could not copy. Allow clipboard access or copy the GitHub link directly", "info");
    }
  };

  const onBookmark = () => {
    setPopKey((k) => k + 1);
    play("pop");
    if (saved) {
      remove(repo.id);
      toast("Removed from bookmarks", "info");
    } else {
      add(buildBookmark(repo));
      toast("Saved to bookmarks");
    }
  };

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {safeUrl ? (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={iconBtn}
            data-tip="Open on GitHub"
            aria-label={`Open ${repo.fullName} on GitHub (opens in a new tab)`}
          >
            <ExternalLink className="size-4 transition-transform duration-300 group-hover/btn:-translate-y-0.5" aria-hidden="true" />
          </a>
        ) : null}
        <button
          type="button"
          onClick={onBookmark}
          aria-pressed={saved}
          className={`${iconBtn} ${saved ? savedBtn : ""}`}
          data-sound="none"
          data-tip={saved ? "Remove bookmark" : "Bookmark"}
          aria-label={saved ? `Remove ${repo.fullName} from bookmarks` : `Bookmark ${repo.fullName}`}
        >
          <span key={popKey} className={popKey > 0 ? "animate-pop inline-flex" : "inline-flex"}>
            {saved ? <BookmarkCheck className="size-4 fill-current" aria-hidden="true" /> : <BookmarkIcon className="size-4" aria-hidden="true" />}
          </span>
        </button>
        <button
          type="button"
          onClick={onCopy}
          disabled={!safeUrl}
          className={iconBtn}
          data-sound="none"
          data-tip={copied ? "Copied" : "Copy link for your prompt"}
          aria-label={`Copy link to ${repo.fullName}`}
        >
          {copied ? <Check className="size-4 animate-pop" aria-hidden="true" /> : <Copy className="size-4 transition-transform duration-300 group-hover/btn:-rotate-6" aria-hidden="true" />}
        </button>
        {zip ? (
          <a
            href={zip}
            rel="noopener noreferrer nofollow"
            className={iconBtn}
            data-tip="Download ZIP"
            aria-label={`Download source code ZIP of ${repo.fullName}`}
          >
            <Download className="size-4 transition-transform duration-300 group-hover/btn:translate-y-0.5" aria-hidden="true" />
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-1.5">
      {safeUrl ? (
        <a href={safeUrl} target="_blank" rel="noopener noreferrer" className={primaryBtn} aria-label={`Open ${repo.fullName} on GitHub (opens in a new tab)`}>
          <ExternalLink className="size-3.5 shrink-0 transition-transform duration-300 group-hover/btn:scale-110" aria-hidden="true" />
          <span className="truncate">Open GitHub</span>
          <ArrowUpRight className="size-3.5 shrink-0 transition-transform duration-300 group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5" aria-hidden="true" />
        </a>
      ) : (
        <span className={`${primaryBtn} cursor-not-allowed opacity-50`} aria-disabled="true">
          Unavailable
        </span>
      )}

      <button
        type="button"
        onClick={onBookmark}
        aria-pressed={saved}
        className={`${iconBtn} ${saved ? savedBtn : ""}`}
        data-sound="none"
        data-tip={saved ? "Remove bookmark" : "Bookmark"}
        aria-label={saved ? `Remove ${repo.fullName} from bookmarks` : `Bookmark ${repo.fullName}`}
      >
        <span key={popKey} className={popKey > 0 ? "animate-pop inline-flex" : "inline-flex"}>
          {saved ? (
            <BookmarkCheck className="size-4 fill-current" aria-hidden="true" />
          ) : (
            <BookmarkIcon className="size-4 transition-transform duration-300 group-hover/btn:-translate-y-0.5" aria-hidden="true" />
          )}
        </span>
      </button>

      <button
        type="button"
        onClick={onCopy}
        disabled={!safeUrl}
        className={iconBtn}
        data-sound="none"
        data-tip={copied ? "Copied" : "Copy link"}
        aria-label={`Copy link to ${repo.fullName}`}
      >
        {copied ? <Check className="size-4 animate-pop" aria-hidden="true" /> : <Copy className="size-4 transition-transform duration-300 group-hover/btn:-rotate-6" aria-hidden="true" />}
      </button>

      {zip ? (
        <a
          href={zip}
          rel="noopener noreferrer nofollow"
          className={iconBtn}
          data-tip="Download ZIP"
          aria-label={`Download source code ZIP of ${repo.fullName}`}
        >
          <Download className="size-4 transition-transform duration-300 group-hover/btn:translate-y-0.5" aria-hidden="true" />
        </a>
      ) : null}
    </div>
  );
});
