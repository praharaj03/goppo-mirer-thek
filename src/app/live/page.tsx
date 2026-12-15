import { ChannelPage } from "@/components/channel-page";
export const metadata = { title: "Broadcasts", robots: { index: false, follow: false } };
export default function Page() {
  return <ChannelPage kind="live" />;
}
