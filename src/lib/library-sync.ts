import type { LibraryData } from "./types";
export function mergeGuestLibrary(local:LibraryData,remote:LibraryData):LibraryData {
 const union=(a:string[],b:string[])=>[...new Set([...a,...b])];
 const history=[...new Map([...local.history,...remote.history].sort((a,b)=>a.updatedAt.localeCompare(b.updatedAt)).map(p=>[p.id,p])).values()].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
 const playlists=[...new Map([...remote.playlists,...local.playlists].sort((a,b)=>a.updatedAt.localeCompare(b.updatedAt)).map(p=>[p.id,p])).values()];
 return {...remote,favorites:union(local.favorites,remote.favorites),favoritePlaylists:union(local.favoritePlaylists||[],remote.favoritePlaylists||[]),watchLater:union(local.watchLater,remote.watchLater),completed:union(local.completed,remote.completed),interests:union(local.interests,remote.interests),savedAuthors:union(local.savedAuthors,remote.savedAuthors),savedArtists:union(local.savedArtists,remote.savedArtists),bookmarks:[...new Map([...remote.bookmarks,...local.bookmarks].map(b=>[b.id,b])).values()],history,playlists,notes:{...remote.notes,...local.notes},ratings:{...remote.ratings,...local.ratings},consent:local.consent||remote.consent,lastSeen:remote.lastSeen || local.lastSeen,notifications:local.notifications||remote.notifications};
}
export function chooseCloudLibrary(local:{data:LibraryData;cloudOwner:string|null;revision:number},userId:string,remote:LibraryData|null,remoteRevision:number,empty:LibraryData):LibraryData {
 if(local.cloudOwner&&local.cloudOwner!==userId)return remote||{...empty};
 if(!local.cloudOwner)return remote?mergeGuestLibrary(local.data,remote):local.data;
 if(!remote && local.revision>0)return {...empty};
 if(remoteRevision>local.revision)return remote||{...empty};
 return local.data;
}
