import type { SVGProps } from "react";

export {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Dices,
  Download,
  ExternalLink as ExternalLinkIcon,
  FlaskConical,
  Globe,
  Layers,
  Leaf,
  Link2,
  MapPin,
  Music,
  Orbit,
  Palette,
  Pause,
  Play,
  Search,
  Share,
  Share2,
  Sparkles,
  Tv,
  Users,
  X,
} from "lucide-react";

export type { LucideIcon, LucideProps } from "lucide-react";

export function WhatsAppIcon({
  className = "h-4 w-4",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
      <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
    </svg>
  );
}
