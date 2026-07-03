import { Schema, model, Document, Types } from 'mongoose';

export type SlotStatus = 'available' | 'held' | 'booked' | 'cancelled';

export interface ISlot extends Document {
  _id: Types.ObjectId;
  doctorId: Types.ObjectId;
  startTime: Date;
  endTime: Date;
  status: SlotStatus;
  holdExpiresAt?: Date | null;
  patientId?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const slotSchema = new Schema<ISlot>(
  {
    doctorId: { type: Schema.Types.ObjectId, ref: 'DoctorProfile', required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    status: { type: String, enum: ['available', 'held', 'booked', 'cancelled'], default: 'available' },
    holdExpiresAt: { type: Date, default: null },
    patientId: { type: Schema.Types.ObjectId, ref: 'User', default: null }
  },
  { timestamps: true }
);

slotSchema.index({ doctorId: 1, startTime: 1 }, { unique: true });
slotSchema.index({ doctorId: 1, status: 1 });
slotSchema.index({ status: 1, holdExpiresAt: 1 });

export const Slot = model<ISlot>('Slot', slotSchema);
