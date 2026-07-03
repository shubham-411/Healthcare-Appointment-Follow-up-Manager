import { Router } from 'express';
import { z } from 'zod';
import { addMinutes, startOfDay, endOfDay, isBefore, format } from 'date-fns';
import { DoctorProfile } from '../models/DoctorProfile';
import { Slot } from '../models/Slot';
import { attachUser, requireAuth, requireRole } from '../middleware/auth';
import { agenda } from '../config/agenda';

const router = Router();

router.get('/', attachUser, requireAuth, async (_req, res) => {
  const doctors = await DoctorProfile.find().populate('userId', 'name email').sort({ specialisation: 1 });
  res.json({ doctors });
});

router.get('/:id/slots', attachUser, requireAuth, async (req, res) => {
  const dateParam = req.query.date as string;
  if (!dateParam) return res.status(400).json({ error: 'date query param (YYYY-MM-DD) is required' });

  const doctor = await DoctorProfile.findById(req.params.id);
  if (!doctor) return res.status(404).json({ error: 'Doctor not found' });

  const targetDate = new Date(`${dateParam}T00:00:00`);
  const isOnLeave = doctor.leaveDays.some((d) => format(new Date(d), 'yyyy-MM-dd') === dateParam);
  if (isOnLeave) return res.json({ slots: [], onLeave: true });

  const dayStart = startOfDay(targetDate);
  const dayEnd = endOfDay(targetDate);

  const [startH, startM] = doctor.workingHoursStart.split(':').map(Number);
  const [endH, endM] = doctor.workingHoursEnd.split(':').map(Number);
  const workStart = new Date(targetDate);
  workStart.setHours(startH, startM, 0, 0);
  const workEnd = new Date(targetDate);
  workEnd.setHours(endH, endM, 0, 0);

  let cursor = workStart;
  const desiredSlots: { start: Date; end: Date }[] = [];
  while (isBefore(addMinutes(cursor, doctor.slotDurationMin), addMinutes(workEnd, 1))) {
    const end = addMinutes(cursor, doctor.slotDurationMin);
    desiredSlots.push({ start: cursor, end });
    cursor = end;
  }

  for (const s of desiredSlots) {
    try {
      await Slot.create({ doctorId: doctor._id, startTime: s.start, endTime: s.end, status: 'available' });
    } catch (err: any) {
      if (err?.code !== 11000) console.error('[slots] unexpected error creating slot:', err); // 11000 = duplicate key, safe to ignore
    }
  }

  const slots = await Slot.find({
    doctorId: doctor._id,
    startTime: { $gte: dayStart, $lte: dayEnd },
    status: { $ne: 'cancelled' }
  }).sort({ startTime: 1 });

  res.json({ slots, onLeave: false });
});

const leaveSchema = z.object({ date: z.string() });

router.post('/:id/leave', attachUser, requireAuth, requireRole('admin', 'doctor'), async (req, res) => {
  const parsed = leaveSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid date' });

  const doctor = await DoctorProfile.findById(req.params.id);
  if (!doctor) return res.status(404).json({ error: 'Doctor not found' });

  if (req.user!.role === 'doctor' && doctor.userId.toString() !== req.user!.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const dateStr = parsed.data.date;
  const alreadyOnLeave = doctor.leaveDays.some((d) => format(new Date(d), 'yyyy-MM-dd') === dateStr);
  if (!alreadyOnLeave) {
    doctor.leaveDays.push(new Date(`${dateStr}T00:00:00`));
    await doctor.save();
  }

  try {
    await agenda.now('handle-leave-cancellation', { doctorId: doctor._id.toString(), date: dateStr });
  } catch (err) {
    // Leave day is already persisted even if job scheduling fails; an
    // admin retry can re-trigger cancellation cleanup.
    console.error('[leave] failed to schedule cancellation job:', err);
  }

  res.json({ ok: true, doctorId: doctor._id, date: dateStr });
});

export default router;
