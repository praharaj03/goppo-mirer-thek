"use client";
import {requireLibrary} from "@/lib/store";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { useLibrary } from "@/lib/store";
export function PlaylistFavorite({id,name}:{id:string;name:string}){const saved=useLibrary(s=>s.data.favoritePlaylists.includes(id));return <button className={`icon-button ${saved?"gold":""}`} aria-label={`${saved?"Unfavorite":"Favorite"} playlist ${name}`} onClick={()=>{if(!requireLibrary())return;useLibrary.getState().toggle("favoritePlaylists",id);toast.success(saved?"Playlist removed from saved shelves.":"Playlist saved in your library.");}}><Heart size={16} fill={saved?"currentColor":"none"}/></button>;}
