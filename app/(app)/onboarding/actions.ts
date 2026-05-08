"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getSupabaseServer } from "@/lib/supabase/server";

const kbSchema = z
  .object({
    industry: z.string().optional(),
    role: z.string().optional(),
    years_experience: z.number().optional(),
    expertise: z.array(z.string()).default([]),
    audience: z.string().optional(),
    voice_tone: z.string().optional(),
    goals: z.array(z.string()).default([]),
    topics_of_interest: z.array(z.string()).default([]),
    avoid: z.array(z.string()).default([]),
    sample_posts: z.array(z.string()).default([]),
  })
  .strict();

const schema = z
  .object({
    display_name: z.string().min(1).max(120),
    timezone: z.string().min(1).max(64),
    preferred_frequency: z.enum(["daily", "3x_week", "weekly"]),
    preferred_post_days: z.array(z.number().int().min(0).max(6)),
    preferred_post_time: z.string().regex(/^\d{2}:\d{2}$/),
    knowledge_base: kbSchema,
  })
  .strict();

export async function saveOnboarding(
  input: z.input<typeof schema>,
): Promise<{ error?: string }> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "Invalid input." };

  const supabase = await getSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in." };

  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: parsed.data.display_name,
      timezone: parsed.data.timezone,
      preferred_frequency: parsed.data.preferred_frequency,
      preferred_post_days: parsed.data.preferred_post_days,
      preferred_post_time: parsed.data.preferred_post_time,
      knowledge_base: parsed.data.knowledge_base,
      onboarded_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) return { error: error.message };

  redirect("/dashboard");
}
