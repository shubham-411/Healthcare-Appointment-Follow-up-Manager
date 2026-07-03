import { Agenda, Job } from 'agenda';
import { NotificationQueue } from '../models/NotificationQueue';
import { Appointment } from '../models/Appointment';
import { DoctorProfile } from '../models/DoctorProfile';
import { sendEmail, emailTemplates } from '../utils/email';
import { createCalendarEvent } from '../utils/googleCalendar';

const BACKOFF_MINUTES = [1, 5, 15, 60, 240]; 

async function processJob(jobId: string) {
  const job = await NotificationQueue.findById(jobId);
  if (!job || job.status === 'completed') return;

  job.status = 'processing';
  await job.save();

  try {
    const payload = job.payload as any;

    if (job.type === 'email') await handleEmailJob(payload);
    else if (job.type === 'calendar') await handleCalendarJob(payload);
    else if (job.type === 'reminder') await handleReminderJob(payload);

    job.status = 'completed';
    await job.save();
  } catch (err: any) {

    const attempts = job.attempts + 1;
    const backoffMin = BACKOFF_MINUTES[Math.min(attempts - 1, BACKOFF_MINUTES.length - 1)];
    const failed = attempts >= job.maxAttempts;

    job.attempts = attempts;
    job.status = failed ? 'failed' : 'pending';
    job.lastError = String(err?.message || err);
    job.nextRetryAt = new Date(Date.now() + backoffMin * 60_000);
    await job.save();
  }
}

async function handleEmailJob(payload: any) {
  const appt = await Appointment.findById(payload.appointmentId)
    .populate('patientId')
    .populate({ path: 'doctorId', populate: { path: 'userId' } })
    .populate('slotId');
  if (!appt) return;

  const patient: any = appt.patientId;
  const doctor: any = appt.doctorId;
  const slot: any = appt.slotId;

  if (payload.kind === 'appointment_confirmed') {
    const tpl = emailTemplates.appointmentConfirmed(patient.name, doctor.userId.name, new Date(slot.startTime).toLocaleString());
    const result = await sendEmail({ to: patient.email, ...tpl });
    if (!result.ok) throw new Error(result.error);
  }

  if (payload.kind === 'appointment_cancelled_leave') {
    const tpl = emailTemplates.appointmentCancelledDueToLeave(patient.name, doctor.userId.name, new Date(slot.startTime).toLocaleString());
    const result = await sendEmail({ to: patient.email, ...tpl });
    if (!result.ok) throw new Error(result.error);
  }
}

async function handleCalendarJob(payload: any) {
  if (payload.kind !== 'create_event') return;

  const appt = await Appointment.findById(payload.appointmentId)
    .populate('patientId')
    .populate({ path: 'doctorId', populate: { path: 'userId' } })
    .populate('slotId');
  if (!appt) return;

  const patient: any = appt.patientId;
  const doctor: any = appt.doctorId;
  const slot: any = appt.slotId;
  const doctorUser = doctor.userId;

  if (!doctorUser.googleAccessToken) return;

  const result = await createCalendarEvent({
    accessToken: doctorUser.googleAccessToken,
    refreshToken: doctorUser.googleRefreshToken,
    summary: `Appointment with ${patient.name}`,
    description: `Symptoms: ${appt.symptoms}`,
    startISO: new Date(slot.startTime).toISOString(),
    endISO: new Date(slot.endTime).toISOString(),
    attendeeEmail: patient.email
  });

  if (!result.ok) throw new Error(result.error || 'Calendar event creation failed');

  appt.googleEventId = result.eventId || null;
  await appt.save();
}

async function handleReminderJob(payload: any) {
  const appt = await Appointment.findById(payload.appointmentId).populate('patientId');
  if (!appt || !appt.postVisitSummary) return;

  const patient: any = appt.patientId;
  const summary = appt.postVisitSummary as any;
  for (const med of summary.medicationSchedule || []) {
    const tpl = emailTemplates.medicationReminder(patient.name, med.medication, med.timing);
    const result = await sendEmail({ to: patient.email, ...tpl });
    if (!result.ok) throw new Error(result.error);
  }
}

export function registerProcessNotificationQueue(agenda: Agenda) {
  agenda.define('process-notification-job', async (job: Job) => {
    const { jobId } = job.attrs.data as { jobId: string };
    await processJob(jobId);
  });

  agenda.define('sweep-notification-queue', async () => {
    const due = await NotificationQueue.find({
      status: 'pending',
      nextRetryAt: { $lte: new Date() }
    })
      .limit(50)
      .select('_id');

    for (const job of due) {
      await processJob(job._id.toString());
    }

    console.log(`[jobs] sweep-notification-queue: processed=${due.length}`);
  });
}

export async function scheduleProcessNotificationQueue(agenda: Agenda) {
  await agenda.every('1 minute', 'sweep-notification-queue');
}
