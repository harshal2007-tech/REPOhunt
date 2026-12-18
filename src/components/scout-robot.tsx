import { ArrowRight } from "lucide-react";

/**
 * "Aegis" — RepoHunt's patrolling humanoid mech. A cinematic, movie-style
 * android: faceted white ceramic armour over a gunmetal endoskeleton, with a
 * reactor and visor that glow indigo in light mode and neon rose in dark mode.
 * Drawn in SVG so it stays crisp at any size and adapts to light/dark through
 * CSS custom properties. Purely decorative.
 */
export function ScoutRobot({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`robot-art ${className}`}
      viewBox="0 0 300 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="rb-white" x1="60" y1="20" x2="240" y2="390" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--rb-hi)" />
          <stop offset="0.3" stopColor="var(--rb-mid)" />
          <stop offset="0.62" stopColor="var(--rb-lo)" />
          <stop offset="0.86" stopColor="var(--rb-mid)" />
          <stop offset="1" stopColor="var(--rb-lo-2)" />
        </linearGradient>
        <linearGradient id="rb-white-v" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--rb-hi)" />
          <stop offset="0.42" stopColor="var(--rb-mid)" />
          <stop offset="0.8" stopColor="var(--rb-lo)" />
          <stop offset="1" stopColor="var(--rb-lo-2)" />
        </linearGradient>
        <linearGradient id="rb-white-h" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--rb-hi)" />
          <stop offset="0.38" stopColor="var(--rb-mid)" />
          <stop offset="0.78" stopColor="var(--rb-lo)" />
          <stop offset="1" stopColor="var(--rb-lo-2)" />
        </linearGradient>
        <linearGradient id="rb-dark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--rb-dark-hi)" />
          <stop offset="0.42" stopColor="var(--rb-dark-mid)" />
          <stop offset="1" stopColor="var(--rb-dark-lo)" />
        </linearGradient>
        <linearGradient id="rb-steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--rb-steel-1)" />
          <stop offset="0.5" stopColor="var(--rb-steel-2)" />
          <stop offset="1" stopColor="var(--rb-dark-hi)" />
        </linearGradient>
        <linearGradient id="rb-visor" x1="120" y1="34" x2="180" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#4a445e" />
          <stop offset="0.42" stopColor="#18141f" />
          <stop offset="1" stopColor="#050409" />
        </linearGradient>
        <radialGradient id="rb-core" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(150 141) scale(9.6)">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.3" stopColor="var(--rb-glow-hot)" />
          <stop offset="0.68" stopColor="var(--rb-glow)" />
          <stop offset="1" stopColor="var(--rb-glow-deep)" />
        </radialGradient>
        <radialGradient id="rb-glow-soft" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="var(--rb-glow-hot)" stopOpacity="0.9" />
          <stop offset="0.45" stopColor="var(--rb-glow)" stopOpacity="0.5" />
          <stop offset="1" stopColor="var(--rb-glow)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="rb-aura" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(150 205) scale(132 180)">
          <stop offset="0" stopColor="var(--rb-glow)" stopOpacity="0.16" />
          <stop offset="0.6" stopColor="var(--rb-glow)" stopOpacity="0.05" />
          <stop offset="1" stopColor="var(--rb-glow)" stopOpacity="0" />
        </radialGradient>
        <clipPath id="rb-visor-clip">
          <path d="M122 43 L150 36 L178 43 L179 55 L173 68 L159 72 L141 72 L127 68 L121 55 Z" />
        </clipPath>
      </defs>

      {/* ambient energy + ground contact shadow */}
      <ellipse className="bot-aura" cx="150" cy="205" rx="132" ry="180" fill="url(#rb-aura)" />
      <ellipse className="bot-shadow" cx="150" cy="393" rx="78" ry="7.5" fill="var(--rb-dark-lo)" opacity="0.22" />

      {/* ── Swinging arm (viewer's left) ── */}
      <g className="bot-arm-swing">
        <path d="M101 116 L88 162" stroke="url(#rb-dark)" strokeWidth="20" strokeLinecap="round" />
        <path d="M93 114 L108 118 L96 163 L81 159 Z" fill="url(#rb-white-h)" stroke="var(--rb-line)" strokeWidth="1.4" />
        <path d="M92 132 L99 134" stroke="var(--rb-lo-2)" strokeWidth="1.1" strokeLinecap="round" opacity="0.55" />
        <path d="M89 145 L92 138" stroke="var(--rb-glow)" strokeWidth="2" strokeLinecap="round" />
        <path d="M95 120 L99 122" stroke="var(--rb-hi)" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
        <circle cx="88" cy="164" r="10.5" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.2" />
        <circle cx="88" cy="164" r="5.8" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="1" />
        <circle cx="88" cy="164" r="2.3" fill="var(--rb-glow)" />
        <circle cx="80.5" cy="164" r="2.2" fill="var(--rb-steel-1)" opacity="0.8" />
        <circle cx="95.5" cy="164" r="2.2" fill="var(--rb-steel-1)" opacity="0.8" />
        <path d="M88 164 L82 212" stroke="url(#rb-dark)" strokeWidth="19" strokeLinecap="round" />
        <path d="M82 162 L94 164 L88 213 L75 211 Z" fill="url(#rb-white-h)" stroke="var(--rb-line)" strokeWidth="1.4" />
        <path d="M84 190 L91 191" stroke="var(--rb-lo-2)" strokeWidth="1.1" strokeLinecap="round" opacity="0.55" />
        <path d="M85 176 L84 190" stroke="var(--rb-glow)" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M90 170 L89 182" stroke="var(--rb-hi)" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
        <circle cx="82" cy="212" r="8.4" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.1" />
        <circle cx="82" cy="212" r="3.8" fill="url(#rb-steel)" />
        {/* closed mechanical fist */}
        <rect x="66" y="216" width="29" height="25" rx="9" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.2" />
        <path d="M69 218 Q82 211 96 219 L95 229 Q82 224 70 228 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.1" />
        <path d="M73 223 Q82 218 90 221" stroke="var(--rb-hi)" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
        <rect x="71" y="219" width="7" height="9" rx="2.6" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="0.7" />
        <rect x="79" y="218" width="7" height="9" rx="2.6" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="0.7" />
        <rect x="87" y="219" width="7" height="9" rx="2.6" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="0.7" />
        <path d="M76 233 H90 M77 238 H89" stroke="var(--rb-steel-2)" strokeWidth="1.4" strokeLinecap="round" />
        <rect x="92" y="225" width="8.5" height="13" rx="4.2" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1" />
        <circle cx="72" cy="235" r="1.6" fill="var(--rb-glow)" />
      </g>

      {/* ── Waving arm (viewer's right) ── */}
      <g className="bot-arm-wave">
        <path d="M199 116 L224 155" stroke="url(#rb-dark)" strokeWidth="20" strokeLinecap="round" />
        <path d="M193 119 L206 113 L229 152 L216 159 Z" fill="url(#rb-white-h)" stroke="var(--rb-line)" strokeWidth="1.4" />
        <path d="M204 127 L218 147" stroke="var(--rb-lo-2)" strokeWidth="1.1" strokeLinecap="round" opacity="0.55" />
        <path d="M211 137 L217 146" stroke="var(--rb-glow)" strokeWidth="2" strokeLinecap="round" />
        <path d="M207 122 L212 118" stroke="var(--rb-hi)" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
        <circle cx="224" cy="156" r="10.5" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.2" />
        <circle cx="224" cy="156" r="5.8" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="1" />
        <circle cx="224" cy="156" r="2.3" fill="var(--rb-glow)" />
        <circle cx="216.5" cy="156" r="2.2" fill="var(--rb-steel-1)" opacity="0.8" />
        <circle cx="231.5" cy="156" r="2.2" fill="var(--rb-steel-1)" opacity="0.8" />
        <path d="M224 156 L238 119" stroke="url(#rb-dark)" strokeWidth="19" strokeLinecap="round" />
        <path d="M218 153 L230 158 L243 122 L231 117 Z" fill="url(#rb-white-h)" stroke="var(--rb-line)" strokeWidth="1.4" />
        <path d="M231 133 L239 135" stroke="var(--rb-lo-2)" strokeWidth="1.1" strokeLinecap="round" opacity="0.55" />
        <path d="M232 140 L236 128" stroke="var(--rb-glow)" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M229 147 L232 138" stroke="var(--rb-hi)" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
        <circle cx="238" cy="119" r="8.4" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.1" />
        <circle cx="238" cy="119" r="3.8" fill="url(#rb-steel)" />
        {/* wrist connector */}
        <path d="M233 108 L246 111 L249 101 L237 98 Z" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1" />
        {/* articulated waving hand */}
        <path d="M237 94 L235 83" stroke="url(#rb-dark)" strokeWidth="8" strokeLinecap="round" />
        <path d="M243 92 L243 81" stroke="url(#rb-dark)" strokeWidth="8" strokeLinecap="round" />
        <path d="M249 93 L251 83" stroke="url(#rb-dark)" strokeWidth="8" strokeLinecap="round" />
        <path d="M254 97 L258 89" stroke="url(#rb-dark)" strokeWidth="7.4" strokeLinecap="round" />
        <path d="M236 103 L227 98" stroke="url(#rb-dark)" strokeWidth="8" strokeLinecap="round" />
        <path d="M235 81 L232 69" stroke="url(#rb-dark)" strokeWidth="7" strokeLinecap="round" />
        <path d="M243 79 L243 66" stroke="url(#rb-dark)" strokeWidth="7" strokeLinecap="round" />
        <path d="M251 81 L254 69" stroke="url(#rb-dark)" strokeWidth="7" strokeLinecap="round" />
        <path d="M258 87 L262 78" stroke="url(#rb-dark)" strokeWidth="6.4" strokeLinecap="round" />
        <path d="M227 96 L221 90" stroke="url(#rb-dark)" strokeWidth="6.8" strokeLinecap="round" />
        <path d="M237 92 L235.2 84" stroke="url(#rb-white-v)" strokeWidth="4.6" strokeLinecap="round" />
        <path d="M243 90 L243 82" stroke="url(#rb-white-v)" strokeWidth="4.6" strokeLinecap="round" />
        <path d="M249 91 L250.8 84" stroke="url(#rb-white-v)" strokeWidth="4.6" strokeLinecap="round" />
        <path d="M254 96 L257.5 90" stroke="url(#rb-white-v)" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M236 102 L228.5 98" stroke="url(#rb-white-v)" strokeWidth="4.6" strokeLinecap="round" />
        <path d="M235.5 79 L233 70" stroke="url(#rb-white-v)" strokeWidth="4" strokeLinecap="round" />
        <path d="M243 77 L243 67" stroke="url(#rb-white-v)" strokeWidth="4" strokeLinecap="round" />
        <path d="M251 79 L253.5 70" stroke="url(#rb-white-v)" strokeWidth="4" strokeLinecap="round" />
        <path d="M258.5 85 L261.5 79" stroke="url(#rb-white-v)" strokeWidth="3.8" strokeLinecap="round" />
        <path d="M227.5 94.5 L222 90" stroke="url(#rb-white-v)" strokeWidth="4" strokeLinecap="round" />
        <circle cx="235" cy="82" r="3" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="0.8" />
        <circle cx="243" cy="80" r="3" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="0.8" />
        <circle cx="251" cy="82" r="2.8" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="0.8" />
        <circle cx="258" cy="88" r="2.7" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="0.8" />
        <circle cx="227" cy="97" r="2.8" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="0.8" />
        <path d="M234 91 L246 87 L255 92 L256 103 L246 111 L234 105 Z" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.2" />
        <path d="M237 94 L246 91 L252 95 L252 102 L245 106 L238 102 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1" />
        <path d="M239 97 L245 94 L250 97" stroke="var(--rb-hi)" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
        <circle cx="245" cy="101" r="1.7" fill="var(--rb-glow)" />
      </g>

      {/* ── Legs: heroic long proportions — armoured thighs, knees, greaves, boots ── */}
      <g className="bot-leg-l">
        <circle cx="126" cy="238" r="11.5" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.2" />
        <circle cx="126" cy="238" r="6" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="1" />
        <circle cx="126" cy="238" r="2.4" fill="var(--rb-glow)" />
        <path d="M111 240 L143 240 L139 306 L117 306 Z" fill="url(#rb-dark)" stroke="var(--rb-line)" strokeWidth="1.4" />
        <path d="M106 252 L111 250 L110 286 L105 274 Z" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="0.8" opacity="0.9" />
        <path d="M108 248 L125 239 L146 247 L144 268 L127 276 L110 268 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.5" />
        <path d="M114 252 L126 246 L137 249" stroke="var(--rb-hi)" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" />
        <path d="M126 247 L126 273" stroke="var(--rb-lo-2)" strokeWidth="1.1" strokeLinecap="round" opacity="0.5" />
        <path d="M115 264 L122 251" stroke="var(--rb-glow)" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="120" cy="256" r="1.4" fill="var(--rb-lo-2)" />
        <path d="M111 271 L127 279 L142 271 L139 292 L124 300 L113 292 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.5" />
        <path d="M111 272 L127 280 L142 272" stroke="var(--rb-line)" strokeWidth="1.3" strokeLinecap="round" opacity="0.55" />
        <path d="M118 280 L129 283" stroke="var(--rb-hi)" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
        <path d="M139 278 L141 286" stroke="var(--rb-glow)" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
        <circle cx="126" cy="309" r="13" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.3" />
        <circle cx="126" cy="309" r="8" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="1" />
        <circle cx="126" cy="309" r="4.2" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="0.8" />
        <circle cx="113" cy="309" r="2.2" fill="var(--rb-steel-1)" opacity="0.85" />
        <circle cx="139" cy="309" r="2.2" fill="var(--rb-steel-1)" opacity="0.85" />
        <rect x="124.8" y="310" width="2.4" height="6" rx="1.2" fill="var(--rb-glow)" />
        <path d="M112 299 L126 290 L140 299 L137 306 L126 311 L115 306 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.5" />
        <path d="M126 292 L126 308" stroke="var(--rb-lo-2)" strokeWidth="1" strokeLinecap="round" opacity="0.5" />
        <path d="M118 298 L126 293 L134 298" stroke="var(--rb-hi)" strokeWidth="1.7" strokeLinecap="round" opacity="0.85" />
        <path d="M113 316 L140 316 L143 369 L111 369 Z" fill="url(#rb-dark)" stroke="var(--rb-line)" strokeWidth="1.4" />
        <path d="M112 318 L141 318 L147 336 L145 350 L138 366 L115 366 L108 350 L107 336 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.6" />
        <path d="M116 323 L114 338 L118 360" stroke="var(--rb-hi)" strokeWidth="2.3" strokeLinecap="round" opacity="0.85" />
        <path d="M126 321 L126 363" stroke="var(--rb-lo-2)" strokeWidth="1" opacity="0.5" />
        <path d="M139 340 L133 344 M140 345 L133 349 M140 350 L134 354" stroke="var(--rb-lo-2)" strokeWidth="1.3" strokeLinecap="round" opacity="0.75" />
        <path d="M118 361 H134" stroke="var(--rb-glow)" strokeWidth="2.6" strokeLinecap="round" />
        <rect x="116" y="365" width="20" height="8" rx="4" fill="url(#rb-dark)" stroke="var(--rb-line)" strokeWidth="1" />
        <path d="M97 385 Q97 374 112 373 L134 373 Q145 376 147 383 Q148 391 138 392 L108 392 Q96 391 97 385 Z" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.1" />
        <path d="M102 382 Q103 373 116 372 L135 372 Q144 376 146 382 Q140 387 128 387 L106 387 Q100 387 102 382 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.4" />
        <path d="M108 378 Q117 373 129 374" stroke="var(--rb-hi)" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
        <path d="M117 373 L118 386 M128 373 L129 386" stroke="var(--rb-lo-2)" strokeWidth="1" strokeLinecap="round" opacity="0.45" />
        <path d="M132 381 L145 381 L143 386 L130 386 Z" fill="var(--rb-steel-2)" opacity="0.75" />
        <path d="M107 389 H137" stroke="var(--rb-glow)" strokeWidth="2.1" strokeLinecap="round" opacity="0.85" />
      </g>
      <g className="bot-leg-r">
        <circle cx="174" cy="238" r="11.5" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.2" />
        <circle cx="174" cy="238" r="6" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="1" />
        <circle cx="174" cy="238" r="2.4" fill="var(--rb-glow)" />
        <path d="M189 240 L157 240 L161 306 L183 306 Z" fill="url(#rb-dark)" stroke="var(--rb-line)" strokeWidth="1.4" />
        <path d="M194 252 L189 250 L190 286 L195 274 Z" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="0.8" opacity="0.9" />
        <path d="M192 248 L175 239 L154 247 L156 268 L173 276 L190 268 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.5" />
        <path d="M186 252 L174 246 L163 249" stroke="var(--rb-hi)" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" />
        <path d="M174 247 L174 273" stroke="var(--rb-lo-2)" strokeWidth="1.1" strokeLinecap="round" opacity="0.5" />
        <path d="M185 264 L178 251" stroke="var(--rb-glow)" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="180" cy="256" r="1.4" fill="var(--rb-lo-2)" />
        <path d="M189 271 L173 279 L158 271 L161 292 L176 300 L187 292 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.5" />
        <path d="M189 272 L173 280 L158 272" stroke="var(--rb-line)" strokeWidth="1.3" strokeLinecap="round" opacity="0.55" />
        <path d="M182 280 L171 283" stroke="var(--rb-hi)" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
        <path d="M161 278 L159 286" stroke="var(--rb-glow)" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
        <circle cx="174" cy="309" r="13" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.3" />
        <circle cx="174" cy="309" r="8" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="1" />
        <circle cx="174" cy="309" r="4.2" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="0.8" />
        <circle cx="187" cy="309" r="2.2" fill="var(--rb-steel-1)" opacity="0.85" />
        <circle cx="161" cy="309" r="2.2" fill="var(--rb-steel-1)" opacity="0.85" />
        <rect x="172.8" y="310" width="2.4" height="6" rx="1.2" fill="var(--rb-glow)" />
        <path d="M188 299 L174 290 L160 299 L163 306 L174 311 L185 306 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.5" />
        <path d="M174 292 L174 308" stroke="var(--rb-lo-2)" strokeWidth="1" strokeLinecap="round" opacity="0.5" />
        <path d="M182 298 L174 293 L166 298" stroke="var(--rb-hi)" strokeWidth="1.7" strokeLinecap="round" opacity="0.85" />
        <path d="M187 316 L160 316 L157 369 L189 369 Z" fill="url(#rb-dark)" stroke="var(--rb-line)" strokeWidth="1.4" />
        <path d="M188 318 L159 318 L153 336 L155 350 L162 366 L185 366 L192 350 L193 336 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.6" />
        <path d="M184 323 L186 338 L182 360" stroke="var(--rb-hi)" strokeWidth="2.3" strokeLinecap="round" opacity="0.85" />
        <path d="M174 321 L174 363" stroke="var(--rb-lo-2)" strokeWidth="1" opacity="0.5" />
        <path d="M161 340 L167 344 M160 345 L167 349 M160 350 L166 354" stroke="var(--rb-lo-2)" strokeWidth="1.3" strokeLinecap="round" opacity="0.75" />
        <path d="M166 361 H182" stroke="var(--rb-glow)" strokeWidth="2.6" strokeLinecap="round" />
        <rect x="164" y="365" width="20" height="8" rx="4" fill="url(#rb-dark)" stroke="var(--rb-line)" strokeWidth="1" />
        <path d="M203 385 Q203 374 188 373 L166 373 Q155 376 153 383 Q152 391 162 392 L192 392 Q204 391 203 385 Z" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.1" />
        <path d="M198 382 Q197 373 184 372 L165 372 Q156 376 154 382 Q160 387 172 387 L194 387 Q200 387 198 382 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.4" />
        <path d="M192 378 Q183 373 171 374" stroke="var(--rb-hi)" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
        <path d="M183 373 L182 386 M172 373 L171 386" stroke="var(--rb-lo-2)" strokeWidth="1" strokeLinecap="round" opacity="0.45" />
        <path d="M168 381 L155 381 L157 386 L170 386 Z" fill="var(--rb-steel-2)" opacity="0.75" />
        <path d="M163 389 H193" stroke="var(--rb-glow)" strokeWidth="2.1" strokeLinecap="round" opacity="0.85" />
      </g>

      {/* ── Neck ── */}
      <g className="bot-neck">
        <rect x="136" y="74" width="28" height="24" rx="8" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.1" />
        <path d="M142 78 V94 M150 77 V95 M158 78 V94" stroke="var(--rb-steel-2)" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M139 84 H161" stroke="var(--rb-dark-lo)" strokeWidth="2" opacity="0.7" />
        <rect x="129" y="88" width="42" height="10" rx="5" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1" />
        <path d="M134 92 H166" stroke="var(--rb-steel-2)" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
      </g>

      {/* ── Torso: faceted white breastplates over gunmetal frame, octagonal reactor ── */}
      <g className="bot-torso">
        <path d="M104 102 Q124 88 150 94 Q176 88 196 102 L200 126 L190 176 Q185 192 170 198 L130 198 Q115 192 110 176 L100 126 Z" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1" />
        {/* central sternum channel */}
        <path d="M144 98 H156 L158 174 H142 Z" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="0.8" />
        {/* faceted pectoral plates */}
        <path d="M103 113 L122 101 L146 100 L146 126 L142 166 L124 175 L111 160 L102 132 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.8" />
        <path d="M197 113 L178 101 L154 100 L154 126 L158 166 L176 175 L189 160 L198 132 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.8" />
        {/* upper collar plates */}
        <path d="M107 110 L126 100 L146 100 L146 112 L127 116 L111 122 Z" fill="url(#rb-white-h)" stroke="var(--rb-line)" strokeWidth="1.1" />
        <path d="M193 110 L174 100 L154 100 L154 112 L173 116 L189 122 Z" fill="url(#rb-white-h)" stroke="var(--rb-line)" strokeWidth="1.1" />
        <path d="M110 122 L127 116 L146 112" stroke="var(--rb-lo-2)" strokeWidth="1.1" strokeLinecap="round" opacity="0.6" />
        <path d="M190 122 L173 116 L154 112" stroke="var(--rb-lo-2)" strokeWidth="1.1" strokeLinecap="round" opacity="0.6" />
        <path d="M110 117 L122 106 L138 103" stroke="var(--rb-hi)" strokeWidth="2.6" strokeLinecap="round" opacity="0.92" />
        <path d="M190 117 L178 106 L162 103" stroke="var(--rb-hi)" strokeWidth="2.6" strokeLinecap="round" opacity="0.92" />
        <path d="M108 136 L124 141 L140 138" stroke="var(--rb-lo-2)" strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
        <path d="M192 136 L176 141 L160 138" stroke="var(--rb-lo-2)" strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
        <circle cx="111" cy="128" r="1.4" fill="var(--rb-lo-2)" />
        <circle cx="189" cy="128" r="1.4" fill="var(--rb-lo-2)" />
        {/* lower rib plates */}
        <path d="M124 175 L142 166 L141 181 L129 185 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.3" />
        <path d="M176 175 L158 166 L159 181 L171 185 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.3" />
        <path d="M129 184 L149 188 L149 194 L131 194 Z" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="0.9" />
        <path d="M171 184 L151 188 L151 194 L169 194 Z" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="0.9" />
        {/* side intake vents */}
        <path d="M109 144 L121 150 L120 170 L111 162 Z" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="1" />
        <path d="M191 144 L179 150 L180 170 L189 162 Z" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="1" />
        <path d="M113 152 L117 154 M113 158 L118 160 M113 164 L118 166" stroke="var(--rb-dark-lo)" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
        <path d="M187 152 L183 154 M187 158 L182 160 M187 164 L182 166" stroke="var(--rb-dark-lo)" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
        {/* collar yoke */}
        <path d="M121 94 L150 87 L179 94 L185 103 L150 97 L115 103 Z" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1" />
        <path d="M128 98 L150 93 L172 98" stroke="var(--rb-steel-2)" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
        {/* octagonal arc reactor */}
        <path d="M159 118 L141 118 L127 132 L127 150 L141 164 L159 164 L173 150 L173 132 Z" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.5" />
        <path d="M157 121 L143 121 L130 134 L130 148 L143 161 L157 161 L170 148 L170 134 Z" fill="none" stroke="url(#rb-steel)" strokeWidth="1.3" opacity="0.85" />
        <circle cx="150" cy="141" r="16.5" fill="none" stroke="url(#rb-steel)" strokeWidth="2.2" />
        <circle cx="160.6" cy="151.6" r="1.4" fill="var(--rb-steel-1)" />
        <circle cx="139.4" cy="151.6" r="1.4" fill="var(--rb-steel-1)" />
        <circle cx="139.4" cy="130.4" r="1.4" fill="var(--rb-steel-1)" />
        <circle cx="160.6" cy="130.4" r="1.4" fill="var(--rb-steel-1)" />
        <circle className="bot-core-halo" cx="150" cy="141" r="16.5" fill="url(#rb-glow-soft)" />
        <circle className="bot-core" cx="150" cy="141" r="9.6" fill="url(#rb-core)" />
        <ellipse cx="146.9" cy="137.3" rx="3.2" ry="1.9" fill="#ffffff" opacity="0.85" />
        {/* segmented abdomen */}
        <path d="M128 177 L172 177 L168 204 L150 212 L132 204 Z" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1" />
        <path d="M133 184 L167 184 L165 193 L135 193 Z" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="1.1" />
        <path d="M136 195 L164 195 L161 205 L150 209 L139 205 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.1" />
        <path d="M145 190 H155 M147 199 H153" stroke="var(--rb-dark-lo)" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
        <rect x="125.5" y="177" width="2.8" height="16" rx="1.4" fill="var(--rb-glow)" />
        <rect x="171.7" y="177" width="2.8" height="16" rx="1.4" fill="var(--rb-glow)" />
      </g>

      {/* ── Pelvis / hip armour ── */}
      <g className="bot-pelvis">
        <path d="M124 201 H176 L184 219 L174 238 L150 246 L126 238 L116 219 Z" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.1" />
        <path d="M138 204 L162 204 L167 220 L150 240 L133 220 Z" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1" />
        <path d="M138 224 L150 238 L162 224" stroke="var(--rb-steel-2)" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
        <rect x="142" y="208" width="16" height="4.6" rx="2.3" fill="var(--rb-glow)" />
        {/* faceted white hip tassets */}
        <path d="M113 210 L132 203 L138 214 L136 229 L124 240 L111 228 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.5" />
        <path d="M118 212 L130 207" stroke="var(--rb-hi)" strokeWidth="1.9" strokeLinecap="round" opacity="0.85" />
        <path d="M116 221 L121 231" stroke="var(--rb-glow)" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="130" cy="228" r="2" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="0.7" />
        <path d="M187 210 L168 203 L162 214 L164 229 L176 240 L189 228 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.5" />
        <path d="M182 212 L170 207" stroke="var(--rb-hi)" strokeWidth="1.9" strokeLinecap="round" opacity="0.85" />
        <path d="M184 221 L179 231" stroke="var(--rb-glow)" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="170" cy="228" r="2" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="0.7" />
        <path d="M127 240 Q150 249 173 240" stroke="var(--rb-steel-2)" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
      </g>

      {/* ── Pauldrons: angular layered shoulder shells ── */}
      <g className="bot-pauldron-l">
        <circle cx="101" cy="116" r="13" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.2" />
        <circle cx="101" cy="116" r="7" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="1" />
        <circle cx="101" cy="116" r="2.5" fill="var(--rb-glow)" />
        <path d="M62 114 L72 94 L94 85 L114 86 L126 95 L129 107 L119 114 L112 127 L93 134 L73 129 Z" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="1.1" />
        <path d="M68 110 L78 94 L97 87 L113 88 L122 96 L123 105 L111 108 L101 118 L85 124 L71 121 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.8" />
        <path d="M74 120 L88 110 L104 108 L118 112 L111 123 L95 131 L81 129 Z" fill="url(#rb-white-h)" stroke="var(--rb-line)" strokeWidth="1.3" />
        <path d="M74 108 L81 105 M73 113 L80 110" stroke="var(--rb-dark-lo)" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
        <path d="M81 101 L95 92 L108 93" stroke="var(--rb-hi)" strokeWidth="2.2" strokeLinecap="round" opacity="0.95" />
        <path d="M87 101 L108 102 L116 107" stroke="var(--rb-lo-2)" strokeWidth="1.1" strokeLinecap="round" opacity="0.65" />
        <path d="M80 123 L93 113" stroke="var(--rb-glow)" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="113" cy="95" r="1.8" fill="var(--rb-lo-2)" />
        <circle cx="78" cy="126" r="1.5" fill="var(--rb-lo-2)" />
        <path d="M73 129 L93 134 L112 127" stroke="var(--rb-line)" strokeWidth="1.3" strokeLinecap="round" opacity="0.5" />
      </g>
      <g className="bot-pauldron-r">
        <circle cx="199" cy="116" r="13" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.2" />
        <circle cx="199" cy="116" r="7" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="1" />
        <circle cx="199" cy="116" r="2.5" fill="var(--rb-glow)" />
        <path d="M238 114 L228 94 L206 85 L186 86 L174 95 L171 107 L181 114 L188 127 L207 134 L227 129 Z" fill="url(#rb-steel)" stroke="var(--rb-line)" strokeWidth="1.1" />
        <path d="M232 110 L222 94 L203 87 L187 88 L178 96 L177 105 L189 108 L199 118 L215 124 L229 121 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.8" />
        <path d="M226 120 L212 110 L196 108 L182 112 L189 123 L205 131 L219 129 Z" fill="url(#rb-white-h)" stroke="var(--rb-line)" strokeWidth="1.3" />
        <path d="M226 108 L219 105 M227 113 L220 110" stroke="var(--rb-dark-lo)" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
        <path d="M219 101 L205 92 L192 93" stroke="var(--rb-hi)" strokeWidth="2.2" strokeLinecap="round" opacity="0.95" />
        <path d="M213 101 L192 102 L184 107" stroke="var(--rb-lo-2)" strokeWidth="1.1" strokeLinecap="round" opacity="0.65" />
        <path d="M220 123 L207 113" stroke="var(--rb-glow)" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="187" cy="95" r="1.8" fill="var(--rb-lo-2)" />
        <circle cx="222" cy="126" r="1.5" fill="var(--rb-lo-2)" />
        <path d="M227 129 L207 134 L188 127" stroke="var(--rb-line)" strokeWidth="1.3" strokeLinecap="round" opacity="0.5" />
      </g>

      {/* ── Head: faceted white helmet, black visor, glowing eyes, vented jaw ── */}
      <g className="bot-head">
        <path d="M108 42 L115 37 L123 42 L123 53 L116 59 L108 54 Z" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.1" />
        <circle className="bot-ear-light" cx="115.5" cy="48" r="2.2" fill="var(--rb-glow)" />
        <path d="M192 42 L185 37 L177 42 L177 53 L184 59 L192 54 Z" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1.1" />
        <circle className="bot-ear-light" cx="184.5" cy="48" r="2.2" fill="var(--rb-glow)" />
        <path d="M143 18 L150 5 L157 18 L153.5 24 L146.5 24 Z" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="1" />
        <circle className="bot-crest-light" cx="150" cy="10" r="2.4" fill="var(--rb-glow)" />
        {/* faceted helmet shell */}
        <path d="M122 40 L128 22 L148 14 L152 14 L172 22 L178 40 L180 54 L176 68 L167 77 L150 84 L133 77 L124 68 L120 54 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.9" />
        {/* crown plate + side panels */}
        <path d="M126 34 L132 23 L149 16 L151 16 L168 23 L174 34 L172 43 L128 43 Z" fill="url(#rb-white-h)" stroke="var(--rb-line)" strokeWidth="1.2" />
        <path d="M122 44 L128 44 L126 60 L120 56 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1" />
        <path d="M178 44 L172 44 L174 60 L180 56 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1" />
        <path d="M131 30 L141 22 L154 21" stroke="var(--rb-hi)" strokeWidth="2.6" strokeLinecap="round" opacity="0.95" />
        <path d="M150 16 L150 34 M137 20 L134 31 M163 20 L166 31" stroke="var(--rb-lo-2)" strokeWidth="1.1" strokeLinecap="round" opacity="0.5" />
        {/* wraparound visor */}
        <path d="M122 43 L150 36 L178 43 L179 55 L173 68 L159 72 L141 72 L127 68 L121 55 Z" fill="url(#rb-visor)" stroke="var(--rb-edge)" strokeWidth="1.3" />
        <g clipPath="url(#rb-visor-clip)">
          <path d="M127 44 L150 38 L173 44 L171 47 L150 42 L129 47 Z" fill="#ffffff" opacity="0.18" />
          <path className="bot-visor-glint" d="M132 30 L143 30 L133 80 L122 80 Z" fill="#ffffff" opacity="0.22" />
          <g className="bot-eyes">
            <ellipse className="bot-eye-glow" cx="138" cy="56.5" rx="10.5" ry="6.8" fill="url(#rb-glow-soft)" />
            <ellipse className="bot-eye-glow" cx="162" cy="56.5" rx="10.5" ry="6.8" fill="url(#rb-glow-soft)" />
            <path d="M130 53.5 Q137 50.5 146 56.5 L144.5 62.5 Q136 63.5 131.5 59 Z" fill="var(--rb-glow)" />
            <path d="M170 53.5 Q163 50.5 154 56.5 L155.5 62.5 Q164 63.5 168.5 59 Z" fill="var(--rb-glow)" />
            <ellipse cx="135.8" cy="56.4" rx="2.9" ry="2" fill="#ffffff" />
            <ellipse cx="164.2" cy="56.4" rx="2.9" ry="2" fill="#ffffff" />
          </g>
        </g>
        <path d="M124 40 L150 33 L176 40" stroke="var(--rb-hi)" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
        {/* cheek fins + faceted jaw plate + chin vents */}
        <path d="M123 60 L131 68 L129 77 L122 70 Z" fill="var(--rb-dark-mid)" stroke="var(--rb-edge)" strokeWidth="1.1" />
        <path d="M177 60 L169 68 L171 77 L178 70 Z" fill="var(--rb-dark-mid)" stroke="var(--rb-edge)" strokeWidth="1.1" />
        <path d="M129 70 L150 77 L171 70 L167 80 L150 86 L133 80 Z" fill="url(#rb-white-v)" stroke="var(--rb-line)" strokeWidth="1.4" />
        <path d="M136 74 L150 79 L164 74" stroke="var(--rb-lo-2)" strokeWidth="1.1" strokeLinecap="round" opacity="0.55" />
        <path d="M142 79 L158 79 L156 84 L144 84 Z" fill="url(#rb-dark)" stroke="var(--rb-edge)" strokeWidth="0.8" />
        <path d="M146 81 H154 M146.8 83.3 H153.2" stroke="var(--rb-steel-2)" strokeWidth="1.1" strokeLinecap="round" />
      </g>

      {/* drifting energy motes */}
      <g className="bot-spark">
        <path d="M52 125 L54.2 131.8 L61 134 L54.2 136.2 L52 143 L49.8 136.2 L43 134 L49.8 131.8 Z" fill="var(--rb-glow)" />
      </g>
      <g className="bot-spark s2">
        <path d="M66 78 L67.6 82.4 L72 84 L67.6 85.6 L66 90 L64.4 85.6 L60 84 L64.4 82.4 Z" fill="var(--rb-glow-hot)" />
      </g>
      <g className="bot-spark s3">
        <path d="M272 188 L274.2 193.8 L280 196 L274.2 198.2 L272 204 L269.8 198.2 L264 196 L269.8 193.8 Z" fill="var(--rb-glow)" />
      </g>
    </svg>
  );
}

/**
 * Hero mascot stage: Aegis paces gently left ⇄ right inside its own compact
 * runway with a bounded animation, so the whole robot and its "Hunt your repo"
 * speech bubble are always fully inside the stage and the viewport — never
 * half cut off at an edge. Purely decorative and pointer-transparent.
 */
export function ScoutPatrol() {
  return (
    <div className="hero-runway relative z-10 w-full" aria-hidden="true">
      <div className="robot-patrol pointer-events-none absolute">
        <div className="robot-group">
          <div className="robot-bob">
            <ScoutRobot />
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
