import { redirect } from "next/navigation";
import { getSupabaseServer } from "@/lib/supabase/server";
import type { Topic } from "@/lib/types";
import { TopicsClient } from "./topics-client";

export const metadata = { title: "Topics" };

export default async function TopicsPage() {
  const supabase = await getSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: topics } = await supabase
    .from("topics")
    .select("*")
    .eq("user_id", user.id)
    .eq("status", "suggested")
    .order("created_at", { ascending: false })
    .returns<Topic[]>();

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Topics</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Pick one to draft a full post — or generate more.
          </p>
        </div>
      </div>

      <TopicsClient initialTopics={topics ?? []} />
    </div>
  );
}
