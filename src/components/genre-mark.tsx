import {
  BookOpen,
  Compass,
  Flame,
  Ghost,
  Heart,
  KeyRound,
  Search,
  Drama,
  Orbit,
  Castle,
  Brain,
  Fingerprint,
  Theater,
  Sparkles,
  Origami,
  MoonStar,
  type LucideIcon,
} from "lucide-react";

const marks: Record<string, LucideIcon> = {
  horror: Ghost,
  detective: Search,
  mystery: KeyRound,
  thriller: Flame,
  "classic-literature": BookOpen,
  adventure: Compass,
  romance: Heart,
  comedy: Drama,
  supernatural: MoonStar,
  "science-fiction": Orbit,
  "historical-fiction": Castle,
  psychological: Brain,
  crime: Fingerprint,
  drama: Theater,
  folklore: Sparkles,
  "children-s-stories": Origami,
};

export function GenreMark({ slug }: { slug: string }) {
  const Icon = marks[slug] || BookOpen;
  return (
    <div className="genre-illustration genre-mark" aria-hidden>
      <svg className="genre-orbit" width="88" height="88" viewBox="0 0 88 88" fill="none">
        <circle cx="44" cy="44" r="35" stroke="currentColor" strokeDasharray="45 8 3 8" strokeOpacity=".56" />
        <path
          d="M68 3l2.5 8L78 14l-7.5 2.5L68 24l-3-7.5-7-2.5 7-3zM15 60l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"
          fill="currentColor"
        />
      </svg>
      <Icon className="genre-symbol" size={44} strokeWidth={1.6} />
    </div>
  );
}
