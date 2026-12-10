import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { AppNavbar } from "@/components/dashboard/AppNavbar";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAuthSession();

  if (!session?.user?.id) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppNavbar
        userName={session.user.name || "User"}
        userEmail={session.user.email || ""}
        plan={session.user.plan || "FREE"}
      />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">{children}</main>
    </div>
  );
}
