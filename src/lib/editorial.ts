import { youtubeThumbnail } from "./images";
import type { PublicProfile, Story, StoryFormat } from "./types";
import { slugify } from "./utils";
export const CHANNEL_ID = "UCkvRE7QapbwT97rFj40u1Dw";
// YouTube's Videos tab, including completed premieres.
export const VIDEO_PLAYLIST_ID = "UULF" + CHANNEL_ID.slice(2);
export const CHANNEL_URL = "https://www.youtube.com/@realmir";
export const genres = [
  { slug: "horror", name: "Horror", bn: "ভৌতিক", description: "For the stories that stay with you after the lights go out.", color: "#9B1C1C", icon: "ghost" },
  { slug: "detective", name: "Detective", bn: "গোয়েন্দা", description: "Follow the clues. Trust your instincts. Find the truth.", color: "#536258", icon: "search" },
  { slug: "mystery", name: "Mystery", bn: "রহস্য", description: "Some doors were never meant to be opened.", color: "#625575", icon: "key" },
  { slug: "thriller", name: "Thriller", bn: "রোমাঞ্চ", description: "One more twist. Just one more chapter.", color: "#78504c", icon: "flame" },
  { slug: "classic-literature", name: "Classics", bn: "ধ্রুপদী সাহিত্য", description: "Timeless words, brought to life by familiar voices.", color: "#75704e", icon: "book" },
  { slug: "adventure", name: "Adventure", bn: "অভিযান", description: "Leave the familiar behind. A world awaits.", color: "#46665f", icon: "compass" },
  { slug: "romance", name: "Romance", bn: "প্রেম", description: "The many, beautiful complications of the heart.", color: "#895e6c", icon: "heart" },
  { slug: "comedy", name: "Comedy", bn: "হাস্যরস", description: "A lighter chapter for a brighter day.", color: "#8a7850", icon: "smile" },
  ...["Supernatural", "Science Fiction", "Historical Fiction", "Psychological", "Crime", "Drama", "Folklore", "Children's Stories"].map(name => ({ slug: slugify(name), name, bn: "", description: "Discover another corner of Bengali storytelling.", color: "#565c55", icon: "book" }))
];
// These literary associations are curated separately from YouTube metadata.
// Sources identify adaptations; no unverified Feluda adaptations are added.
export const literaryMetadata: Record<string, Partial<Story>> = {
  "fxDFk6qKsHs": { work:"Parineeta", title: "Parineeta", titleBn: "পরিণীতা", author: "Sarat Chandra Chattopadhyay", genres: ["romance", "classic-literature"], editorialSource: "https://bengali-audiobook.link/audiobooks/parineeta" },
  "uxHB-fEZqFg": { work:"Chiriyakhana", title: "Chiriyakhana", titleBn: "চিড়িয়াখানা", author: "Sharadindu Bandyopadhyay", character: "Byomkesh Bakshi", genres: ["detective", "mystery"], editorialSource: "https://bengali-audiobook.link/audiobooks/chiriyakhana" },
  "zCbrDypevJI": { title: "Aranyak · Part 1", titleBn: "আরণ্যক", author: "Bibhutibhushan Bandyopadhyay", genres: ["classic-literature", "adventure"], series: "Aranyak", work:"Aranyak", editorialSource: "https://bengali-audiobook.link/audiobooks/aranyak" },
  "BGrdMnh2pEs": { work:"The Valley of Fear", title: "The Valley of Fear", titleBn: "ভ্যালি অফ ফিয়ার", author: "Arthur Conan Doyle", character: "Sherlock Holmes", genres: ["detective", "mystery"], editorialSource: "https://www.youtube.com/watch?v=BGrdMnh2pEs" },
  "A5YgdQUtBoE": { title: "Taranath Tantrik-er Aschorjyo Duniya", titleBn: "তারানাথ তান্ত্রিকের আশ্চর্য দুনিয়া", author: "Taradas Bandyopadhyay", character: "Taranath Tantrik", genres: ["horror", "supernatural"], editorialSource: "https://moodkolkata.com/channels/mir-afsar-ali" },
  "cMy63zEbB_s": { title: "Taranath Tantrik o Panchamundir Asan", titleBn: "তারানাথ তান্ত্রিক ও পঞ্চমুণ্ডির আসন", author: "Taradas Bandyopadhyay", character: "Taranath Tantrik", genres: ["horror", "supernatural"], editorialSource: "https://moodkolkata.com/channels/mir-afsar-ali" },
  "8q0cJ-u6MO8": { title: "Taranath Tantrik o Brahmapishach", titleBn: "তারানাথ তান্ত্রিক ও ব্রহ্মপিশাচ", author: "Taradas Bandyopadhyay", character: "Taranath Tantrik", genres: ["horror", "supernatural"], editorialSource: "https://moodkolkata.com/channels/mir-afsar-ali" }
};
export function inferFormat(title: string): StoryFormat {
  if (/trailer|teaser|promo/i.test(title)) return "trailer";
  if (/compilation|full episode|award winning stories/i.test(title)) return "compilation";
  if (/GMT\s*shorts/i.test(title)) return "story";
  if (/Goppo\s*Mir|গপ্পো.*মীর/i.test(title)) return "story";
  return "other";
}
export function normalizeStory(id: string, title: string, extra: Partial<Story> = {}): Story {
  const author = title.match(/\bBy\s+([^|#]+)/i)?.[1]?.trim() || "Credits in original description";
  const clean = title.replace(/^#GoppoMirerThek\s*(?:Ep(?:isode)?\s*\d+)?\s*\|\s*/i, "").split(/\s+(?:By|by)\s+|\s*\|\s*/)[0].trim();
  const metadata = literaryMetadata[id] || {};
  return { id, slug: `${slugify(metadata.title || clean)}-${id}`, title: clean, officialTitle: title, author, artists: [], genres: [], format: inferFormat(title), duration: 0, publishedAt: "", description: "", views: null, likes: null, comments: null, embeddable: true, source: `https://www.youtube.com/watch?v=${id}`, ...extra, ...metadata, thumbnail: youtubeThumbnail(id) };
}
export const authorBn: Record<string, string> = {
  "Bibhutibhushan Bandyopadhyay": "বিভূতিভূষণ বন্দ্যোপাধ্যায়", "Bibhutibhushan Bandopadhyay": "বিভূতিভূষণ বন্দ্যোপাধ্যায়",
  "Taradas Bandyopadhyay": "তারাদাস বন্দ্যোপাধ্যায়", "Taradas Bandopadhyay": "তারাদাস বন্দ্যোপাধ্যায়",
  "Rabindranath Tagore": "রবীন্দ্রনাথ ঠাকুর", "Sarat Chandra Chattopadhyay": "শরৎচন্দ্র চট্টোপাধ্যায়", "Arthur Conan Doyle": "আর্থার কোনান ডয়েল",
  "Sharadindu Bandyopadhyay": "শরদিন্দু বন্দ্যোপাধ্যায়", "Avik Sarkar": "অভীক সরকার"
};
export function catalogGenres(resources?:Record<string,PublicProfile[]>){
 const custom=resources?.genres||[];
 return [...genres.map(g=>{const profile=custom.find(p=>p.slug===g.slug);return profile?{...g,name:profile.name,bn:profile.nameBn||g.bn,description:profile.description||g.description}:g;}),...custom.filter(p=>!genres.some(g=>g.slug===p.slug)).map(p=>({slug:p.slug,name:p.name,bn:p.nameBn||"",description:p.description||"Explore another corner of the literary library.",color:"#655742",icon:"book"}))];
}
