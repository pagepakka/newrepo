import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TrackingOnlyForm } from "@/components/tracking/TrackingOnlyForm";

export const dynamic = "force-dynamic";

export default async function NewTrackingOnlyPage() {
  const session = await getAuthSession();
  if (!session?.user?.id) redirect("/login");

  const connections = await prisma.telegramConnection.findMany({
    where: {
      userId: session.user.id,
      status: "ACTIVE",
      channelId: { not: null },
    },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      label: true,
      botUsername: true,
      channelId: true,
      channelTitle: true,
    },
  });

  return <TrackingOnlyForm connections={connections} />;
}
