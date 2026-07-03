import { Router } from 'express';
import { z } from 'zod';
import { attachUser, requireAuth, requireRole } from '../middleware/auth';
import { confirmBooking, SlotUnavailableError } from '../services/booking';
import { analyzeSymptoms, summarizePostVisit } from '../utils/gemini';
import { Appointment } from '../models/Appointment';
import { DoctorProfile } from '../models/DoctorProfile';
import { Slot } from '../models/Slot';
import { agenda } from '../config/agenda';
import { scheduleMedicationReminder } from '../jobs/medicationReminders';

const router = Router();

const bookSchema = z.object({ slotId: z.string(), symptoms: z.string().min(3) });

router.post('/', attachUser, requireAuth, requireRole('patient'), async (req, res) => {
  const parsed = bookSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'slotId and symptoms are required' });

  let appointment;
  try {
    appointment = await confirmBooking({
      slotId: parsed.data.slotId,
      patientId: req.user!.id,
      symptoms: parsed.data.symptoms
    });
  } catch (err) {
    if (err instanceof SlotUnavailableError) return res.status(409).json({ error: err.message });
    console.error('[appointments POST] booking failed:', err);
    return res.status(500).json({ error: 'Failed to confirm booking' });
  }

  const preVisitSummary = await analyzeSymptoms(parsed.data.symptoms);
  appointment!.preVisitSummary = preVisitSummary;
  await appointment!.save();

  res.status(201).json({ appointment });
});

router.get('/', attachUser, requireAuth, async (req, res) => {
  let filter: Record<string, any> = {};
  if (req.user!.role === 'patient') {
    filter = { patientId: req.user!.id };
  } else if (req.user!.role === 'doctor') {
    const doctorProfile = await DoctorProfile.findOne({ userId: req.user!.id });
    filter = { doctorId: doctorProfile?._id };
  }

  const appointments = await Appointment.find(filter)
    .populate('slotId')
    .populate('patientId', 'name email')
    .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' } })
    .sort({ createdAt: -1 });

  res.json({ appointments });
});

router.post('/:id/cancel', attachUser, requireAuth, requireRole('patient', 'doctor', 'admin'), async (req, res) => {
  const appt = await Appointment.findById(req.params.id).populate('doctorId');
  if (!appt) return res.status(404).json({ error: 'Appointment not found' });

  const doctor: any = appt.doctorId;
  const isOwner = req.user!.role === 'patient' && appt.patientId.toString() === req.user!.id;
  const isDoctor = req.user!.role === 'doctor' && doctor.userId.toString() === req.user!.id;
  if (!isOwner && !isDoctor && req.user!.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

  if (appt.status !== 'active') return res.status(409).json({ error: 'Appointment is not active' });

  appt.status = 'cancelled';
  appt.cancelReason = 'Cancelled by user';
  await appt.save();

  await Slot.findByIdAndUpdate(appt.slotId, { status: 'available', patientId: null, holdExpiresAt: null });

  res.json({ ok: true });
});

const summarySchema = z.object({ notes: z.string().min(3) });

router.post('/:id/summary', attachUser, requireAuth, requireRole('doctor'), async (req, res) => {
  const parsed = summarySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'notes are required' });

  const appt = await Appointment.findById(req.params.id).populate('doctorId');
  if (!appt) return res.status(404).json({ error: 'Appointment not found' });

  const doctor: any = appt.doctorId;
  if (doctor.userId.toString() !== req.user!.id) return res.status(403).json({ error: 'Forbidden' });

  appt.postVisitNotes = parsed.data.notes;
  appt.status = 'completed';
  await appt.save();
  const summary = await summarizePostVisit(parsed.data.notes);
  appt.postVisitSummary = summary;
  await appt.save();

  if (!summary.unavailable) {
    try {
      await scheduleMedicationReminder(agenda, appt._id.toString());
    } catch (err) {
      console.error('[summary] failed to schedule medication reminder:', err);
    }
  }

  res.json({ appointment: appt });
});

export default router;
