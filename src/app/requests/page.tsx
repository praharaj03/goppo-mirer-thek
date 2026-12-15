import { Community } from "@/components/community";
import { PageHeading } from "@/components/shared";
export const metadata = { title: "Story requests", robots: { index: false, follow: false } };
export default function Requests() {
  return (
    <>
      <PageHeading
        eyebrow="COMMUNITY"
        title="Story requests"
        description="Which literary work would you love to hear next?"
      />
      <Community />
    </>
  );
}
