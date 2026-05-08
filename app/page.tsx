import Link from "next/link";
import { redirect } from "next/navigation";
import { getSupabaseServer } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await getSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="max-w-2xl space-y-6 text-center">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          LinkedIn posts, on autopilot.
        </h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400">
          Tell us about your work. We&apos;ll suggest topics, draft posts in
          your voice, and generate matching images. You stay in control of when
          and how to publish.
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/login"
            className="rounded-full bg-zinc-900 px-6 py-3 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Get started
          </Link>
        </div>
      </div>
    </main>
  );
}
