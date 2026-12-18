"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Kinetic route loader.
 *
 * The App Router gives no global "navigation started" event, so we listen for
 * clicks on same-origin links (capture phase) to start the bar immediately, and
 * finish it when the pathname actually changes. A safety timer hides it if a
 * navigation never completes, so the bar can never get stuck.
 */
export function RouteBar() {
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const pending = useRef(false);
  const safety = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finish = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      if (!a || (a.target && a.target !== "_self")) return;

      let url: URL;
      try {
        url = new URL(a.href, location.href);
      } catch {
        return;
      }
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;

      pending.current = true;
      setActive(true);
      if (safety.current) clearTimeout(safety.current);
      safety.current = setTimeout(() => {
        pending.current = false;
        setActive(false);
      }, 8000);
    };

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      if (safety.current) clearTimeout(safety.current);
    };
  }, []);

  useEffect(() => {
    if (!pending.current) return;
    pending.current = false;
    if (safety.current) clearTimeout(safety.current);
    if (finish.current) clearTimeout(finish.current);
    // Let the bar reach 100% before fading out.
    finish.current = setTimeout(() => setActive(false), 380);
  }, [pathname]);

  useEffect(() => () => {
    if (finish.current) clearTimeout(finish.current);
  }, []);

  return (
    <div className="route-bar" data-active={active} aria-hidden>
      <span />
    </div>
  );
}
