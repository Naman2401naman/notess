import { Clock } from "lucide-react";
import { EntryCard } from "@/components/app/entry-card";
import { EmptyState } from "@/components/app/empty-state";
import { getPrisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/session";

export default async function TimelinePage() {
  const user = await requireUser();
  const entries = await getPrisma().diaryEntry.findMany({
    where: { userId: user.id, isDraft: false },
    orderBy: { entryDate: "desc" },
    take: 50,
    include: {
      tags: {
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      },
    },
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Timeline</h1>
        <p className="text-muted-foreground">
          A reverse-chronological view of your writing.
        </p>
      </header>
      {entries.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="Your timeline is empty"
          description="Entries appear here after you save them from the journal editor."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {entries.map((entry) => (
            <EntryCard key={entry.id} entry={entry} />
          ))}
        </div>
      )}
    </div>
  );
}
