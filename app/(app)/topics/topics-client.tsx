"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  dismissTopic,
  generateMoreTopics,
  startPostFromTopic,
} from "./actions";
import type { Topic } from "@/lib/types";

export function TopicsClient({ initialTopics }: { initialTopics: Topic[] }) {
  const [topics, setTopics] = useState(initialTopics);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [generating, startGenerate] = useTransition();

  const handleGenerate = () => {
    startGenerate(async () => {
      const res = await generateMoreTopics();
      if (res?.error) toast.error(res.error);
      else toast.success("New topics generated.");
      // Topic page will revalidate and show fresh data on next nav;
      // for instant feedback, also do an in-memory hint:
      window.location.reload();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleGenerate}
          disabled={generating}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {generating ? "Generating…" : topics.length === 0 ? "Suggest topics" : "Generate more"}
        </button>
      </div>

      {topics.length === 0 && !generating ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-zinc-700 dark:bg-zinc-950">
          <p className="text-sm text-zinc-500">
            No topics yet. Click &ldquo;Suggest topics&rdquo; to get 5 ideas
            tailored to your profile.
          </p>
        </div>
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2">
        {topics.map((topic) => (
          <li
            key={topic.id}
            className="flex flex-col rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
          >
            <h3 className="mb-2 font-medium leading-snug">{topic.title}</h3>
            {topic.angle ? (
              <p className="mb-2 text-sm text-zinc-700 dark:text-zinc-300">
                {topic.angle}
              </p>
            ) : null}
            {topic.rationale ? (
              <p className="mb-4 text-xs italic text-zinc-500">
                {topic.rationale}
              </p>
            ) : null}
            <div className="mt-auto flex gap-2 pt-2">
              <button
                type="button"
                disabled={pendingId === topic.id}
                onClick={() => {
                  setPendingId(topic.id);
                  startPostFromTopic({ topicId: topic.id }).then((res) => {
                    if (res?.error) {
                      toast.error(res.error);
                      setPendingId(null);
                    }
                    // On success the action redirects, so no cleanup needed.
                  });
                }}
                className="flex-1 rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                {pendingId === topic.id ? "Drafting…" : "Generate post"}
              </button>
              <button
                type="button"
                disabled={pendingId === topic.id}
                onClick={() => {
                  setTopics((curr) => curr.filter((t) => t.id !== topic.id));
                  dismissTopic({ topicId: topic.id }).then((res) => {
                    if (res?.error) toast.error(res.error);
                  });
                }}
                className="rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
              >
                Dismiss
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
