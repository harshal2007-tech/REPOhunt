/**
 * Shared SVG sprite for the tiny category mascot. A single body symbol in the
 * document replaces ~37 identical inline copies (which were also repeated in
 * the RSC flight payload), cutting tens of kilobytes from every HTML response.
 * The eyes stay inline per instance so the `.mascot-eyes` blink animation
 * still targets real elements in the light DOM.
 */
export function MiniBotSprite() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
      <defs>
        <symbol id="rh-minibot-body" viewBox="0 0 84 84">
          <line x1="42" y1="22" x2="42" y2="12" stroke="var(--brand)" strokeWidth="3" strokeLinecap="round" />
          <circle cx="42" cy="9" r="5" fill="var(--brand)" />
          <rect x="7" y="37" width="8" height="15" rx="3.5" fill="var(--fg)" />
          <rect x="69" y="37" width="8" height="15" rx="3.5" fill="var(--fg)" />
          <rect x="14" y="21" width="56" height="46" rx="14" fill="var(--fg)" stroke="var(--brand)" strokeWidth="2" />
        </symbol>
      </defs>
    </svg>
  );
}

/** Tiny bot that introduces each category box. Purely decorative. */
export function MiniBot() {
  return (
    <svg width="26" height="26" viewBox="0 0 84 84" aria-hidden>
      <use href="#rh-minibot-body" width="84" height="84" />
      <g className="mascot-eyes">
        <circle cx="32" cy="41" r="5" fill="var(--bg)" />
        <circle cx="52" cy="41" r="5" fill="var(--bg)" />
      </g>
    </svg>
  );
}
