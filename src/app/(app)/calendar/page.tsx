import { CalendarDays } from "lucide-react";
import { format, startOfMonth, eachDayOfInterval, endOfMonth } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/app/empty-state";
import { getPrisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/session";

export default async function CalendarPage() {
  const user = await requireUser();
  const now = new Date();
  const monthStart = startOfMonth(now);
  const days = eachDayOfInterval({ start: monthStart, end: endOfMonth(now) });
  const entries = await getPrisma().diaryEntry.findMany({
    where: {
      userId: user.id,
      isDraft: false,
      entryDate: { gte: monthStart, lte: endOfMonth(now) },
    },
    select: { id: true, title: true, mood: true, entryDate: true },
  });
  const byDate = new Map<string, typeof entries>();
  for (const entry of entries) {
    const key = format(entry.entryDate, "yyyy-MM-dd");
    byDate.set(key, [...(byDate.get(key) ?? []), entry]);
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Calendar</h1>
        <p className="text-muted-foreground">{format(now, "MMMM yyyy")}</p>
      </header>
      {entries.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No calendar activity"
          description="This month will fill in as you add entries."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {days.map((day) => {
            const key = format(day, "yyyy-MM-dd");
            const dayEntries = byDate.get(key) ?? [];
            return (
              <Card key={key}>
                <CardContent className="min-h-36 p-4">
                  <p className="font-mono text-sm text-muted-foreground">
                    {format(day, "d")}
                  </p>
                  <div className="mt-3 space-y-2">
                    {dayEntries.map((entry) => (
                      <div key={entry.id} className="space-y-1">
                        <p className="line-clamp-1 text-sm font-medium">
                          {entry.title}
                        </p>
                        <Badge variant="secondary">
                          {entry.mood.toLowerCase()}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
