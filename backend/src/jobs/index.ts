import { agenda } from '../config/agenda';
import { registerReleaseExpiredHolds, scheduleReleaseExpiredHolds } from './releaseExpiredHolds';
import { registerProcessNotificationQueue, scheduleProcessNotificationQueue } from './processNotificationQueue';
import { registerHandleLeaveCancellation } from './handleLeaveCancellation';
import { registerMedicationReminders } from './medicationReminders';

export async function initJobs() {
  registerReleaseExpiredHolds(agenda);
  registerProcessNotificationQueue(agenda);
  registerHandleLeaveCancellation(agenda);
  registerMedicationReminders(agenda);

  await agenda.start();

  await scheduleReleaseExpiredHolds(agenda);
  await scheduleProcessNotificationQueue(agenda);

  console.log('[jobs] Agenda started, recurring jobs scheduled');
}
