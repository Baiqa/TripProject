import { InvitePreview } from "@/components/invite/invite-preview";

export default async function InvitePage({ params }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  return <InvitePreview token={token} />;
}
