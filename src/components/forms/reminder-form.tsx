"use client";

import { useState } from "react";
import { Bell, Loader2 } from "lucide-react";
import { updateReminderSettingsAction } from "@/lib/actions/journal-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

type ReminderFormProps = {
  defaults: {
    reminderEnabled: boolean;
    reminderTime: string;
    summaryEnabled: boolean;
    timezone: string;
  };
};

export function ReminderForm({ defaults }: ReminderFormProps) {
  const [pending, setPending] = useState(false);

  return (
    <form
      action={async (formData) => {
        setPending(true);
        await updateReminderSettingsAction(formData);
        setPending(false);
      }}
      className="space-y-5"
    >
      <ToggleRow
        name="reminderEnabled"
        label="Browser reminders"
        defaultChecked={defaults.reminderEnabled}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="reminderTime">Reminder time</Label>
          <Input
            id="reminderTime"
            name="reminderTime"
            type="time"
            defaultValue={defaults.reminderTime}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="timezone">Timezone</Label>
          <Input
            id="timezone"
            name="timezone"
            defaultValue={defaults.timezone}
          />
        </div>
      </div>
      <ToggleRow
        name="summaryEnabled"
        label="Daily recap generation"
        defaultChecked={defaults.summaryEnabled}
      />
      <Button type="submit" disabled={pending}>
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Bell className="h-4 w-4" />
        )}
        Save reminders
      </Button>
    </form>
  );
}

function ToggleRow({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-md border p-4">
      <Label htmlFor={name}>{label}</Label>
      <Switch id={name} name={name} defaultChecked={defaultChecked} />
    </div>
  );
}
