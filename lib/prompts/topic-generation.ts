export function buildTopicGenerationUser({
  recentTopicTitles,
  recentPostBodies,
  count,
}: {
  recentTopicTitles: string[];
  recentPostBodies: string[];
  count: number;
}): string {
  const recentTitles = recentTopicTitles.length
    ? `Recently suggested or used topics (do NOT repeat or paraphrase these):\n- ${recentTopicTitles.join("\n- ")}`
    : "No prior topics yet.";

  const recentPosts = recentPostBodies.length
    ? `Recent posts the client published (so you don't repeat angles):\n${recentPostBodies
        .map((p, i) => `[${i + 1}] ${p.slice(0, 400)}`)
        .join("\n\n")}`
    : "";

  return [
    `Generate ${count} fresh LinkedIn post topic ideas for this client. Each topic should:`,
    "- Be specific enough that the client could write it from real experience.",
    "- Pull from their stated expertise, audience, and topics_of_interest.",
    "- Avoid anything in their `avoid` list.",
    "- Vary in format: some how-tos, some opinions, some short stories, some observations.",
    "",
    recentTitles,
    "",
    recentPosts,
    "",
    "Respond with strict JSON of this shape:",
    "```json",
    `{
  "topics": [
    {
      "title": "Short, scroll-stopping working title (max 80 chars)",
      "angle": "1–2 sentences on the specific take or framing this post would use",
      "rationale": "1 sentence on why this fits the client's expertise & audience"
    }
  ]
}`,
    "```",
    "",
    "Return only the JSON. No preamble.",
  ].join("\n");
}
