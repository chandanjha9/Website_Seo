import {
  AlignLeft, BadgeCheck, Bot, Braces, ChartColumn, ClipboardCheck, FileText, Gauge, GraduationCap,
  Heading, Link, Link2, MapPin, Monitor, MousePointerClick, Network, PenTool, Percent, Radar, Search,
  ShieldCheck, ShoppingCart, Sparkles, Swords, Tags, Target, TrendingUp, Unlink, Users, Wallet, Wrench,
  Zap, Video, CircleHelp, type LucideIcon,
} from "lucide-react";

/** Icon names are stored as strings in the CMS; this maps them to components. */
const MAP: Record<string, LucideIcon> = {
  "align-left": AlignLeft,
  "badge-check": BadgeCheck,
  bot: Bot,
  braces: Braces,
  "bar-chart-3": ChartColumn,
  "clipboard-check": ClipboardCheck,
  "file-text": FileText,
  gauge: Gauge,
  "graduation-cap": GraduationCap,
  heading: Heading,
  link: Link,
  "link-2": Link2,
  "map-pin": MapPin,
  monitor: Monitor,
  "mouse-pointer-click": MousePointerClick,
  network: Network,
  "pen-tool": PenTool,
  percent: Percent,
  radar: Radar,
  search: Search,
  "shield-check": ShieldCheck,
  "shopping-cart": ShoppingCart,
  sparkles: Sparkles,
  swords: Swords,
  tags: Tags,
  target: Target,
  "trending-up": TrendingUp,
  unlink: Unlink,
  users: Users,
  wallet: Wallet,
  wrench: Wrench,
  youtube: Video,
  zap: Zap,
};

export const ICON_NAMES = Object.keys(MAP);

export function Icon({ name, className }: { name?: string; className?: string }) {
  const C = (name && MAP[name]) || CircleHelp;
  return <C className={className} aria-hidden="true" />;
}
