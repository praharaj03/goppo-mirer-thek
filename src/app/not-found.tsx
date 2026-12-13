import Link from "@/components/ui/navigation-link";
import { BookOpen } from "lucide-react";
export default function NotFound(){return <div className="empty-state"><BookOpen/><h1>A page from another story</h1><p>This chapter isn’t in the library. Let’s find one that is.</p><Link href="/explore" className="button button-gold">Back to the stories</Link></div>;}
