export type StoryFormat = "story" | "trailer" | "compilation" | "announcement" | "other";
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
  work?:string;seriesOrder?:number;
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
  media?: {audio?:string;video?:string};
}
export interface OfficialPlaylist { id: string; title: string; description: string; thumbnail: string; videoIds: string[]; count: number }
export interface Channel { title: string; description: string; subscribers: number | null; views: number | null; videos: number | null; thumbnail?: string; fetchedAt: string; source: "youtube-api" | "user-provided" }
export interface PublicProfile {createdAt?:string;publishedAt?:string;slug:string;name:string;nameBn?:string;description?:string;image?:string;source:string;data?:Record<string,unknown>}
export interface Catalog { search?:{queue:string[];total:number;options:ReturnType<typeof import("./catalog-page").facets>}; releaseVersion?:string; stories: Story[]; playlists: OfficialPlaylist[]; channel: Channel; lastSync: string | null; source: "youtube-api" | "reference-catalog"; resources?:Record<string,PublicProfile[]>; homepage?:{featuredVideoId?:string;announcement?:string};site?:{title?:string;tagline?:string} }
export interface Progress { id: string; position: number; duration: number; updatedAt: string; completed: boolean }
export interface PersonalPlaylist { discoverable?:boolean;coverId?:string; id: string; name: string; description: string; storyIds: string[]; visibility: "private" | "public"; updatedAt: string }
export interface Bookmark { id: string; storyId: string; position: number; label: string }
export interface ListeningSession {session:string;id:string;seconds:number;date:string;started:boolean;finished:boolean}
export interface LibraryData {
  alerts?:{stories:boolean;announcements:boolean;followedOnly:boolean;shorts:boolean;live:boolean};
  wrapped?:boolean;sessions?:ListeningSession[];
  personalized?:boolean; preferredMinutes?:number; followedSeries?:string[];
  favorites: string[]; watchLater: string[]; completed: string[];
  history: Progress[]; playlists: PersonalPlaylist[]; notes: Record<string, string>;
  ratings: Record<string, number>; bookmarks: Bookmark[]; interests: string[];
  savedAuthors: string[]; savedArtists: string[]; goal: number;
  favoritePlaylists: string[];
  consent: boolean; notifications: boolean; lastSeen: string | null;
}
