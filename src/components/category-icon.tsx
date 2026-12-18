import {
  Activity, AppWindow, BookOpen, Bot, Boxes, Brain, Briefcase, Cable, Cloud, Component, Database, FileSearch,
  FlaskConical, Gem, GitBranch, Hammer, Infinity as InfinityIcon, KeyRound, Layers, Layout, LayoutTemplate, Monitor,
  Network, Package, Plug, Puzzle, Rocket, Server, ShieldCheck, Smartphone, Sparkles, SquareCode, SquareTerminal,
  Terminal, WandSparkles, Workflow, Wrench, type LucideIcon,
} from "lucide-react";
import { getCategory } from "@/data/categories";

const ICONS: Record<string, LucideIcon> = {
  activity: Activity, "app-window": AppWindow, "book-open": BookOpen, bot: Bot, boxes: Boxes, brain: Brain,
  briefcase: Briefcase, cable: Cable, cloud: Cloud, component: Component, database: Database, "file-search": FileSearch,
  "flask-conical": FlaskConical, gem: Gem, "git-branch": GitBranch, hammer: Hammer, infinity: InfinityIcon,
  "key-round": KeyRound, layers: Layers, layout: Layout, "layout-template": LayoutTemplate, monitor: Monitor,
  network: Network, package: Package, plug: Plug, puzzle: Puzzle, rocket: Rocket, server: Server,
  "shield-check": ShieldCheck, smartphone: Smartphone, sparkles: Sparkles, "square-code": SquareCode,
  "square-terminal": SquareTerminal, terminal: Terminal, "wand-sparkles": WandSparkles, workflow: Workflow, wrench: Wrench,
};

export function CategoryIcon({ slug, className = "size-4" }: { slug: string; className?: string }) {
  const cat = getCategory(slug);
  const Icon = (cat && ICONS[cat.icon]) || Layers;
  return <Icon className={className} style={{ color: cat?.accent }} aria-hidden />;
}

/** Accent chip. Non-interactive, so it is safe inside a card's link overlay. */
export function CategoryBadge({ slug }: { slug: string }) {
  const cat = getCategory(slug);
  if (!cat) return null;
  return (
    <span
      className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium"
      style={{
        borderColor: `color-mix(in srgb, ${cat.accent} 40%, var(--line))`,
        background: `linear-gradient(115deg, color-mix(in srgb, ${cat.accent} 16%, transparent), color-mix(in srgb, ${cat.accent} 7%, transparent))`,
        color: `color-mix(in srgb, ${cat.accent} 78%, var(--fg))`,
      }}
    >
      <CategoryIcon slug={slug} className="size-3 shrink-0" />
      <span className="truncate">{cat.name}</span>
    </span>
  );
}

/**
 * Gradient tile holding the category glyph. The soft inner light makes it read
 * as a small object rather than a flat swatch, and it lifts on group hover.
 */
export function CategoryTile({ slug, className = "size-10" }: { slug: string; className?: string }) {
  const cat = getCategory(slug);
  const accent = cat?.accent ?? "#6d4aff";
  return (
    <span
      className={`relative inline-flex ${className} shrink-0 items-center justify-center overflow-hidden rounded-2xl border transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-105`}
      style={{
        borderColor: `color-mix(in srgb, ${accent} 45%, var(--line))`,
        background: `linear-gradient(140deg, color-mix(in srgb, ${accent} 26%, var(--surface)) 0%, color-mix(in srgb, ${accent} 10%, var(--surface-2)) 100%)`,
      }}
    >
      <span
        className="absolute inset-0"
        style={{ background: `radial-gradient(circle at 30% 12%, color-mix(in srgb, ${accent} 55%, transparent), transparent 68%)` }}
        aria-hidden
      />
      <CategoryIcon slug={slug} className="relative size-1/2" />
    </span>
  );
}
