import { ArrowRight } from "lucide-react";

/**
 * "Scout" — RepoHunt's full-body cat-bot explorer mascot. An original
 * GitHub-mascot-style character: maroon hooded cat-bot with a glowing antenna,
 * waving paw, swinging tail and a magnifying glass hunting for repositories.
 * Purely decorative, drawn in SVG so it stays crisp at any size and follows the
 * light/dark tokens through CSS custom properties.
 */
export function ScoutRobot({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`robot-art ${className}`}
      viewBox="0 0 248 276"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="sc-fur" x1="60" y1="24" x2="204" y2="250" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--bot-1)" />
          <stop offset="0.52" stopColor="var(--bot-2)" />
          <stop offset="1" stopColor="var(--bot-3)" />
        </linearGradient>
        <linearGradient id="sc-limb" x1="74" y1="140" x2="196" y2="266" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--bot-2)" />
          <stop offset="1" stopColor="var(--bot-3)" />
        </linearGradient>
        <linearGradient id="sc-face" x1="110" y1="52" x2="176" y2="132" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fffaf4" />
          <stop offset="1" stopColor="#ffe7cf" />
        </linearGradient>
        <radialGradient
          id="sc-glass"
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(21 122) rotate(52) scale(35)"
        >
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#e9f2ff" stopOpacity="0.78" />
          <stop offset="1" stopColor="#c5d8f0" stopOpacity="0.6" />
        </radialGradient>
        <radialGradient
          id="sc-orb"
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(147 8) rotate(50) scale(13)"
        >
          <stop offset="0" stopColor="#fff4d8" />
          <stop offset="0.58" stopColor="#ffc56e" />
          <stop offset="1" stopColor="#ee7a4b" />
        </radialGradient>
        <clipPath id="sc-lens-clip">
          <circle cx="30" cy="132" r="19.5" />
        </clipPath>
      </defs>

      {/* ground shadow */}
      <ellipse className="bot-shadow" cx="136" cy="266" rx="58" ry="7" fill="var(--bot-ink)" opacity="0.16" />

      {/* curly cat tail */}
      <g className="bot-tail">
        <path d="M176 202 C214 210 232 188 222 158" stroke="url(#sc-fur)" strokeWidth="15" strokeLinecap="round" />
        <circle cx="222" cy="155" r="9" fill="#fff6e9" stroke="var(--bot-3)" strokeWidth="2.5" />
        <path d="M217.5 152 C220 148.5 225 148.5 228 151.5" stroke="#f2a38f" strokeWidth="2.4" strokeLinecap="round" />
      </g>

      {/* antenna */}
      <g className="bot-antenna">
        <path d="M134 44 C134 29 138 19 148 13" stroke="var(--bot-ink)" strokeWidth="4" strokeLinecap="round" />
        <circle className="bot-orb-halo" cx="150" cy="11" r="12" fill="url(#sc-orb)" opacity="0.28" />
        <circle className="bot-orb" cx="150" cy="11" r="7.5" fill="url(#sc-orb)" stroke="var(--bot-ink)" strokeWidth="2.2" />
        <circle cx="147.5" cy="8.5" r="2" fill="#ffffff" opacity="0.9" />
      </g>

      {/* legs + boots */}
      <g className="bot-leg-l">
        <rect x="106" y="214" width="23" height="36" rx="11" fill="url(#sc-limb)" stroke="var(--bot-3)" strokeWidth="2.5" />
        <rect x="97" y="243" width="40" height="19" rx="9.5" fill="var(--bot-ink)" />
        <path d="M104 249 H126" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      <g className="bot-leg-r">
        <rect x="139" y="214" width="23" height="36" rx="11" fill="url(#sc-limb)" stroke="var(--bot-3)" strokeWidth="2.5" />
        <rect x="139" y="243" width="40" height="19" rx="9.5" fill="var(--bot-ink)" />
        <path d="M146 249 H168" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="2.4" strokeLinecap="round" />
      </g>

      {/* hoodie torso */}
      <path
        d="M98 156 Q134 143 170 156 Q190 170 185 204 Q182 224 160 226 H108 Q86 224 83 204 Q78 170 98 156 Z"
        fill="url(#sc-fur)"
        stroke="var(--bot-3)"
        strokeWidth="3"
      />
      <path d="M106 165 Q134 155 162 165" stroke="#ffffff" strokeOpacity="0.24" strokeWidth="3" strokeLinecap="round" />
      <path d="M101 207 Q134 195 167 207 L163 219 Q134 211 105 219 Z" fill="var(--bot-3)" opacity="0.55" />
      {/* chest star badge */}
      <circle cx="134" cy="185" r="16.5" fill="#fff8ee" stroke="var(--bot-3)" strokeWidth="2.5" />
      <path
        className="bot-star"
        d="M134 177.2 L136.2 182.8 L142.2 183.1 L137.5 187 L138.9 192.8 L134 189.7 L129.1 192.8 L130.5 187 L125.8 183.1 L131.8 182.8 Z"
        fill="var(--bot-2)"
      />

      {/* cat ears + head shell */}
      <path d="M86 56 L74 16 Q71 6 82 11 L116 34 Z" fill="url(#sc-fur)" stroke="var(--bot-3)" strokeWidth="3" strokeLinejoin="round" />
      <path d="M90 47 L84 24 L104 37 Z" fill="#ffd9c7" />
      <path d="M182 56 L194 16 Q197 6 186 11 L152 34 Z" fill="url(#sc-fur)" stroke="var(--bot-3)" strokeWidth="3" strokeLinejoin="round" />
      <path d="M178 47 L184 24 L164 37 Z" fill="#ffd9c7" />
      <rect x="68" y="33" width="132" height="112" rx="53" fill="url(#sc-fur)" stroke="var(--bot-3)" strokeWidth="3.2" />
      <path d="M86 52 Q110 38 140 39" stroke="#ffffff" strokeOpacity="0.32" strokeWidth="4" strokeLinecap="round" />

      {/* face plate */}
      <rect x="84" y="51" width="100" height="80" rx="37" fill="url(#sc-face)" stroke="#f0d8c0" strokeWidth="2.5" />
      <g className="bot-eyes">
        <circle cx="112" cy="86" r="11" fill="var(--bot-ink)" />
        <circle cx="156" cy="86" r="11" fill="var(--bot-ink)" />
        <circle cx="108.5" cy="82" r="3.6" fill="#ffffff" />
        <circle cx="152.5" cy="82" r="3.6" fill="#ffffff" />
        <circle cx="115" cy="90" r="1.9" fill="#ffd9d9" opacity="0.85" />
        <circle cx="159" cy="90" r="1.9" fill="#ffd9d9" opacity="0.85" />
      </g>
      <ellipse cx="96" cy="104" rx="8" ry="4.5" fill="#f39a8e" opacity="0.55" />
      <ellipse cx="172" cy="104" rx="8" ry="4.5" fill="#f39a8e" opacity="0.55" />
      <path d="M121 104 Q134 117 147 104" stroke="var(--bot-ink)" strokeWidth="4.2" strokeLinecap="round" />
      <rect x="122" y="142" width="24" height="15" rx="6" fill="var(--bot-ink)" />

      {/* waving arm */}
      <g className="bot-arm-wave">
        <path d="M182 174 Q209 168 214 144" stroke="url(#sc-limb)" strokeWidth="14" strokeLinecap="round" />
        <circle cx="215" cy="138" r="9.5" fill="url(#sc-face)" stroke="var(--bot-3)" strokeWidth="2.5" />
        <path d="M211 133 Q215 129 219 132" stroke="var(--bot-3)" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      </g>

      {/* magnifying-glass arm */}
      <g className="bot-arm-glass">
        <path d="M88 174 Q72 183 58 172" stroke="url(#sc-limb)" strokeWidth="14" strokeLinecap="round" />
        <path d="M44 148 L57 169" stroke="var(--bot-ink)" strokeWidth="7.5" strokeLinecap="round" />
        <circle cx="30" cy="132" r="24" fill="url(#sc-glass)" stroke="var(--bot-3)" strokeWidth="6" />
        <circle cx="30" cy="132" r="24" stroke="var(--bot-2)" strokeWidth="2" opacity="0.55" />
        <circle cx="30" cy="132" r="19.5" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.5" />
        <g clipPath="url(#sc-lens-clip)">
          <g className="bot-lens-glint">
            <path d="M10 138 L36 112" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.8" />
            <path d="M18 146 L44 120" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
          </g>
        </g>
        <path
          className="bot-lens-star"
          d="M30 122 L32 128.7 L39 129 L33.6 133.2 L35.4 140 L30 136.4 L24.6 140 L26.4 133.2 L21 129 L28 128.7 Z"
          fill="var(--bot-2)"
          opacity="0.9"
        />
        <circle cx="57" cy="168" r="9.5" fill="url(#sc-face)" stroke="var(--bot-3)" strokeWidth="2.5" />
      </g>

      {/* hunting sparkles */}
      <g className="bot-spark">
        <path d="M18 82 L20.5 89 L27.5 91.5 L20.5 94 L18 101 L15.5 94 L8.5 91.5 L15.5 89 Z" fill="var(--bot-glow)" />
      </g>
      <g className="bot-spark s2">
        <path d="M232 104 L234 110 L240 112 L234 114 L232 120 L230 114 L224 112 L230 110 Z" fill="#ffc56e" />
      </g>
      <g className="bot-spark s3">
        <path d="M228 62 L229.4 66 L233.5 67.5 L229.4 69 L228 73 L226.6 69 L222.5 67.5 L226.6 66 Z" fill="var(--bot-glow)" />
      </g>
    </svg>
  );
}

/**
 * Full-width hero runway: the Scout walks continuously left → right across the
 * page, carrying its animated "Hunt your repo" speech bubble and arrow.
 * Purely decorative and pointer-transparent.
 */
export function ScoutPatrol() {
  return (
    <div className="hero-runway relative z-10 overflow-hidden" aria-hidden="true">
      <div className="robot-patrol pointer-events-none absolute bottom-[20px] left-0">
        <div className="relative">
          <div className="robot-bob">
            <ScoutRobot className="h-auto w-[clamp(148px,15.5vw,216px)]" />
          </div>
          <div className="robot-speech">
            <span className="robot-bubble-kicker">RepoHunt scout</span>
            <span className="robot-bubble-title">
              Hunt your <em>repo</em>
            </span>
            <span className="robot-bubble-sub">
              search · save · ship
              <span className="robot-arrow">
                <ArrowRight className="size-2.5" strokeWidth={3.2} />
              </span>
            </span>
            <span className="robot-speech-tail" />
          </div>
        </div>
      </div>
    </div>
  );
}
