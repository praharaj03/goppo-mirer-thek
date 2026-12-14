export type StoryFormat = "story" | "short" | "trailer" | "compilation" | "announcement" | "other";
export interface Story {
  id: string;
  slug: string;
  title: string;
  titleBn?: string;
  officialTitle: string;
  author: string;
  authors?: string[];
  artists: string[];
  character?: string;
  series?: string;
  episode?: number;
  genres: string[];
  format: StoryFormat;
  duration: number;
  publishedAt: string;
  thumbnail: string;
  description: string;
  synopsis?: string;
  views: number | null;
  likes: number | null;
  comments: number | null;
  embeddable: boolean;
  source: string;
  editorialSource?: string;
  fetchedAt?: string;
  featured?: boolean;
  fromFeed?: boolean;
  /** YouTube upload type, separate from the editorial GMT Shorts series. */
  isShort?: boolean;
  broadcast?: "live" | "upcoming";
  scheduledAt?:string;
  startedAt?:string;
  media?: {audio?:string;video?:string};
}
export interface OfficialPlaylist { id: string; title: string; description: string; thumbnail: string; videoIds: string[]; count: number }
export interface Channel { title: string; description: string; subscribers: number | null; views: number | null; videos: number | null; thumbnail?: string; fetchedAt: string; source: "youtube-api" | "user-provided" }
export interface PublicProfile {createdAt?:string;publishedAt?:string;slug:string;name:string;nameBn?:string;description?:string;image?:string;source:string;data?:Record<string,unknown>}
export interface Catalog { releaseVersion?:string; stories: Story[]; playlists: OfficialPlaylist[]; channel: Channel; lastSync: string | null; source: "youtube-api" | "reference-catalog"; resources?:Record<string,PublicProfile[]>; homepage?:{featuredVideoId?:string;announcement?:string};site?:{title?:string;tagline?:string} }
export interface Progress { id: string; position: number; duration: number; updatedAt: string; completed: boolean }
export interface PersonalPlaylist { id: string; name: string; description: string; storyIds: string[]; visibility: "private" | "public"; updatedAt: string }
export interface Bookmark { id: string; storyId: string; position: number; label: string }
export interface LibraryData {
  favorites: string[]; watchLater: string[]; completed: string[];
  history: Progress[]; playlists: PersonalPlaylist[]; notes: Record<string, string>;
  ratings: Record<string, number>; bookmarks: Bookmark[]; interests: string[];
  savedAuthors: string[]; savedArtists: string[]; goal: number;
  favoritePlaylists: string[];
  consent: boolean; notifications: boolean; lastSeen: string | null;
}
