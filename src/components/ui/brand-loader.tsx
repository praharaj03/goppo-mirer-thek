import { artwork } from "@/lib/images";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface BrandLoaderProps {
  size?: "xs" | "sm" | "md" | "lg";
  label?: string;
  withCaption?: boolean;
  className?: string;
}

export function BrandLoader({
  size = "lg",
  label = "Opening the next chapter…",
  withCaption = true,
  className,
}: BrandLoaderProps) {
  const pixels = { xs: 20, sm: 32, md: 58, lg: 92 }[size];

  return (
    <div
      className={cn("brand-loader", `brand-loader-${size}`, className)}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <span className="brand-loader-circle" aria-hidden="true">
        <span className="brand-loader-ring" />
        <Image
          className="brand-loader-portrait"
          src={artwork("/images/mir-loader-portrait.jpg")}
          alt=""
          width={pixels}
          height={pixels}
          style={{ width: pixels, height: pixels, borderRadius: "50%", objectFit: "cover" }}
          priority
        />
      </span>
      {withCaption ? (
        <div className="brand-loader-caption" aria-hidden="true">
          <p lang="bn">একটু অপেক্ষা, গল্প আসছে…</p>
          <span>{label}</span>
        </div>
      ) : null}
    </div>
  );
}
