"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSupabaseServer } from "@/lib/supabase/server";
import { anthropicModels, generatePost } from "@/lib/anthropic";
import { generateImage } from "@/lib/gemini-image";
import type { Post, Profile, Topic } from "@/lib/types";

async function requirePost(postId: string) {
  const supabase = await getSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in.");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<Profile>();
  if (!profile) throw new Error("Profile not found.");

  const { data: post } = await supabase
    .from("posts")
    .select("*")
    .eq("id", postId)
    .eq("user_id", user.id)
    .maybeSingle<Post>();
  if (!post) throw new Error("Post not found.");

  return { supabase, profile, post };
}

const updateSchema = z.object({
  postId: z.string().uuid(),
  body: z.string().min(1).max(3000),
  hashtags: z.array(z.string().max(60)).max(20),
  image_prompt: z.string().max(1000).optional(),
});

export async function updatePost(input: z.input<typeof updateSchema>) {
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid post." };

  try {
    const { supabase, post } = await requirePost(parsed.data.postId);
    const { error } = await supabase
      .from("posts")
      .update({
        body: parsed.data.body,
        hashtags: parsed.data.hashtags
          .map((h) => h.replace(/^#/, "").trim())
          .filter(Boolean),
        image_prompt: parsed.data.image_prompt ?? post.image_prompt,
        updated_at: new Date().toISOString(),
      })
      .eq("id", post.id)
      .eq("user_id", post.user_id);
    if (error) return { error: error.message };

    revalidatePath(`/posts/${post.id}`);
    revalidatePath("/posts");
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to save." };
  }
}

const idSchema = z.object({ postId: z.string().uuid() });

export async function regenerateImageAction(input: { postId: string; prompt?: string }) {
  const parsed = z
    .object({ postId: z.string().uuid(), prompt: z.string().max(1000).optional() })
    .safeParse(input);
  if (!parsed.success) return { error: "Invalid input." };

  try {
    const { supabase, profile, post } = await requirePost(parsed.data.postId);
    const prompt = (parsed.data.prompt ?? post.image_prompt ?? post.body.slice(0, 200)).trim();
    if (!prompt) return { error: "No prompt to generate from." };

    const { url, model } = await generateImage({
      prompt,
      userId: profile.id,
      postId: post.id,
    });

    const { error } = await supabase
      .from("posts")
      .update({
        image_url: url,
        image_prompt: prompt,
        model_image: model,
        updated_at: new Date().toISOString(),
      })
      .eq("id", post.id)
      .eq("user_id", profile.id);
    if (error) return { error: error.message };

    revalidatePath(`/posts/${post.id}`);
    return { image_url: url };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Image generation failed." };
  }
}

export async function regenerateTextAction(input: { postId: string }) {
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid post id." };

  try {
    const { supabase, profile, post } = await requirePost(parsed.data.postId);

    let topic: Pick<Topic, "title" | "angle" | "rationale"> | null = null;
    if (post.topic_id) {
      const { data } = await supabase
        .from("topics")
        .select("title, angle, rationale")
        .eq("id", post.topic_id)
        .maybeSingle();
      topic = data ?? null;
    }
    if (!topic) {
      topic = { title: post.body.slice(0, 80), angle: null, rationale: null };
    }

    const generated = await generatePost(profile, topic);
    const { error } = await supabase
      .from("posts")
      .update({
        body: generated.body,
        hashtags: generated.hashtags,
        image_prompt: generated.image_prompt || post.image_prompt,
        model_text: anthropicModels.text,
        updated_at: new Date().toISOString(),
      })
      .eq("id", post.id)
      .eq("user_id", profile.id);
    if (error) return { error: error.message };

    revalidatePath(`/posts/${post.id}`);
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to regenerate." };
  }
}

export async function markPublished(input: { postId: string }) {
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid post id." };

  try {
    const { supabase, post } = await requirePost(parsed.data.postId);
    const { error } = await supabase
      .from("posts")
      .update({
        status: "published",
        published_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", post.id)
      .eq("user_id", post.user_id);
    if (error) return { error: error.message };

    revalidatePath(`/posts/${post.id}`);
    revalidatePath("/posts");
    revalidatePath("/dashboard");
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to mark published." };
  }
}

export async function deletePost(input: { postId: string }) {
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid post id." };

  try {
    const { supabase, post } = await requirePost(parsed.data.postId);
    const { error } = await supabase
      .from("posts")
      .delete()
      .eq("id", post.id)
      .eq("user_id", post.user_id);
    if (error) return { error: error.message };

    revalidatePath("/posts");
    revalidatePath("/dashboard");
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to delete." };
  }
}
