import { Agenda, Job } from 'agenda';
import { enqueueNotification } from '../services/notificationQueue';


export function registerMedicationReminders(agenda: Agenda) {
  agenda.define('medication-reminder', async (job: Job) => {
    const { appointmentId } = job.attrs.data as { appointmentId: string };
    await enqueueNotification('reminder', { appointmentId });
  });
}

export async function scheduleMedicationReminder(agenda: Agenda, appointmentId: string) {
  await agenda.schedule('1 day from now', 'medication-reminder', { appointmentId });
}
