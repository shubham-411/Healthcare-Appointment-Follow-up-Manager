import { Schema, model, Document, Types } from 'mongoose';

export interface IDoctorProfile extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  specialisation: string;
  slotDurationMin: number;
  workingHoursStart: string; 
  workingHoursEnd: string; 
  leaveDays: Date[];
  createdAt: Date;
}

const doctorProfileSchema = new Schema<IDoctorProfile>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  specialisation: { type: String, required: true, default: 'General Physician' },
  slotDurationMin: { type: Number, required: true, default: 30 },
  workingHoursStart: { type: String, required: true, default: '09:00' },
  workingHoursEnd: { type: String, required: true, default: '17:00' },
  leaveDays: { type: [Date], default: [] },
  createdAt: { type: Date, default: Date.now }
});

export const DoctorProfile = model<IDoctorProfile>('DoctorProfile', doctorProfileSchema);
