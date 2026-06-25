"use server";

import { revalidatePath } from "next/cache";
import { EntryMood } from "@prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/session";
import { generateEntrySummary } from "@/lib/services/ai";
import { sanitizeDiaryHtml, toPlainText } from "@/lib/services/security";
import {
  journalEntrySchema,
  reminderSettingsSchema,
} from "@/lib/validators/journal";
import { z } from "zod";

export type JournalActionState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

type DraftActionState = {
  ok: boolean;
  draftId?: string;
  savedAt?: string;
  error?: string;
};

export async function createEntryAction(
  _state: JournalActionState,
  formData: FormData,
): Promise<JournalActionState> {
  const user = await requireUser();
  const parsed = journalEntrySchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const content = sanitizeDiaryHtml(parsed.data.content);
  const plainTextContent = toPlainText(content);
  await generateEntrySummary(plainTextContent);
  const draftId = String(formData.get("draftId") ?? "");

  let publishedDraft = false;

  if (draftId) {
    const result = await getPrisma().diaryEntry.updateMany({
      where: { id: draftId, userId: user.id, isDraft: true },
      data: {
        title: parsed.data.title,
        content,
        plainTextContent,
        mood: parsed.data.mood,
        entryDate: parsed.data.entryDate,
        isDraft: false,
      },
    });

    if (result.count > 0) {
      publishedDraft = true;
      await getPrisma().entryTag.deleteMany({ where: { entryId: draftId } });
      if (parsed.data.tags.length > 0) {
        await getPrisma().entryTag.createMany({
          data: parsed.data.tags.map((name) => ({
            entryId: draftId,
            userId: user.id,
            name,
          })),
        });
      }
    }
  }

  if (!publishedDraft) {
    await getPrisma().diaryEntry.create({
      data: {
        userId: user.id,
        title: parsed.data.title,
        content,
        plainTextContent,
        mood: parsed.data.mood,
        tags: {
          create: parsed.data.tags.map((name) => ({
            userId: user.id,
            name,
          })),
        },
        entryDate: parsed.data.entryDate,
      },
    });
  }

  revalidatePath("/journal");
  revalidatePath("/timeline");
  revalidatePath("/calendar");
  revalidatePath("/recap");

  return { ok: true };
}

export async function saveDraftAction(
  formData: FormData,
): Promise<DraftActionState> {
  const user = await requireUser();
  const title = String(formData.get("title") ?? "").trim().slice(0, 120);
  const rawContent = String(formData.get("content") ?? "").slice(0, 20000);

  if (!title && !rawContent.trim()) {
    return { ok: false, error: "Nothing to save yet." };
  }

  const content = sanitizeDiaryHtml(rawContent || "<p></p>");
  const plainTextContent = toPlainText(content);
  const mood = z.nativeEnum(EntryMood).catch("CALM").parse(formData.get("mood"));
  const entryDate = z.coerce
    .date()
    .catch(new Date())
    .parse(formData.get("entryDate"));
  const draftId = String(formData.get("draftId") ?? "");

  const draft = draftId
    ? await getPrisma().diaryEntry.updateMany({
        where: { id: draftId, userId: user.id, isDraft: true },
        data: {
          title: title || "Untitled draft",
          content,
          plainTextContent,
          mood,
          entryDate,
        },
      })
    : null;

  if (draftId && draft?.count) {
    return {
      ok: true,
      draftId,
      savedAt: new Date().toISOString(),
    };
  }

  const created = await getPrisma().diaryEntry.create({
    data: {
      userId: user.id,
      title: title || "Untitled draft",
      content,
      plainTextContent,
      mood,
      entryDate,
      isDraft: true,
    },
    select: { id: true },
  });

  revalidatePath("/journal");

  return {
    ok: true,
    draftId: created.id,
    savedAt: new Date().toISOString(),
  };
}

export async function deleteEntryAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");

  await getPrisma().diaryEntry.deleteMany({
    where: { id, userId: user.id },
  });

  revalidatePath("/timeline");
  revalidatePath("/calendar");
}

export async function updateReminderSettingsAction(formData: FormData) {
  const user = await requireUser();
  const parsed = reminderSettingsSchema.safeParse({
    reminderEnabled: formData.get("reminderEnabled") === "on",
    reminderTime: formData.get("reminderTime"),
    summaryEnabled: formData.get("summaryEnabled") === "on",
    timezone: formData.get("timezone"),
  });

  if (!parsed.success) {
    return { ok: false, error: "Check your reminder settings." };
  }

  await getPrisma().reminderPreference.upsert({
    where: { userId: user.id },
    update: parsed.data,
    create: {
      userId: user.id,
      ...parsed.data,
    },
  });

  revalidatePath("/reminders");
  revalidatePath("/settings");

  return { ok: true };
}

const profileSchema = z.object({
  name: z.string().min(2).max(80).trim(),
  timezone: z.string().min(2).max(80),
});

export async function updateProfileAction(input: unknown) {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Check your profile details." };
  }

  await getPrisma().user.update({
    where: { id: user.id },
    data: {
      name: parsed.data.name,
      timezone: parsed.data.timezone,
      reminderPreference: {
        upsert: {
          update: { timezone: parsed.data.timezone },
          create: { timezone: parsed.data.timezone },
        },
      },
    },
  });

  revalidatePath("/settings");
  return { ok: true };
}
