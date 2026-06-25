import { runReminderJob } from "@/lib/services/scheduler";
import { verifyCronRequest } from "@/lib/services/security";
import { apiError, apiOk } from "@/lib/types/api";

export async function GET(request: Request) {
  if (!verifyCronRequest(request)) {
    return Response.json(apiError("UNAUTHORIZED", "Invalid cron secret."), {
      status: 401,
    });
  }

  const result = await runReminderJob();
  return Response.json(apiOk(result));
}
