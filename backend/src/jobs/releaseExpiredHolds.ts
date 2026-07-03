import { Agenda } from 'agenda';
import { Slot } from '../models/Slot';
import { releaseHoldIfExpired } from '../services/booking';

export function registerReleaseExpiredHolds(agenda: Agenda) {
  agenda.define('release-expired-slot-holds', async () => {
    const expired = await Slot.find({ status: 'held', holdExpiresAt: { $lt: new Date() } }).select('_id');

    let released = 0;
    for (const slot of expired) {
      const result = await releaseHoldIfExpired(slot._id.toString());
      if (result) released++;
    }

    console.log(`[jobs] release-expired-slot-holds: checked=${expired.length} released=${released}`);
  });
}

export async function scheduleReleaseExpiredHolds(agenda: Agenda) {
  await agenda.every('1 minute', 'release-expired-slot-holds');
}
