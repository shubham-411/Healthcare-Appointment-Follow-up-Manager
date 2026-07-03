import { Agenda, Job } from 'agenda';
import { startOfDay, endOfDay } from 'date-fns';
import { Appointment } from '../models/Appointment';
import { Slot } from '../models/Slot';
import { enqueueNotification } from '../services/notificationQueue';

export function registerHandleLeaveCancellation(agenda: Agenda) {
  agenda.define('handle-leave-cancellation', async (job: Job) => {
    const { doctorId, date } = job.attrs.data as { doctorId: string; date: string };
    const day = new Date(`${date}T00:00:00`);

    const affected = await Appointment.find({
      doctorId,
      status: 'active'
    }).populate('slotId');

    const inRange = affected.filter((appt: any) => {
      const start = new Date(appt.slotId.startTime);
      return start >= startOfDay(day) && start <= endOfDay(day);
    });

    for (const appt of inRange) {
      appt.status = 'cancelled';
      appt.cancelReason = 'Cancelled due to Leave';
      await appt.save();

      await Slot.findByIdAndUpdate(appt.slotId, { status: 'cancelled' });

      await enqueueNotification('email', {
        kind: 'appointment_cancelled_leave',
        appointmentId: appt._id.toString()
      });
    }

    console.log(`[jobs] handle-leave-cancellation: doctor=${doctorId} date=${date} cancelled=${inRange.length}`);
  });
}
