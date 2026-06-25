import "server-only";

import OpenAI from "openai";
import { logger } from "@/lib/logger";

let client: OpenAI | null = null;

function getOpenAIClient() {
  if (!client) {
    client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || "missing-key",
      baseURL: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
    });
  }

  return client;
}

export async function generateEntrySummary(contentText: string) {
  if (!process.env.OPENAI_API_KEY) {
    return "Summary generation is not configured yet.";
  }

  try {
    const response = await getOpenAIClient().chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      messages: [
        {
          role: "system",
          content:
            "Summarize private diary entries with warmth, brevity, and no judgement. Do not reveal private data outside this response.",
        },
        {
          role: "user",
          content: contentText.slice(0, 8000),
        },
      ],
      temperature: 0.4,
      max_tokens: 180,
    });

    return (
      response.choices[0]?.message?.content?.trim() ||
      "No summary was generated."
    );
  } catch (error) {
    logger.error("AI summary failed", { error });
    return "Summary generation failed. Try again later.";
  }
}

export async function generateDailyRecapSummary(entries: string[]) {
  if (entries.length === 0) return "No entries were written for this day.";

  return generateEntrySummary(
    `Create a daily recap from these diary notes:\n\n${entries.join("\n\n")}`,
  );
}
