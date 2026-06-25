"use client";

import { useState, useTransition } from "react";
import { BellRing, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PushManager({ publicKey }: { publicKey: string }) {
  const [message, setMessage] = useState("Enable browser permission on this device.");
  const [pending, startTransition] = useTransition();

  function subscribe() {
    startTransition(async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        setMessage("This browser does not support Web Push.");
        return;
      }

      if (!publicKey) {
        setMessage("VAPID public key is not configured.");
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription),
      });

      setMessage(response.ok ? "Push reminders enabled." : "Could not save subscription.");
    });
  }

  return (
    <div className="space-y-4">
      <p className="text-sm leading-6 text-muted-foreground">{message}</p>
      <Button onClick={subscribe} disabled={pending || !publicKey}>
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <BellRing className="h-4 w-4" />
        )}
        Enable push
      </Button>
    </div>
  );
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}
