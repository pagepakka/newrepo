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
    <div className="min-h-screen bg-background text-foreground">
      <AppNavbar
        userName={session.user.name || "User"}
        userEmail={session.user.email || ""}
        plan={session.user.plan || "FREE"}
      />
      <main className="min-h-screen min-w-0 pt-16 lg:ml-64">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}
