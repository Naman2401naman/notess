import { Sparkles } from "lucide-react";
import Image from "next/image";
import { format } from "date-fns";
import { EmptyState } from "@/components/app/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPrisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/session";

export default async function RecapPage() {
  const user = await requireUser();
  const recaps = await getPrisma().dailySummary.findMany({
    where: { userId: user.id },
    orderBy: { summaryDate: "desc" },
    take: 14,
    include: {
      generatedImages: {
        select: { id: true, imageUrl: true, style: true },
        take: 1,
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Daily recap</h1>
        <p className="text-muted-foreground">
          Generated summaries and future day-story images.
        </p>
      </header>
      {recaps.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No recaps generated"
          description="The scheduled daily job creates recaps after you have entries to summarize."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {recaps.map((recap) => (
            <Card key={recap.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-4">
                  <CardTitle>{format(recap.summaryDate, "PPP")}</CardTitle>
                  <span className="font-mono text-xs text-muted-foreground">
                    {recap.sourceEntryCount} entries
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                {recap.generatedImages[0] ? (
                  <Image
                    src={recap.generatedImages[0].imageUrl}
                    alt={`Generated visual recap for ${format(recap.summaryDate, "PPP")}`}
                    width={1024}
                    height={1024}
                    unoptimized
                    className="mb-4 aspect-square w-full rounded-md border object-cover"
                  />
                ) : (
                  <div className="mb-4 flex aspect-square w-full items-center justify-center rounded-md border bg-muted/50 text-sm text-muted-foreground">
                    Image generation pending
                  </div>
                )}
                <h2 className="mb-2 font-medium">
                  {recap.generatedTitle ?? "Daily summary"}
                </h2>
                <p className="text-sm leading-6 text-muted-foreground">
                  {recap.summaryText ?? "Waiting for generation."}
                </p>
                {recap.generatedImages[0] ? (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Image style: {recap.generatedImages[0].style}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
