export type Frequency = "daily" | "3x_week" | "weekly";

export interface KnowledgeBase {
  industry?: string;
  role?: string;
  years_experience?: number;
  expertise?: string[];
  audience?: string;
  voice_tone?: string;
  goals?: string[];
  topics_of_interest?: string[];
  avoid?: string[];
  sample_posts?: string[];
}

export interface Profile {
  id: string;
  email: string;
  display_name: string | null;
  timezone: string;
  preferred_frequency: Frequency;
  preferred_post_days: number[];
  preferred_post_time: string;
  knowledge_base: KnowledgeBase;
  onboarded_at: string | null;
  created_at: string;
  updated_at: string;
}

export type TopicStatus = "suggested" | "used" | "dismissed";

export interface Topic {
  id: string;
  user_id: string;
  title: string;
  angle: string | null;
  rationale: string | null;
  status: TopicStatus;
  created_at: string;
}

export type PostStatus = "draft" | "published";

export interface Post {
  id: string;
  user_id: string;
  topic_id: string | null;
  body: string;
  hashtags: string[];
  image_url: string | null;
  image_prompt: string | null;
  model_text: string | null;
  model_image: string | null;
  status: PostStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface GeneratedTopic {
  title: string;
  angle: string;
  rationale: string;
}

export interface GeneratedPost {
  body: string;
  hashtags: string[];
  image_prompt: string;
}
