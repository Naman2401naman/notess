import "server-only";

import webpush from "web-push";
import { getPrisma } from "@/lib/db/prisma";
import { logger } from "@/lib/logger";

function configureWebPush() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;

  if (!publicKey || !privateKey || !subject) return false;

  webpush.setVapidDetails(subject, publicKey, privateKey);
  return true;
}

export async function savePushSubscription(input: {
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}) {
  return getPrisma().pushSubscription.upsert({
    where: { endpoint: input.endpoint },
    update: { p256dh: input.p256dh, auth: input.auth, userId: input.userId },
    create: input,
  });
}

export async function sendReminder(userId: string, body: string) {
  if (!configureWebPush()) {
    logger.warn("Web Push is not configured");
    return { sent: 0 };
  }

  const subscriptions = await getPrisma().pushSubscription.findMany({
    where: { userId },
  });

  let sent = 0;
  for (const subscription of subscriptions) {
    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        },
        JSON.stringify({
          title: "Diary reminder",
          body,
          url: "/journal",
        }),
      );
      sent += 1;
    } catch (error) {
      logger.error("Push notification failed", {
        error,
        subscriptionId: subscription.id,
      });
    }
  }

  return { sent };
}
