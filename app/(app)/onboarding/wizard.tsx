"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { saveOnboarding } from "./actions";
import type { Frequency, KnowledgeBase } from "@/lib/types";

type Form = {
  display_name: string;
  industry: string;
  role: string;
  years_experience: string;
  expertise: string[];
  audience: string;
  voice_tone: string;
  goals: string[];
  topics_of_interest: string[];
  avoid: string[];
  sample_posts: string[];
  preferred_frequency: Frequency;
  preferred_post_days: number[];
  preferred_post_time: string;
  timezone: string;
};

const VOICE_TONES = [
  "Professional & polished",
  "Conversational & warm",
  "Bold & contrarian",
  "Educational & analytical",
  "Storytelling & personal",
  "Witty & playful",
];

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const detectTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
};

export function OnboardingWizard({ initialEmail }: { initialEmail: string }) {
  const [step, setStep] = useState(0);
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState<Form>({
    display_name: initialEmail.split("@")[0] ?? "",
    industry: "",
    role: "",
    years_experience: "",
    expertise: [],
    audience: "",
    voice_tone: VOICE_TONES[0],
    goals: [],
    topics_of_interest: [],
    avoid: [],
    sample_posts: [],
    preferred_frequency: "weekly",
    preferred_post_days: [2, 4],
    preferred_post_time: "09:00",
    timezone: detectTimezone(),
  });

  const update = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = () => {
    const kb: KnowledgeBase = {
      industry: form.industry,
      role: form.role,
      years_experience: form.years_experience
        ? Number(form.years_experience)
        : undefined,
      expertise: form.expertise,
      audience: form.audience,
      voice_tone: form.voice_tone,
      goals: form.goals,
      topics_of_interest: form.topics_of_interest,
      avoid: form.avoid,
      sample_posts: form.sample_posts,
    };

    startTransition(async () => {
      const result = await saveOnboarding({
        display_name: form.display_name,
        timezone: form.timezone,
        preferred_frequency: form.preferred_frequency,
        preferred_post_days: form.preferred_post_days,
        preferred_post_time: form.preferred_post_time,
        knowledge_base: kb,
      });
      if (result?.error) toast.error(result.error);
    });
  };

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <Progress step={step} total={4} />

      {step === 0 && <Step1 form={form} update={update} />}
      {step === 1 && <Step2 form={form} update={update} />}
      {step === 2 && <Step3 form={form} update={update} />}
      {step === 3 && <Step4 form={form} update={update} />}

      <div className="mt-8 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0 || pending}
          className="rounded-md px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-zinc-900"
        >
          Back
        </button>
        {step < 3 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            disabled={pending}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Next
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={pending}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {pending ? "Saving…" : "Finish & start"}
          </button>
        )}
      </div>
    </div>
  );
}

function Progress({ step, total }: { step: number; total: number }) {
  return (
    <div className="mb-6 flex gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`h-1 flex-1 rounded-full ${
            i <= step
              ? "bg-zinc-900 dark:bg-zinc-100"
              : "bg-zinc-200 dark:bg-zinc-800"
          }`}
        />
      ))}
    </div>
  );
}

type StepProps = {
  form: Form;
  update: <K extends keyof Form>(key: K, value: Form[K]) => void;
};

function Step1({ form, update }: StepProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium">About your work</h2>
      <Field label="Display name">
        <Input
          value={form.display_name}
          onChange={(v) => update("display_name", v)}
          placeholder="Jane Doe"
        />
      </Field>
      <Field label="Industry">
        <Input
          value={form.industry}
          onChange={(v) => update("industry", v)}
          placeholder="e.g. SaaS, healthcare, education"
        />
      </Field>
      <Field label="Role / title">
        <Input
          value={form.role}
          onChange={(v) => update("role", v)}
          placeholder="e.g. Product Manager"
        />
      </Field>
      <Field label="Years of experience">
        <Input
          type="number"
          value={form.years_experience}
          onChange={(v) => update("years_experience", v)}
          placeholder="e.g. 7"
        />
      </Field>
    </div>
  );
}

function Step2({ form, update }: StepProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium">Your expertise & voice</h2>
      <Field
        label="What are you known for? (3–6 areas)"
        hint="Press Enter after each."
      >
        <ChipInput
          values={form.expertise}
          onChange={(v) => update("expertise", v)}
          placeholder="e.g. B2B onboarding"
        />
      </Field>
      <Field label="Who do you write for?">
        <Input
          value={form.audience}
          onChange={(v) => update("audience", v)}
          placeholder="e.g. early-stage SaaS founders"
        />
      </Field>
      <Field label="Voice & tone">
        <select
          value={form.voice_tone}
          onChange={(e) => update("voice_tone", e.target.value)}
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        >
          {VOICE_TONES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
    </div>
  );
}

function Step3({ form, update }: StepProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium">Goals & guardrails</h2>
      <Field label="What do you want from posting?">
        <ChipInput
          values={form.goals}
          onChange={(v) => update("goals", v)}
          placeholder="e.g. build inbound, hire designers"
        />
      </Field>
      <Field label="Topics you want to talk about">
        <ChipInput
          values={form.topics_of_interest}
          onChange={(v) => update("topics_of_interest", v)}
          placeholder="e.g. activation metrics"
        />
      </Field>
      <Field label="Topics or words to avoid">
        <ChipInput
          values={form.avoid}
          onChange={(v) => update("avoid", v)}
          placeholder="e.g. politics, hot-takes about competitors"
        />
      </Field>
      <Field
        label="(Optional) Paste 1–3 of your own posts so we learn your voice"
        hint="One per chip — paste, then Enter."
      >
        <ChipInput
          values={form.sample_posts}
          onChange={(v) => update("sample_posts", v)}
          placeholder="Paste a recent post"
          multiline
        />
      </Field>
    </div>
  );
}

function Step4({ form, update }: StepProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium">Posting cadence</h2>
      <Field label="How often do you want to post?">
        <select
          value={form.preferred_frequency}
          onChange={(e) =>
            update("preferred_frequency", e.target.value as Frequency)
          }
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        >
          <option value="weekly">Once a week</option>
          <option value="3x_week">3 times a week</option>
          <option value="daily">Daily</option>
        </select>
      </Field>
      <Field label="Days you want reminders on">
        <div className="flex gap-2">
          {DAY_LABELS.map((d, i) => {
            const active = form.preferred_post_days.includes(i);
            return (
              <button
                type="button"
                key={d}
                onClick={() =>
                  update(
                    "preferred_post_days",
                    active
                      ? form.preferred_post_days.filter((x) => x !== i)
                      : [...form.preferred_post_days, i].sort(),
                  )
                }
                className={`h-9 w-12 rounded-md text-xs font-medium ${
                  active
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "border border-zinc-300 text-zinc-700 dark:border-zinc-700 dark:text-zinc-300"
                }`}
              >
                {d}
              </button>
            );
          })}
        </div>
      </Field>
      <Field label="Preferred time to post">
        <Input
          type="time"
          value={form.preferred_post_time}
          onChange={(v) => update("preferred_post_time", v)}
        />
      </Field>
      <Field label="Your timezone">
        <Input
          value={form.timezone}
          onChange={(v) => update("timezone", v)}
        />
      </Field>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint ? <span className="block text-xs text-zinc-500">{hint}</span> : null}
    </label>
  );
}

function Input({
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-100"
    />
  );
}

function ChipInput({
  values,
  onChange,
  placeholder,
  multiline,
}: {
  values: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  const [draft, setDraft] = useState("");
  const commit = () => {
    const v = draft.trim();
    if (!v) return;
    onChange([...values, v]);
    setDraft("");
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {values.map((v, i) => (
          <span
            key={`${v}-${i}`}
            className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-3 py-1 text-xs dark:bg-zinc-900"
          >
            <span className="max-w-[28ch] truncate" title={v}>
              {v}
            </span>
            <button
              type="button"
              onClick={() => onChange(values.filter((_, j) => j !== i))}
              className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              aria-label="Remove"
            >
              ×
            </button>
          </span>
        ))}
      </div>
      {multiline ? (
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              commit();
            }
          }}
          rows={3}
          placeholder={`${placeholder ?? ""} (Cmd/Ctrl+Enter to add)`}
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-100"
        />
      ) : (
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              commit();
            }
          }}
          placeholder={placeholder}
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-100"
        />
      )}
    </div>
  );
}
