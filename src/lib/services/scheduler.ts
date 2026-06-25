import "server-only";

import { startOfDay, subDays } from "date-fns";
import { getPrisma } from "@/lib/db/prisma";
import { logger } from "@/lib/logger";
import { generateDailyRecapSummary } from "@/lib/services/ai";
import { generateDayStoryImage } from "@/lib/services/images";
import { sendReminder } from "@/lib/services/notifications";

export async function runDailySummaryJob() {
  const targetDate = startOfDay(subDays(new Date(), 1));
  const preferences = await getPrisma().reminderPreference.findMany({
    where: { summaryEnabled: true },
    select: { userId: true },
  });

  let processed = 0;
  for (const preference of preferences) {
    const entries = await getPrisma().diaryEntry.findMany({
      where: {
        userId: preference.userId,
        entryDate: {
          gte: targetDate,
          lt: startOfDay(new Date()),
        },
        isDraft: false,
      },
      select: { plainTextContent: true, mood: true },
    });

    const summary = await generateDailyRecapSummary(
      entries.map((entry) => entry.plainTextContent),
    );
    const imageUrl = await generateDayStoryImage(summary);

    const dailySummary = await getPrisma().dailySummary.upsert({
      where: {
        userId_summaryDate: {
          userId: preference.userId,
          summaryDate: targetDate,
        },
      },
      update: {
        summaryText: summary,
        generatedTitle: "Daily recap",
        sourceEntryCount: entries.length,
        moodAnalysis: { moods: entries.map((entry) => entry.mood) },
      },
      create: {
        userId: preference.userId,
        summaryDate: targetDate,
        summaryText: summary,
        generatedTitle: "Daily recap",
        sourceEntryCount: entries.length,
        moodAnalysis: { moods: entries.map((entry) => entry.mood) },
      },
    });

    if (imageUrl) {
      await getPrisma().generatedImage.create({
        data: {
          userId: preference.userId,
          summaryId: dailySummary.id,
          imageDate: targetDate,
          imageUrl,
          promptUsed: summary,
          style: "editorial-notebook",
        },
      });
    }

    processed += 1;
  }

  logger.info("Daily summary job completed", { processed });
  return { processed };
}

export async function runReminderJob() {
  const preferences = await getPrisma().reminderPreference.findMany({
    where: { reminderEnabled: true },
    select: { userId: true, reminderTime: true },
  });

  let notified = 0;
  const currentMinute = new Date().toISOString().slice(11, 16);

  for (const preference of preferences) {
    if (preference.reminderTime !== currentMinute) continue;
    const result = await sendReminder(
      preference.userId,
      "Take a minute to capture what today felt like.",
    );
    notified += result.sent;
  }

  return { checked: preferences.length, notified };
}
