"use client";
import {AdminSignIn} from "./account";
import {ShieldCheck} from "lucide-react";
import {PageHeading,EmptyState} from "./shared";
export function AdminAccess({authEnabled,message}:{authEnabled:boolean;message:string}){return <><PageHeading eyebrow="THE EDITOR’S DESK" title="A carefully kept library"/><EmptyState icon={ShieldCheck} title="Administrator access required" description={message} action={authEnabled?<AdminSignIn/>:undefined}/></>;}
