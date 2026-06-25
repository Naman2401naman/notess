import { ReminderForm } from "@/components/forms/reminder-form";
import { PushManager } from "@/components/forms/push-manager";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPrisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/session";

export default async function RemindersPage() {
  const user = await requireUser();
  const profile =
    (await getPrisma().reminderPreference.findUnique({
      where: { userId: user.id },
      select: {
        reminderEnabled: true,
        reminderTime: true,
        summaryEnabled: true,
        timezone: true,
      },
    })) ?? {
      reminderEnabled: false,
      reminderTime: "20:30",
      summaryEnabled: true,
      timezone: user.email ? "Asia/Calcutta" : "UTC",
    };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <Card>
        <CardHeader>
          <CardTitle>Reminder settings</CardTitle>
        </CardHeader>
        <CardContent>
          <ReminderForm defaults={profile} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Browser push</CardTitle>
        </CardHeader>
        <CardContent>
          <PushManager publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""} />
        </CardContent>
      </Card>
    </div>
  );
}
