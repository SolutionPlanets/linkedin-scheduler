import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getSupabaseServer } from "@/lib/supabase/server";
import { Sidebar } from "@/components/Sidebar";
import type { Profile } from "@/lib/types";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await getSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<Profile>();

  // First-time users: route to onboarding (unless they're already there).
  const h = await headers();
  const path = h.get("x-pathname") ?? "";
  const isOnboarding = path.startsWith("/onboarding");
  if (!profile?.onboarded_at && !isOnboarding) {
    redirect("/onboarding");
  }

  return (
    <div className="flex flex-1">
      <Sidebar email={user.email ?? ""} hideNav={!profile?.onboarded_at} />
      <div className="flex flex-1 flex-col">
        <main className="flex-1 p-6 sm:p-10">{children}</main>
      </div>
    </div>
  );
}
