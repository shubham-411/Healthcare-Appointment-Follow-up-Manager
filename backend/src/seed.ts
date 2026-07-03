import 'dotenv/config';
import { connectDB } from './config/db';
import { User } from './models/User';
import { DoctorProfile } from './models/DoctorProfile';
import { hashPassword } from './utils/jwt';
import mongoose from 'mongoose';

async function main() {
  await connectDB();
  const password = await hashPassword('Password123!');

  const admin = await User.findOneAndUpdate(
    { email: 'admin@clinic.test' },
    { email: 'admin@clinic.test', passwordHash: password, name: 'Clinic Admin', role: 'admin' },
    { upsert: true, new: true }
  );

  const doctorUser = await User.findOneAndUpdate(
    { email: 'doctor@clinic.test' },
    { email: 'doctor@clinic.test', passwordHash: password, name: 'Dr. Asha Verma', role: 'doctor' },
    { upsert: true, new: true }
  );

  await DoctorProfile.findOneAndUpdate(
    { userId: doctorUser._id },
    {
      userId: doctorUser._id,
      specialisation: 'General Physician',
      slotDurationMin: 30,
      workingHoursStart: '09:00',
      workingHoursEnd: '17:00',
      leaveDays: []
    },
    { upsert: true, new: true }
  );

  const patient = await User.findOneAndUpdate(
    { email: 'patient@clinic.test' },
    { email: 'patient@clinic.test', passwordHash: password, name: 'Rahul Sharma', role: 'patient' },
    { upsert: true, new: true }
  );

  console.log('Seeded users:', { admin: admin.email, doctor: doctorUser.email, patient: patient.email });
  console.log('All demo passwords: Password123!');

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
