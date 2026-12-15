import { artwork } from "@/lib/images";
import Image from "next/image";
import { BookOpen, Mic2 } from "lucide-react";
import portraits from "@/data/portraits.json";

type Portrait = { src: string; source?: string; position?: string; zoom?: number };
export function portraitFor(name: string): Portrait | undefined {
  if (!Object.hasOwn(portraits, name)) return;
  const portrait = portraits[name as keyof typeof portraits];
  return { ...portrait, src: artwork(portrait.src) };
}

export function PersonPortrait({
  name,
  artist = false,
  image,
}: {
  name: string;
  artist?: boolean;
  image?: string;
}) {
  const portrait = portraitFor(name);
  const src = image || portrait?.src;
  const Icon = artist ? Mic2 : BookOpen;
  return (
    <span className="person-portrait" aria-hidden>
      {src ? (
        <Image
          src={src}
          alt=""
          width={portrait?.zoom ? 480 : 240}
          height={portrait?.zoom ? 480 : 240}
          overrideSrc={src}
          sizes="(max-width:760px) 100px, 180px"
          style={{
            objectPosition: portrait?.position,
            transformOrigin: portrait?.position,
            transform: portrait?.zoom ? "scale(" + portrait.zoom + ")" : undefined,
          }}
        />
      ) : (
        <Icon strokeWidth={1.35} />
      )}
    </span>
  );
}
