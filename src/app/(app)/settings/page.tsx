import { ProfileForm } from "@/components/forms/profile-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPrisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/session";

export default async function SettingsPage() {
  const user = await requireUser();
  const profile = await getPrisma().user.findUniqueOrThrow({
    where: { id: user.id },
    select: { name: true, email: true, timezone: true },
  });

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Profile settings</CardTitle>
      </CardHeader>
      <CardContent>
        <ProfileForm
          defaultValues={{
            email: profile.email,
            name: profile.name ?? "",
            timezone: profile.timezone,
          }}
        />
      </CardContent>
    </Card>
  );
}
