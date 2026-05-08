import { GoogleGenAI, PersonGeneration } from "@google/genai";
import { getSupabaseAdmin } from "./supabase/admin";

const MODEL = process.env.GEMINI_IMAGE_MODEL ?? "imagen-4.0-fast-generate-001";

let _client: GoogleGenAI | null = null;
function client() {
  if (!_client) {
    _client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  }
  return _client;
}

/**
 * Generates an image with Google Imagen, then uploads it to Supabase Storage
 * (we always rehost so the post has a stable public URL).
 */
export async function generateImage({
  prompt,
  userId,
  postId,
}: {
  prompt: string;
  userId: string;
  postId: string;
}): Promise<{ url: string; model: string }> {
  const response = await client().models.generateImages({
    model: MODEL,
    prompt,
    config: {
      numberOfImages: 1,
      aspectRatio: "1:1",
      outputMimeType: "image/jpeg",
      // Hard guard: never include people (faces are the #1 failure mode
      // for LinkedIn-style imagery — generated faces look uncanny).
      personGeneration: PersonGeneration.DONT_ALLOW,
    },
  });

  const generated = response.generatedImages?.[0];
  const b64 = generated?.image?.imageBytes;
  if (!b64) {
    throw new Error("Gemini returned no image bytes.");
  }

  const bytes = Uint8Array.from(Buffer.from(b64, "base64"));
  const path = `${userId}/${postId}-${Date.now()}.jpg`;

  const admin = getSupabaseAdmin();
  const { error } = await admin.storage
    .from("post-images")
    .upload(path, bytes, {
      contentType: "image/jpeg",
      upsert: true,
    });
  if (error) throw new Error(`Storage upload failed: ${error.message}`);

  const { data } = admin.storage.from("post-images").getPublicUrl(path);
  return { url: data.publicUrl, model: MODEL };
}
