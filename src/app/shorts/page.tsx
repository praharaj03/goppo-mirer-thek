import { ChannelPage } from "@/components/channel-page";
export const metadata = { title: "Shorts", robots: { index: false, follow: false } };
export default function Page() {
  return <ChannelPage kind="shorts" />;
}
