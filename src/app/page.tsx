import Link from "next/link";
import { ArrowRight, Bell, CalendarDays, LockKeyhole, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { FadeIn } from "@/components/motion/fade-in";

const features = [
  { icon: LockKeyhole, label: "Private by default" },
  { icon: Sparkles, label: "Daily AI recaps" },
  { icon: Bell, label: "Browser reminders" },
  { icon: CalendarDays, label: "Timeline and calendar" },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto grid min-h-[86vh] max-w-6xl content-center gap-10 px-6 py-16 lg:grid-cols-[1fr_420px] lg:items-center">
        <FadeIn>
          <div className="space-y-7">
            <Badge variant="secondary">Vercel-ready private journal</Badge>
            <div className="space-y-4">
              <h1 className="max-w-3xl text-5xl font-semibold tracking-tight md:text-7xl">
                Diary
              </h1>
              <p className="max-w-2xl text-lg leading-8 text-muted-foreground">
                A secure place to write, revisit, and understand your days with
                AI summaries, story images, browser reminders, and a production
                architecture ready for real users.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/sign-up">
                  Start writing <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/sign-in">Sign in</Link>
              </Button>
            </div>
          </div>
        </FadeIn>
        <Card className="overflow-hidden">
          <CardContent className="space-y-5 p-6">
            <div className="rounded-md border bg-muted/30 p-5">
              <p className="text-sm text-muted-foreground">Today</p>
              <h2 className="mt-2 text-2xl font-semibold">A quiet good day</h2>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                Wrote a little, walked after dinner, noticed the work stress
                becoming more manageable after naming it clearly.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div key={feature.label} className="rounded-md border p-4">
                    <Icon className="h-5 w-5 text-muted-foreground" />
                    <p className="mt-3 text-sm font-medium">{feature.label}</p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
