import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
export function PageHeading({eyebrow,title,description,children}:{eyebrow?:string;title:string;description?:string;children?:ReactNode}){return <div className="page-heading">{eyebrow?<div className="eyebrow"><span className="tiny-line"/>{eyebrow}</div>:null}<h1>{title}<span className="gold">.</span></h1>{description?<p>{description}</p>:null}{children}</div>;}
export function EmptyState({icon:Icon,title,description,action}:{icon:LucideIcon;title:string;description:string;action?:ReactNode}){return <div className="empty-state"><Icon strokeWidth={1}/><h2>{title}</h2><p>{description}</p>{action}</div>;}
