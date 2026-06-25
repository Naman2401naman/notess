import { EntryMood } from "@prisma/client";
import { z } from "zod";

export const journalEntrySchema = z.object({
  title: z.string().min(2).max(120).trim(),
  content: z.string().min(10).max(20000),
  mood: z.nativeEnum(EntryMood),
  tags: z
    .string()
    .max(200)
    .optional()
    .transform((value) =>
      Array.from(
        new Set(
          (value ?? "")
            .split(",")
            .map((tag) => tag.trim().toLowerCase())
            .filter(Boolean),
        ),
      ).slice(0, 8),
    ),
  entryDate: z.coerce.date(),
});

export const reminderSettingsSchema = z.object({
  reminderEnabled: z.coerce.boolean().default(false),
  reminderTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  summaryEnabled: z.coerce.boolean().default(false),
  timezone: z.string().min(2).max(80),
});

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(10),
    auth: z.string().min(10),
  }),
});
