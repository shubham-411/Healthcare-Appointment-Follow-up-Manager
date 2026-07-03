import mongoose from 'mongoose';
import { Slot } from '../models/Slot';
import { Appointment } from '../models/Appointment';
import { enqueueNotification } from './notificationQueue';

export const HOLD_DURATION_MS = 5 * 60 * 1000; // 5 minutes

export class SlotUnavailableError extends Error {
  constructor(msg = 'This slot is no longer available.') {
    super(msg);
    this.name = 'SlotUnavailableError';
  }
}

export async function holdSlot(slotId: string, patientId: string) {
  const now = new Date();

  const slot = await Slot.findOneAndUpdate(
    {
      _id: slotId,
      $or: [{ status: 'available' }, { status: 'held', holdExpiresAt: { $lt: now } }]
    },
    {
      $set: {
        status: 'held',
        holdExpiresAt: new Date(Date.now() + HOLD_DURATION_MS),
        patientId
      }
    },
    { new: true }
  );

  if (!slot) throw new SlotUnavailableError();
  return slot;
}

export async function confirmBooking(params: { slotId: string; patientId: string; symptoms: string }) {
  const { slotId, patientId, symptoms } = params;
  const session = await mongoose.startSession();

  let appointmentId: string | undefined;

  try {
    await session.withTransaction(async () => {
      const slot = await Slot.findOneAndUpdate(
        { _id: slotId, status: 'held', patientId },
        { $set: { status: 'booked', holdExpiresAt: null } },
        { new: true, session }
      );

      if (!slot) {
        throw new SlotUnavailableError('Your hold on this slot has expired or is invalid.');
      }

      const created = await Appointment.create(
        [{ slotId: slot._id, patientId, doctorId: slot.doctorId, symptoms, status: 'active' }],
        { session }
      );

      appointmentId = created[0]._id.toString();
    });
  } finally {
    await session.endSession();
  }

  if (!appointmentId) {
    throw new SlotUnavailableError('Booking transaction did not complete.');
  }

  const appointment = await Appointment.findById(appointmentId);

  await enqueueNotification('email', { kind: 'appointment_confirmed', appointmentId });
  await enqueueNotification('calendar', { kind: 'create_event', appointmentId });

  return appointment;
}

export async function releaseHoldIfExpired(slotId: string) {
  return Slot.findOneAndUpdate(
    { _id: slotId, status: 'held', holdExpiresAt: { $lt: new Date() } },
    { $set: { status: 'available', holdExpiresAt: null, patientId: null } },
    { new: true }
  );
}
