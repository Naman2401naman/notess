import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  Clock,
  Home,
  PenLine,
  Settings,
  Sparkles,
} from "lucide-react";
import { signOutAction } from "@/lib/actions/auth-actions";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const links = [
  { href: "/journal", label: "Journal", icon: BookOpen },
  { href: "/draw", label: "Draw", icon: PenLine },
  { href: "/timeline", label: "Timeline", icon: Clock },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/recap", label: "Recap", icon: Sparkles },
  { href: "/reminders", label: "Reminders", icon: Home },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppNav({ userName }: { userName?: string | null }) {
  return (
    <aside className="flex border-b bg-card/70 backdrop-blur md:min-h-screen md:w-64 md:flex-col md:border-b-0 md:border-r">
      <div className="flex w-full items-center justify-between gap-3 p-4 md:block">
        <Link href="/journal" className="font-semibold tracking-tight">
          Diary
        </Link>
        <p className="hidden text-sm text-muted-foreground md:mt-1 md:block">
          {userName ?? "Private space"}
        </p>
      </div>
      <Separator className="hidden md:block" />
      <nav className="flex gap-1 overflow-x-auto px-3 py-2 md:flex-col md:p-3">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <Button key={link.href} asChild variant="ghost" className="justify-start">
              <Link href={link.href}>
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            </Button>
          );
        })}
      </nav>
      <form action={signOutAction} className="mt-auto hidden p-3 md:block">
        <Button type="submit" variant="outline" className="w-full">
          Sign out
        </Button>
      </form>
    </aside>
  );
}
