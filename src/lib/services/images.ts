import "server-only";

import { logger } from "@/lib/logger";

export async function generateDayStoryImage(prompt: string) {
  if (!process.env.IMAGE_API_KEY || !process.env.IMAGE_BASE_URL) {
    logger.info("Image generation skipped: IMAGE_API_KEY or IMAGE_BASE_URL is missing");
    return null;
  }

  try {
    const response = await fetch(`${process.env.IMAGE_BASE_URL}/images/generations`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.IMAGE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.IMAGE_MODEL || "gpt-image-1",
        prompt: [
          "Create a refined editorial day-story image for a private diary recap.",
          "Avoid text, childish illustrations, neon gradients, and gimmicks.",
          prompt.slice(0, 1200),
        ].join("\n"),
        size: "1024x1024",
      }),
    });

    if (!response.ok) {
      logger.warn("Image generation provider returned an error", {
        status: response.status,
      });
      return null;
    }

    const payload = (await response.json()) as {
      data?: { url?: string; b64_json?: string }[];
    };
    const image = payload.data?.[0];

    if (image?.url) return image.url;
    if (image?.b64_json) return `data:image/png;base64,${image.b64_json}`;

    return null;
  } catch (error) {
    logger.error("Image generation failed", { error });
    return null;
  }
}
