import { z } from "zod";
import { isUpload } from "./images";
const id = z.string().regex(/^[\w-]{11}$/);
const httpUrl = z.url({ protocol: /^https?$/ }).max(2048);
const personalPlaylist = z.object({ discoverable:z.boolean().optional(),coverId:id.optional(), id: z.string().uuid(), name: z.string().trim().min(1).max(100), description: z.string().max(1000), storyIds: z.array(id).max(2000), visibility: z.enum(["private", "public"]), updatedAt: z.string().datetime() }).transform(p=>({...p,discoverable:p.visibility==="public"&&!!p.discoverable,coverId:p.coverId&&p.storyIds.includes(p.coverId)?p.coverId:undefined}));
export const librarySchema = z.object({
  alerts:z.object({stories:z.boolean(),announcements:z.boolean(),followedOnly:z.boolean(),shorts:z.boolean(),live:z.boolean()}).optional(),
  wrapped:z.boolean().optional(),sessions:z.array(z.object({session:z.uuid(),id,seconds:z.number().int().min(1).max(7200),date:z.iso.datetime(),started:z.boolean(),finished:z.boolean()})).max(3000).optional(),
  personalized:z.boolean().optional(),preferredMinutes:z.number().int().min(0).max(600).optional(),followedSeries:z.array(z.string().max(150)).max(500).optional(),
  favorites: z.array(id).max(5000), watchLater: z.array(id).max(5000), completed: z.array(id).max(5000),
  history: z.array(z.object({ id, position: z.number().min(0), duration: z.number().min(0), updatedAt: z.string().datetime(), completed: z.boolean() })).max(3000),
  playlists: z.array(personalPlaylist).max(200), notes: z.record(id, z.string().max(10000)), ratings: z.record(id, z.number().int().min(1).max(5)),
  bookmarks: z.array(z.object({ id: z.string().uuid(), storyId: id, position: z.number().min(0), label: z.string().max(200) })).max(2000),
  interests: z.array(z.string().max(80)).max(30), savedAuthors: z.array(z.string().max(150)).max(300), savedArtists: z.array(z.string().max(150)).max(300),
  favoritePlaylists: z.array(z.string().max(100)).max(500).default([]),
  goal: z.number().int().min(1).max(365), consent: z.boolean(), notifications: z.boolean(), lastSeen: z.string().datetime().nullable()
});
export const editorialSchema = z.object({ videoId: id, title: z.string().trim().max(200).optional(), titleBn: z.string().max(200).optional(), author: z.string().max(200).optional(), artists: z.array(z.string().max(150)).max(50).optional(), genres: z.array(z.string().max(80)).max(20).optional(), character: z.string().max(150).optional(), seriesOrder:z.number().positive().max(100000).optional(),work:z.string().trim().max(180).optional(), series: z.string().max(150).optional(), synopsis: z.string().max(3000).optional(), format: z.enum(["story", "trailer", "compilation", "announcement", "other"]).optional(), episode: z.number().int().positive().optional(), source: httpUrl, published: z.boolean(), featured: z.boolean().optional() });
export const resourceSchema = z.strictObject({
  slug: z.string().regex(/^[a-z0-9-]+$/).max(100),
  name: z.string().trim().min(1).max(150),
  nameBn: z.string().max(150).optional(),
  description: z.string().max(5000).optional(),
  image: z.string().refine(isUpload).optional(),
  source: httpUrl,
  published: z.boolean(),
});
