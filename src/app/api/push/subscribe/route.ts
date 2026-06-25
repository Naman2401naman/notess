import { auth } from "@/auth";
import { savePushSubscription } from "@/lib/services/notifications";
import { pushSubscriptionSchema } from "@/lib/validators/journal";
import { apiError, apiOk } from "@/lib/types/api";
import { rateLimitPlaceholder } from "@/lib/services/security";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json(apiError("UNAUTHORIZED", "Sign in required."), {
      status: 401,
    });
  }

  const limit = rateLimitPlaceholder(session.user.id);
  if (!limit.allowed) {
    return Response.json(apiError("RATE_LIMITED", "Too many requests."), {
      status: 429,
    });
  }

  const body = await request.json();
  const parsed = pushSubscriptionSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(apiError("BAD_REQUEST", "Invalid push subscription."), {
      status: 400,
    });
  }

  await savePushSubscription({
    userId: session.user.id,
    endpoint: parsed.data.endpoint,
    p256dh: parsed.data.keys.p256dh,
    auth: parsed.data.keys.auth,
  });

  return Response.json(apiOk({ saved: true }));
}
