import { redirect } from "next/navigation";
import { getSupabaseServer } from "@/lib/supabase/server";
import { OnboardingWizard } from "./wizard";
import type { Profile } from "@/lib/types";

export const metadata = { title: "Onboarding" };

export default async function OnboardingPage() {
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

  if (profile?.onboarded_at) redirect("/dashboard");

  // Best-effort default timezone — overridden client-side in step 4.
  return (
    <div className="mx-auto w-full max-w-2xl">
      <h1 className="mb-2 text-2xl font-semibold tracking-tight">
        Tell us about you
      </h1>
      <p className="mb-8 text-sm text-zinc-500">
        Takes about 2 minutes. We&apos;ll use this to draft posts in your voice.
      </p>
      <OnboardingWizard initialEmail={user.email ?? ""} />
    </div>
  );
}
