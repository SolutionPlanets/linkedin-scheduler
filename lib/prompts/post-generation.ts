export function buildPostGenerationUser(topic: {
  title: string;
  angle?: string | null;
  rationale?: string | null;
}): string {
  return [
    "Write one full LinkedIn post for this topic.",
    "",
    `TOPIC: ${topic.title}`,
    topic.angle ? `ANGLE: ${topic.angle}` : "",
    topic.rationale ? `WHY IT FITS: ${topic.rationale}` : "",
    "",
    "Requirements:",
    "- Hook in the first line (no 'Excited to share', no 'Today I want to talk about').",
    "- 800–1500 characters total. Hard cap at 3000.",
    "- Short paragraphs (1–3 lines each), white space between them.",
    "- One concrete idea, developed. Specifics over generalities.",
    "- End with a real question or invitation — never just 'thoughts?'.",
    "- 3–5 specific hashtags (no #leadership, #innovation, #motivation unless they truly fit).",
    "- Match the client's voice & tone exactly. If sample_posts were provided, mirror their cadence.",
    "",
    "Also produce a detailed image prompt for an accompanying square image. The prompt is sent to Google Imagen 4. Imagen rewards specificity — use 3–5 sentences and include all of:",
    "",
    "  1. SUBJECT — a concrete, photographable thing that *metaphorically* relates to the post's idea. Not a literal illustration. Examples: an open notebook with handwritten margin notes, an empty conference chair angled toward a whiteboard, a single houseplant on a sunlit desk, overlapping sticky notes on glass, a half-drunk coffee next to a closed laptop, the side profile of a wooden bookshelf at golden hour.",
    "  2. SETTING — where it lives. e.g. 'on a light oak desk near a window', 'against a soft off-white wall', 'on a quiet morning kitchen counter'.",
    "  3. STYLE — pick one: 'editorial magazine photography', 'minimal still-life', 'documentary photography', 'soft cinematic'. Add lens/film cues if useful: 'shot on 35mm film', 'shallow depth of field', 'natural window light'.",
    "  4. PALETTE & MOOD — concrete colors and feeling. e.g. 'warm muted earth tones, calm and contemplative', 'cool neutrals with one pop of forest green, focused', 'bright airy whites with sun flare, optimistic'.",
    "  5. COMPOSITION — square framing, what's in focus, what's blurred. e.g. 'centered subject, soft bokeh background, slight overhead angle'.",
    "",
    "  HARD CONSTRAINTS (always include phrasing that excludes these):",
    "  - No human faces, no people, no hands.",
    "  - No text, no letters, no words, no logos, no brand names, no UI mockups, no signs.",
    "  - No stock-photo cliches: handshakes, ladders, chess pieces, lightbulb-ideas, target/dartboards, jigsaw puzzles, generic skyscrapers, racing-track-to-success.",
    "  - No infographic style, no flat illustration, no 3D render — keep it photographic.",
    "",
    "  Write as one continuous detailed prompt, not a bullet list. Aim for 60–100 words.",
    "",
    "Respond with strict JSON of this shape:",
    "```json",
    `{
  "body": "The full post text including paragraph breaks (\\n\\n).",
  "hashtags": ["specific", "tags", "without", "the", "#", "sign"],
  "image_prompt": "1–2 sentence image description"
}`,
    "```",
    "",
    "Return only the JSON. No preamble, no closing text.",
  ]
    .filter(Boolean)
    .join("\n");
}
