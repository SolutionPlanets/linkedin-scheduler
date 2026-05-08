"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  deletePost,
  regenerateImageAction,
  regenerateTextAction,
  updatePost,
} from "@/app/(app)/posts/[id]/actions";
import type { Post } from "@/lib/types";
import { CopyToLinkedInButton } from "./CopyToLinkedInButton";

const MAX_CHARS = 3000;

export function PostEditor({ post }: { post: Post }) {
  const [body, setBody] = useState(post.body);
  const [hashtags, setHashtags] = useState(post.hashtags.join(" "));
  const [imagePrompt, setImagePrompt] = useState(post.image_prompt ?? "");
  const [imageUrl, setImageUrl] = useState(post.image_url);
  const [savePending, startSave] = useTransition();
  const [textPending, startText] = useTransition();
  const [imgPending, startImg] = useTransition();
  const [delPending, startDel] = useTransition();

  const dirty =
    body !== post.body ||
    hashtags !== post.hashtags.join(" ") ||
    imagePrompt !== (post.image_prompt ?? "");

  const charCount = body.length;
  const overLimit = charCount > MAX_CHARS;

  const parseHashtags = (raw: string) =>
    raw
      .split(/[\s,]+/)
      .map((h) => h.replace(/^#/, "").trim())
      .filter(Boolean);

  const save = () =>
    startSave(async () => {
      const res = await updatePost({
        postId: post.id,
        body,
        hashtags: parseHashtags(hashtags),
        image_prompt: imagePrompt,
      });
      if (res?.error) toast.error(res.error);
      else toast.success("Saved.");
    });

  const regenerateText = () =>
    startText(async () => {
      const res = await regenerateTextAction({ postId: post.id });
      if (res?.error) toast.error(res.error);
      else {
        toast.success("Post rewritten — refresh to see.");
        window.location.reload();
      }
    });

  const regenerateImage = () =>
    startImg(async () => {
      const res = await regenerateImageAction({
        postId: post.id,
        prompt: imagePrompt,
      });
      if (res?.error) toast.error(res.error);
      else if (res?.image_url) {
        setImageUrl(res.image_url);
        toast.success("New image ready.");
      }
    });

  const remove = () =>
    startDel(async () => {
      if (!confirm("Delete this post?")) return;
      const res = await deletePost({ postId: post.id });
      if (res?.error) toast.error(res.error);
      else window.location.assign("/posts");
    });

  const isPublished = post.status === "published";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {isPublished ? "Published post" : "Draft post"}
          </h1>
          {isPublished && post.published_at ? (
            <p className="mt-1 text-xs text-zinc-500">
              Marked published{" "}
              {new Date(post.published_at).toLocaleString()}.
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={remove}
          disabled={delPending}
          className="text-sm text-red-600 hover:underline disabled:opacity-50"
        >
          Delete
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <label className="mb-2 flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>Post body</span>
              <span className={overLimit ? "text-red-600" : ""}>
                {charCount} / {MAX_CHARS}
              </span>
            </label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={14}
              className="w-full resize-y rounded-md border border-zinc-200 bg-white p-3 text-sm leading-relaxed outline-none focus:border-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:focus:border-zinc-100"
            />
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <label className="mb-2 block text-xs font-medium text-zinc-500">
              Hashtags
            </label>
            <input
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
              placeholder="space-separated, no # needed"
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:focus:border-zinc-100"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={save}
              disabled={!dirty || savePending || overLimit}
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              {savePending ? "Saving…" : "Save draft"}
            </button>
            <button
              type="button"
              onClick={regenerateText}
              disabled={textPending}
              className="rounded-md border border-zinc-300 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              {textPending ? "Rewriting…" : "Regenerate text"}
            </button>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <p className="mb-2 text-xs font-medium text-zinc-500">Image</p>
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt=""
                className="aspect-square w-full rounded-md object-cover"
                width={320}
                height={320}
              />
            ) : (
              <div className="flex aspect-square w-full items-center justify-center rounded-md bg-zinc-100 text-xs text-zinc-500 dark:bg-zinc-900">
                {imgPending ? "Generating…" : "No image yet"}
              </div>
            )}
            <textarea
              value={imagePrompt}
              onChange={(e) => setImagePrompt(e.target.value)}
              rows={3}
              placeholder="Image prompt"
              className="mt-3 w-full resize-y rounded-md border border-zinc-200 bg-white p-2 text-xs outline-none focus:border-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:focus:border-zinc-100"
            />
            <button
              type="button"
              onClick={regenerateImage}
              disabled={imgPending}
              className="mt-2 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              {imgPending ? "Generating…" : imageUrl ? "Regenerate image" : "Generate image"}
            </button>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <p className="mb-2 text-xs font-medium text-zinc-500">Publish</p>
            <CopyToLinkedInButton
              postId={post.id}
              body={body}
              hashtags={parseHashtags(hashtags)}
              imageUrl={imageUrl ?? undefined}
              isPublished={isPublished}
            />
            <p className="mt-2 text-xs text-zinc-500">
              Copies the post text to your clipboard, downloads the image, and
              opens LinkedIn&apos;s share dialog.
            </p>
          </div>
        </aside>
      </div>

    </div>
  );
}
