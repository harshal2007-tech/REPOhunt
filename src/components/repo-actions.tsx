"use client";

import { ArrowUpRight, Bookmark as BookmarkIcon, BookmarkCheck, Check, Copy, Download, ExternalLink } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/components/toast";
import { toBookmark, useBookmarks, type Bookmark } from "@/lib/bookmarks";
import { githubArchiveUrl, isSafeGithubRepoUrl } from "@/lib/security/url";
import { play } from "@/lib/sound";
import type { RepoWithMeta } from "@/lib/types";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers that block the async clipboard API.
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

/**
 * 36px on phones, 32px from `sm` up so the primary label never has to truncate.
 * `.tip` + `data-tip` renders the animated tooltip; the `aria-label` stays the
 * accessible name, and `title` is deliberately omitted so the browser's own
 * tooltip cannot double up with ours.
 */
const iconBtn =
  "icon-btn tip group/btn press size-9 shrink-0 sm:size-8 disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:scale-100";
const primaryBtn =
  "btn-primary group/btn press inline-flex h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold sm:h-8 sm:text-[12px]";
const savedBtn = "border-fg bg-accent-soft text-fg";

export function RepoActions({ repo, compact = false }: { repo: RepoWithMeta | Bookmark; compact?: boolean }) {
  const toast = useToast();
  const { isBookmarked, add, remove } = useBookmarks();
  const [copied, setCopied] = useState(false);
  const [popKey, setPopKey] = useState(0);
  const saved = isBookmarked(repo.id);
  const safeUrl = isSafeGithubRepoUrl(repo.htmlUrl) ? repo.htmlUrl : null;
  const zip = githubArchiveUrl(repo.owner, repo.name, repo.defaultBranch);

  const onCopy = async () => {
    if (!safeUrl) return;
    const ok = await copyText(safeUrl);
    if (ok) {
      setCopied(true);
      play("success");
      toast("Repository link copied");
      setTimeout(() => setCopied(false), 1600);
    } else toast("Could not copy. Your browser blocked clipboard access", "info");
  };

  const onBookmark = () => {
    setPopKey((k) => k + 1);
    play("pop");
    if (saved) {
      remove(repo.id);
      toast("Removed from bookmarks", "info");
    } else {
      add(toBookmark(repo));
      toast("Saved to bookmarks");
    }
  };

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {safeUrl && (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={iconBtn}
            data-tip="Open on GitHub"
            aria-label={`Open ${repo.fullName} on GitHub (opens in a new tab)`}
          >
            <ExternalLink className="size-4 transition-transform duration-300 group-hover/btn:-translate-y-0.5" aria-hidden />
          </a>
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
          <span key={popKey} className={popKey ? "animate-pop inline-flex" : "inline-flex"}>
            {saved ? <BookmarkCheck className="size-4 fill-current" aria-hidden /> : <BookmarkIcon className="size-4" aria-hidden />}
          </span>
        </button>
        <button type="button" onClick={onCopy} disabled={!safeUrl} className={iconBtn} data-sound="none" data-tip="Copy link for your prompt" aria-label={`Copy link to ${repo.fullName}`}>
          {copied ? <Check className="size-4 animate-pop" aria-hidden /> : <Copy className="size-4 transition-transform duration-300 group-hover/btn:-rotate-6" aria-hidden />}
        </button>
        {zip && (
          <a
            href={zip}
            rel="noopener noreferrer nofollow"
            className={iconBtn}
            data-tip="Download ZIP"
            aria-label={`Download source code ZIP of ${repo.fullName}`}
          >
            <Download className="size-4 transition-transform duration-300 group-hover/btn:translate-y-0.5" aria-hidden />
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      {safeUrl ? (
        <a href={safeUrl} target="_blank" rel="noopener noreferrer" className={primaryBtn} aria-label={`Open ${repo.fullName} on GitHub (opens in a new tab)`}>
          <ExternalLink className="size-3.5 shrink-0 transition-transform duration-300 group-hover/btn:scale-110" aria-hidden />
          <span className="truncate">Open GitHub</span>
          <ArrowUpRight className="size-3.5 shrink-0 transition-transform duration-300 group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5" aria-hidden />
        </a>
      ) : (
        <span className={`${primaryBtn} cursor-not-allowed opacity-50`} title="Repository URL unavailable">
          Unavailable
        </span>
      )}

      <button
        type="button"
        onClick={onBookmark}
        aria-pressed={saved}
        className={`${iconBtn} ${saved ? savedBtn : ""}`}
        data-tip={saved ? "Remove bookmark" : "Bookmark"}
        aria-label={saved ? `Remove ${repo.fullName} from bookmarks` : `Bookmark ${repo.fullName}`}
      >
        <span key={popKey} className={popKey ? "animate-pop inline-flex" : "inline-flex"}>
          {saved ? (
            <BookmarkCheck className="size-4 fill-current" aria-hidden />
          ) : (
            <BookmarkIcon className="size-4 transition-transform duration-300 group-hover/btn:-translate-y-0.5" aria-hidden />
          )}
        </span>
      </button>

      <button type="button" onClick={onCopy} disabled={!safeUrl} className={iconBtn} data-tip="Copy link" aria-label={`Copy link to ${repo.fullName}`}>
        {copied ? <Check className="size-4 animate-pop" aria-hidden /> : <Copy className="size-4 transition-transform duration-300 group-hover/btn:-rotate-6" aria-hidden />}
      </button>

      {zip && (
        <a
          href={zip}
          rel="noopener noreferrer nofollow"
          className={iconBtn}
          data-tip="Download ZIP"
          aria-label={`Download source code ZIP of ${repo.fullName}`}
        >
          <Download className="size-4 transition-transform duration-300 group-hover/btn:translate-y-0.5" aria-hidden />
        </a>
      )}
    </div>
  );
}
