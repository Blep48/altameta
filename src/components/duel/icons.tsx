import {
  Bird,
  Bot,
  Brain,
  Bug,
  Cat,
  Compass,
  Dog,
  Fish,
  Flame,
  Gamepad2,
  Ghost,
  Layers,
  Music,
  Slice,
  Skull,
  Target,
  User,
  Worm,
  Zap,
  type LucideIcon,
} from "lucide-react";

const GAME_ICONS: Record<string, LucideIcon> = {
  reaction: Zap,
  rhythm: Music,
  direction: Compass,
  memory: Brain,
  flappy: Bird,
  stack: Layers,
  knife: Slice,
  precision: Target,
};

export function GameIcon({
  id,
  className = "h-7 w-7",
}: {
  id: string;
  className?: string;
}) {
  const Icon = GAME_ICONS[id] ?? Gamepad2;
  return <Icon className={className} strokeWidth={2.4} aria-hidden />;
}

/**
 * Avatars are stored (locally and on the server) as emoji strings.
 * They are rendered as real icons everywhere in the UI.
 */
const AVATAR_ICONS: Record<string, LucideIcon> = {
  "🦊": Cat,
  "🐺": Dog,
  "🦈": Fish,
  "🐉": Ghost,
  "🐲": Ghost,
  "🦅": Bird,
  "🐍": Worm,
  "🦂": Bug,
  "👾": Gamepad2,
  "🤖": Bot,
  "💀": Skull,
  "🔥": Flame,
  "⚡": Zap,
  "🎮": Gamepad2,
};

export function AvatarIcon({
  avatar,
  className = "h-7 w-7",
}: {
  avatar: string;
  className?: string;
}) {
  const Icon = AVATAR_ICONS[avatar] ?? User;
  return <Icon className={className} strokeWidth={2.2} aria-hidden />;
}
