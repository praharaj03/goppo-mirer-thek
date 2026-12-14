import type { Story } from "@/lib/types";
import { useNotice } from "@/lib/store";
export async function shareLink(title: string, url: string) {
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    useNotice.getState().show("Link copied.");
  } catch {
    window.prompt("Copy this link", url);
  }
}
export function shareStory(story: Story) {
  return shareLink(story.title, new URL("/story/" + encodeURIComponent(story.slug), location.origin).href);
}
export function watchOnYouTube(story: Story, seconds = 0) {
  if (story.isShort) return "https://www.youtube.com/shorts/" + story.id;
  const url = new URL("https://www.youtube.com/watch");
  url.searchParams.set("v", story.id);
  if (seconds >= 1) url.searchParams.set("t", Math.floor(seconds) + "s");
  return url.href;
}
