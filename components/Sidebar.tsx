import Link from "next/link";
import { signOut } from "@/app/(app)/actions";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/topics", label: "Topics" },
  { href: "/posts", label: "Posts" },
];

export function Sidebar({
  email,
  hideNav,
}: {
  email: string;
  hideNav?: boolean;
}) {
  return (
    <aside className="hidden w-56 shrink-0 flex-col border-r border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950 sm:flex">
      <div className="mb-6 px-2">
        <Link href="/dashboard" className="text-base font-semibold tracking-tight">
          LinkedIn Scheduler
        </Link>
      </div>

      {!hideNav && (
        <nav className="flex flex-col gap-1">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}

      <div className="mt-auto space-y-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
        <p className="truncate px-3 text-xs text-zinc-500" title={email}>
          {email}
        </p>
        <form action={signOut}>
          <button
            type="submit"
            className="w-full rounded-md px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
