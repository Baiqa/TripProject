import type { Metadata } from "next";
import { InvitePreview } from "@/components/invite/invite-preview";

export const metadata: Metadata = { title: "Приглашение в поездку" };

export default async function InvitePage({ params }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  return <InvitePreview token={token} />;
}
