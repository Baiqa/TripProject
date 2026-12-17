import type { Metadata } from "next";
import { MembersList } from "@/components/members/members-list";

export const metadata: Metadata = { title: "Участники" };

export default async function MembersPage({ params }: PageProps<"/trips/[tripId]/members">) {
  const { tripId } = await params;
  return <MembersList tripId={tripId} />;
}
