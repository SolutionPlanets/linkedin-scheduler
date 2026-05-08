import Link from "next/link";
import { redirect } from "next/navigation";
import { getSupabaseServer } from "@/lib/supabase/server";
import type { Post } from "@/lib/types";

export const metadata = { title: "Posts" };

export default async function PostsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: "drafts" | "published" }>;
}) {
  const supabase = await getSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const tab = params.tab === "published" ? "published" : "drafts";
  const status = tab === "drafts" ? "draft" : "published";

  const { data: posts } = await supabase
    .from("posts")
    .select("*")
    .eq("user_id", user.id)
    .eq("status", status)
    .order("updated_at", { ascending: false })
    .returns<Post[]>();

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="mb-6 flex items-end justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Posts</h1>
        <div className="flex gap-1 rounded-md border border-zinc-200 p-1 text-sm dark:border-zinc-800">
          <TabLink href="/posts?tab=drafts" active={tab === "drafts"}>
            Drafts
          </TabLink>
          <TabLink href="/posts?tab=published" active={tab === "published"}>
            Published
          </TabLink>
        </div>
      </div>

      {posts && posts.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2">
          {posts.map((p) => (
            <li
              key={p.id}
              className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
            >
              {p.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.image_url}
                  alt=""
                  className="aspect-video w-full object-cover"
                />
              ) : null}
              <div className="p-4">
                <p className="line-clamp-4 text-sm leading-relaxed">{p.body}</p>
                <div className="mt-3 flex items-center justify-between text-xs text-zinc-500">
                  <span>
                    {tab === "published" && p.published_at
                      ? `Published ${new Date(p.published_at).toLocaleDateString()}`
                      : `Updated ${new Date(p.updated_at).toLocaleDateString()}`}
                  </span>
                  <Link
                    href={`/posts/${p.id}`}
                    className="font-medium text-zinc-700 hover:underline dark:text-zinc-300"
                  >
                    Open →
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-950">
          {tab === "drafts" ? (
            <>
              No drafts yet.{" "}
              <Link href="/topics" className="font-medium underline">
                Generate one from a topic
              </Link>
              .
            </>
          ) : (
            <>You haven&apos;t published anything yet.</>
          )}
        </div>
      )}
    </div>
  );
}

function TabLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`rounded px-3 py-1 ${
        active
          ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
          : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      }`}
    >
      {children}
    </Link>
  );
}
