"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSupabaseServer } from "@/lib/supabase/server";
import {
  anthropicModels,
  generatePost,
  generateTopics,
} from "@/lib/anthropic";
import { generateImage } from "@/lib/gemini-image";
import type { Profile, Topic } from "@/lib/types";

async function requireProfile() {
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
  if (!profile?.onboarded_at) throw new Error("Onboarding incomplete.");
  return { supabase, user, profile };
}

export async function generateMoreTopics(): Promise<{ error?: string }> {
  try {
    const { supabase, profile } = await requireProfile();

    // Pull recent context to avoid repeats.
    const { data: recentTopics } = await supabase
      .from("topics")
      .select("title")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(20);

    const { data: recentPosts } = await supabase
      .from("posts")
      .select("body")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(5);

    const generated = await generateTopics(
      profile,
      (recentTopics ?? []).map((t) => t.title),
      (recentPosts ?? []).map((p) => p.body),
      5,
    );

    const rows = generated.map((t) => ({
      user_id: profile.id,
      title: t.title.slice(0, 200),
      angle: t.angle?.slice(0, 500) ?? null,
      rationale: t.rationale?.slice(0, 500) ?? null,
      status: "suggested" as const,
    }));

    const { error } = await supabase.from("topics").insert(rows);
    if (error) return { error: error.message };

    revalidatePath("/topics");
    revalidatePath("/dashboard");
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to generate topics." };
  }
}

const idSchema = z.object({ topicId: z.string().uuid() });

export async function dismissTopic(input: { topicId: string }) {
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid topic id." };

  const { supabase, profile } = await requireProfile();
  const { error } = await supabase
    .from("topics")
    .update({ status: "dismissed" })
    .eq("id", parsed.data.topicId)
    .eq("user_id", profile.id);
  if (error) return { error: error.message };

  revalidatePath("/topics");
  return {};
}

export async function startPostFromTopic(input: { topicId: string }) {
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid topic id." };

  const { supabase, profile } = await requireProfile();

  const { data: topic } = await supabase
    .from("topics")
    .select("*")
    .eq("id", parsed.data.topicId)
    .eq("user_id", profile.id)
    .maybeSingle<Topic>();
  if (!topic) return { error: "Topic not found." };

  let generated;
  try {
    generated = await generatePost(profile, {
      title: topic.title,
      angle: topic.angle,
      rationale: topic.rationale,
    });
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Failed to generate post.",
    };
  }

  const { data: inserted, error: insertError } = await supabase
    .from("posts")
    .insert({
      user_id: profile.id,
      topic_id: topic.id,
      body: generated.body,
      hashtags: generated.hashtags,
      image_prompt: generated.image_prompt,
      model_text: anthropicModels.text,
      status: "draft",
    })
    .select("id")
    .single();
  if (insertError || !inserted) {
    return { error: insertError?.message ?? "Failed to save post." };
  }

  await supabase
    .from("topics")
    .update({ status: "used" })
    .eq("id", topic.id)
    .eq("user_id", profile.id);

  // Best-effort image generation. Don't block the user if it fails;
  // they can retry from the editor.
  if (generated.image_prompt) {
    try {
      const { url, model } = await generateImage({
        prompt: generated.image_prompt,
        userId: profile.id,
        postId: inserted.id,
      });
      await supabase
        .from("posts")
        .update({ image_url: url, model_image: model })
        .eq("id", inserted.id)
        .eq("user_id", profile.id);
    } catch (e) {
      console.warn("Image generation failed:", e);
    }
  }

  revalidatePath("/topics");
  revalidatePath("/posts");
  redirect(`/posts/${inserted.id}`);
}
