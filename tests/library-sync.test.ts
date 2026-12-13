import { describe,it,expect } from "vitest";
import { chooseCloudLibrary,mergeGuestLibrary } from "../src/lib/library-sync";
import type { LibraryData } from "../src/lib/types";
const empty:LibraryData={favorites:[],watchLater:[],completed:[],history:[],playlists:[],favoritePlaylists:[],notes:{},ratings:{},bookmarks:[],interests:[],savedAuthors:[],savedArtists:[],goal:12,consent:false,notifications:false,lastSeen:null};
describe("account-isolated library synchronization",()=>{
 it("migrates explicit guest data into the first account without discarding either collection",()=>{const guest={...empty,favorites:["cMy63zEbB_s"]},cloud={...empty,favorites:["uxHB-fEZqFg"]};expect(mergeGuestLibrary(guest,cloud).favorites).toEqual(["cMy63zEbB_s","uxHB-fEZqFg"]);});
 it("never merges a different account’s private notes or favorites",()=>{const local={data:{...empty,notes:{cMy63zEbB_s:"Private to account A"}},cloudOwner:"user_A",revision:5};expect(chooseCloudLibrary(local,"user_B",empty,2,empty).notes).toEqual({});});
 it("accepts newer remote deletions instead of restoring a removed favorite",()=>{const local={data:{...empty,favorites:["cMy63zEbB_s"]},cloudOwner:"user_A",revision:2};expect(chooseCloudLibrary(local,"user_A",empty,3,empty).favorites).toEqual([]);});
 it("preserves unsynced local changes when its base revision matches",()=>{const local={data:{...empty,notes:{cMy63zEbB_s:"An offline note"}},cloudOwner:"user_A",revision:2};expect(chooseCloudLibrary(local,"user_A",empty,2,empty).notes).toEqual(local.data.notes);});
});
