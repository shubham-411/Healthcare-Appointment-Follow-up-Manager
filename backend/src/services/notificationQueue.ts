import { NotificationQueue, NotificationType } from '../models/NotificationQueue';
import { agenda } from '../config/agenda';

export async function enqueueNotification(type: NotificationType, payload: Record<string, any>) {
  const job = await NotificationQueue.create({ type, payload, status: 'pending' });

  try {
    await agenda.now('process-notification-job', { jobId: job._id.toString() });
  } catch (err) {
    console.error('[notificationQueue] failed to schedule immediate run, relying on sweep:', err);
  }

  return job;
}
