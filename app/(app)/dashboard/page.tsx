import Link from "next/link";
import { redirect } from "next/navigation";
import { formatInTimeZone } from "date-fns-tz";
import { getSupabaseServer } from "@/lib/supabase/server";
import type { Post, Profile, Topic } from "@/lib/types";

export const metadata = { title: "Dashboard" };

const DAY_LABELS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export default async function DashboardPage() {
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
  if (!profile?.onboarded_at) redirect("/onboarding");

  const tz = profile.timezone || "UTC";
  const now = new Date();
  // ISO "i" returns 1=Mon..7=Sun. Map to 0=Sun..6=Sat for preferred_post_days.
  const isoDay = Number(formatInTimeZone(now, tz, "i"));
  const dow = isoDay === 7 ? 0 : isoDay;

  const isPostingDay = profile.preferred_post_days.includes(dow);

  const [{ data: suggestedTopics }, { data: drafts }, { data: lastPublished }] =
    await Promise.all([
      supabase
        .from("topics")
        .select("*")
        .eq("user_id", user.id)
        .eq("status", "suggested")
        .order("created_at", { ascending: false })
        .limit(3)
        .returns<Topic[]>(),
      supabase
        .from("posts")
        .select("*")
        .eq("user_id", user.id)
        .eq("status", "draft")
        .order("updated_at", { ascending: false })
        .limit(3)
        .returns<Post[]>(),
      supabase
        .from("posts")
        .select("*")
        .eq("user_id", user.id)
        .eq("status", "published")
        .order("published_at", { ascending: false })
        .limit(1)
        .returns<Post[]>(),
    ]);

  const lastPub = lastPublished?.[0]?.published_at
    ? new Date(lastPublished[0].published_at)
    : null;
  const daysSince = lastPub
    ? Math.floor((now.getTime() - lastPub.getTime()) / (1000 * 60 * 60 * 24))
    : null;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Hi {profile.display_name ?? ""} 👋
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          {isPostingDay
            ? `Today is a ${DAY_LABELS[dow]} — one of your posting days.`
            : `Today is ${DAY_LABELS[dow]}. Your next posting day is coming up.`}
          {daysSince !== null
            ? ` Last published ${daysSince} day${daysSince === 1 ? "" : "s"} ago.`
            : " You haven't published a post yet."}
        </p>
      </div>

      {isPostingDay ? (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm dark:border-amber-900 dark:bg-amber-950/40">
          <strong>It&apos;s a posting day.</strong> Pick a topic below or open a
          draft to publish.
        </div>
      ) : null}

      <Section
        title="Suggested for today"
        link={{ href: "/topics", label: "All topics →" }}
      >
        {suggestedTopics && suggestedTopics.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-3">
            {suggestedTopics.map((t) => (
              <li
                key={t.id}
                className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
              >
                <p className="font-medium leading-snug">{t.title}</p>
                {t.angle ? (
                  <p className="mt-1 text-xs text-zinc-500 line-clamp-3">
                    {t.angle}
                  </p>
                ) : null}
                <Link
                  href="/topics"
                  className="mt-3 inline-block text-xs font-medium text-zinc-700 hover:underline dark:text-zinc-300"
                >
                  Open in topics →
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty cta="Suggest topics" href="/topics" />
        )}
      </Section>

      <Section
        title="Your drafts"
        link={{ href: "/posts", label: "All posts →" }}
      >
        {drafts && drafts.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-3">
            {drafts.map((p) => (
              <li
                key={p.id}
                className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
              >
                <p className="line-clamp-4 text-sm">{p.body}</p>
                <Link
                  href={`/posts/${p.id}`}
                  className="mt-3 inline-block text-xs font-medium text-zinc-700 hover:underline dark:text-zinc-300"
                >
                  Open editor →
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty cta="Generate a post" href="/topics" />
        )}
      </Section>
    </div>
  );
}

function Section({
  title,
  link,
  children,
}: {
  title: string;
  link?: { href: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          {title}
        </h2>
        {link ? (
          <Link
            href={link.href}
            className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            {link.label}
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function Empty({ cta, href }: { cta: string; href: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-950">
      Nothing here yet.{" "}
      <Link href={href} className="font-medium underline">
        {cta}
      </Link>
    </div>
  );
}
