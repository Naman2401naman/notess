import { BookOpen } from "lucide-react";
import { JournalEditor } from "@/components/forms/journal-editor";
import { EmptyState } from "@/components/app/empty-state";
import { EntryCard } from "@/components/app/entry-card";
import { getPrisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/session";

export default async function JournalPage() {
  const user = await requireUser();
  const entries = await getPrisma().diaryEntry.findMany({
    where: { userId: user.id, isDraft: false },
    orderBy: { entryDate: "desc" },
    take: 3,
    include: {
      tags: {
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      },
    },
  });

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
      <section aria-labelledby="editor-heading" className="space-y-4">
        <div>
          <p className="text-sm text-muted-foreground">Today&apos;s page</p>
          <h1 id="editor-heading" className="text-2xl font-semibold tracking-tight">
            New journal entry
          </h1>
        </div>
        <JournalEditor />
      </section>
      <section className="space-y-4">
        <div>
          <h1 className="text-2xl font-semibold">Recent entries</h1>
          <p className="text-sm text-muted-foreground">
            Your latest private notes and generated summaries.
          </p>
        </div>
        {entries.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No entries yet"
            description="Write your first note and Diary will build your timeline from there."
          />
        ) : (
          entries.map((entry) => <EntryCard key={entry.id} entry={entry} />)
        )}
      </section>
    </div>
  );
}
