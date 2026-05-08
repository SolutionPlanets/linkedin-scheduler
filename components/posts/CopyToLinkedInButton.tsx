"use client";

import { useState } from "react";
import { toast } from "sonner";
import { markPublished } from "@/app/(app)/posts/[id]/actions";

export function CopyToLinkedInButton({
  postId,
  body,
  hashtags,
  imageUrl,
  isPublished,
}: {
  postId: string;
  body: string;
  hashtags: string[];
  imageUrl?: string;
  isPublished: boolean;
}) {
  const [pending, setPending] = useState(false);

  const handleClick = async () => {
    setPending(true);
    try {
      const tagLine = hashtags.length
        ? "\n\n" + hashtags.map((h) => `#${h}`).join(" ")
        : "";
      const text = body + tagLine;

      try {
        await navigator.clipboard.writeText(text);
        toast.success("Post copied to clipboard.");
      } catch {
        toast.warning("Couldn't copy automatically — text shown in console.");
        console.info("Post text:\n\n" + text);
      }

      if (imageUrl) {
        const a = document.createElement("a");
        a.href = imageUrl;
        a.download = `linkedin-post-${postId}.webp`;
        a.target = "_blank";
        a.rel = "noopener";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }

      window.open(
        "https://www.linkedin.com/feed/?shareActive=true",
        "_blank",
        "noopener",
      );

      if (!isPublished) {
        const res = await markPublished({ postId });
        if (res?.error) toast.error(res.error);
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className="w-full rounded-md bg-[#0a66c2] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0858a8] disabled:opacity-50"
    >
      {pending
        ? "Working…"
        : isPublished
          ? "Copy & open LinkedIn again"
          : "Copy & open LinkedIn"}
    </button>
  );
}
