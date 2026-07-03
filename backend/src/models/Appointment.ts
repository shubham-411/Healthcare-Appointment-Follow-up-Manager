import { Schema, model, Document, Types } from 'mongoose';

export type AppointmentStatus = 'active' | 'cancelled' | 'completed';

export interface IAppointment extends Document {
  _id: Types.ObjectId;
  slotId: Types.ObjectId;
  patientId: Types.ObjectId;
  doctorId: Types.ObjectId;
  symptoms: string;
  preVisitSummary?: Record<string, any> | null;
  postVisitNotes?: string | null;
  postVisitSummary?: Record<string, any> | null;
  status: AppointmentStatus;
  googleEventId?: string | null;
  cancelReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const appointmentSchema = new Schema<IAppointment>(
  {
    slotId: { type: Schema.Types.ObjectId, ref: 'Slot', required: true, unique: true },
    patientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    doctorId: { type: Schema.Types.ObjectId, ref: 'DoctorProfile', required: true },
    symptoms: { type: String, required: true },
    preVisitSummary: { type: Schema.Types.Mixed, default: null },
    postVisitNotes: { type: String, default: null },
    postVisitSummary: { type: Schema.Types.Mixed, default: null },
    status: { type: String, enum: ['active', 'cancelled', 'completed'], default: 'active' },
    googleEventId: { type: String, default: null },
    cancelReason: { type: String, default: null }
  },
  { timestamps: true }
);

appointmentSchema.index({ doctorId: 1, status: 1 });
appointmentSchema.index({ patientId: 1, status: 1 });

export const Appointment = model<IAppointment>('Appointment', appointmentSchema);
