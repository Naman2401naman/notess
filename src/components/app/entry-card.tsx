import { format } from "date-fns";
import { Trash2 } from "lucide-react";
import type { DiaryEntry } from "@prisma/client";
import { deleteEntryAction } from "@/lib/actions/journal-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type EntryCardProps = {
  entry: Pick<
    DiaryEntry,
    "id" | "title" | "plainTextContent" | "mood" | "entryDate"
  > & {
    tags: { id: string; name: string }[];
  };
};

export function EntryCard({ entry }: EntryCardProps) {
  return (
    <Card className="border-[oklch(0.82_0.018_82)] bg-[oklch(0.992_0.008_88)] shadow-sm">
      <CardHeader className="flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="text-lg">{entry.title}</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            {format(entry.entryDate, "PPP")}
          </p>
        </div>
        <form action={deleteEntryAction}>
          <input type="hidden" name="id" value={entry.id} />
          <Button size="icon" variant="ghost" aria-label="Delete entry">
            <Trash2 className="h-4 w-4" />
          </Button>
        </form>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">
          {entry.plainTextContent}
        </p>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{entry.mood.toLowerCase()}</Badge>
          {entry.tags.map((tag) => (
            <Badge key={tag.id} variant="outline">
              {tag.name}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
