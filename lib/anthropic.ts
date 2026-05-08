import Anthropic from "@anthropic-ai/sdk";
import type { Profile, GeneratedTopic, GeneratedPost } from "./types";
import { buildSystemPrompt } from "./prompts/system-profile";
import { buildTopicGenerationUser } from "./prompts/topic-generation";
import { buildPostGenerationUser } from "./prompts/post-generation";

const TEXT_MODEL = process.env.ANTHROPIC_MODEL_TEXT ?? "claude-sonnet-4-6";
const TOPICS_MODEL = process.env.ANTHROPIC_MODEL_TOPICS ?? "claude-haiku-4-5";

let _client: Anthropic | null = null;
function client() {
  if (!_client) {
    _client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });
  }
  return _client;
}

/** Strip a leading ```json ... ``` fence if present and parse. */
function parseJson<T>(text: string): T {
  const trimmed = text.trim();
  const stripped = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  // Some models wrap with extra prose — find the first { or [
  const firstBracket = stripped.search(/[\[{]/);
  const candidate = firstBracket >= 0 ? stripped.slice(firstBracket) : stripped;
  return JSON.parse(candidate) as T;
}

export async function generateTopics(
  profile: Profile,
  recentTopicTitles: string[],
  recentPostBodies: string[],
  count = 5,
): Promise<GeneratedTopic[]> {
  const system = buildSystemPrompt(profile);
  const user = buildTopicGenerationUser({
    recentTopicTitles,
    recentPostBodies,
    count,
  });

  const res = await client().messages.create({
    model: TOPICS_MODEL,
    max_tokens: 1500,
    system: [
      {
        type: "text",
        text: system,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [{ role: "user", content: user }],
  });

  const text = res.content
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("");

  const parsed = parseJson<{ topics: GeneratedTopic[] }>(text);
  if (!Array.isArray(parsed?.topics)) {
    throw new Error("Topic generator returned invalid JSON.");
  }
  return parsed.topics.slice(0, count);
}

export async function generatePost(
  profile: Profile,
  topic: { title: string; angle?: string | null; rationale?: string | null },
): Promise<GeneratedPost> {
  const system = buildSystemPrompt(profile);
  const user = buildPostGenerationUser(topic);

  const res = await client().messages.create({
    model: TEXT_MODEL,
    max_tokens: 2000,
    system: [
      {
        type: "text",
        text: system,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [{ role: "user", content: user }],
  });

  const text = res.content
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("");

  const parsed = parseJson<GeneratedPost>(text);
  if (!parsed?.body || !Array.isArray(parsed.hashtags)) {
    throw new Error("Post generator returned invalid JSON.");
  }
  return {
    body: parsed.body,
    hashtags: parsed.hashtags
      .map((h) => String(h).replace(/^#/, "").trim())
      .filter(Boolean),
    image_prompt: parsed.image_prompt ?? "",
  };
}

export const anthropicModels = { text: TEXT_MODEL, topics: TOPICS_MODEL };
