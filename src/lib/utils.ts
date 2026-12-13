import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }
export const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]+/g, "-").replace(/^-|-$/g, "");
export function duration(seconds: number, compact = false) {
  if(seconds<=0&&!compact)return "Duration unavailable";
  const h = Math.floor(seconds / 3600), m = Math.floor(seconds % 3600 / 60);
  return compact ? `${h ? `${h}:` : ""}${h ? String(m).padStart(2, "0") : m}:${String(Math.floor(seconds % 60)).padStart(2, "0")}` : `${h ? `${h} hr ` : ""}${m} min`;
}
export const number = (value: number | null | undefined) => value == null ? "Unavailable" : Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
export const date = (value: string) => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
export const youtubeUrl = (id: string) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
export function parseDuration(iso: string) {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  return match ? Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0) : 0;
}
