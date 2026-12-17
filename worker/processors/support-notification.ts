import type { Job } from "bullmq";
import type { SupportNotificationJobPayload } from "@/lib/services/support.service";

/**
 * Processes async support ticket notifications without failing ticket creation.
 */
export async function processSupportNotificationJob(
  job: Job<SupportNotificationJobPayload>
): Promise<{ delivered: boolean; ticketNumber: string }> {
  const { workspaceId, ticketNumber, subject, priority, source } = job.data;

  try {
    console.log(
      `[worker][support.notification] Notifying workspace=${workspaceId} ticket=${ticketNumber} priority=${priority} source=${source} subject="${subject}"`
    );
    return { delivered: true, ticketNumber };
  } catch (error) {
    console.error(
      `[worker][support.notification] Notification error for ${ticketNumber}:`,
      error instanceof Error ? error.message : String(error)
    );
    return { delivered: false, ticketNumber };
  }
}
