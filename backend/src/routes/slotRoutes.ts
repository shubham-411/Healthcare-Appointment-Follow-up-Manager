import { Router } from 'express';
import { z } from 'zod';
import { attachUser, requireAuth, requireRole } from '../middleware/auth';
import { holdSlot, SlotUnavailableError, HOLD_DURATION_MS } from '../services/booking';

const router = Router();
const schema = z.object({ slotId: z.string() });

router.post('/hold', attachUser, requireAuth, requireRole('patient'), async (req, res) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'slotId is required' });

  try {
    const slot = await holdSlot(parsed.data.slotId, req.user!.id);
    res.json({ slot, holdDurationMs: HOLD_DURATION_MS });
  } catch (err) {
    if (err instanceof SlotUnavailableError) return res.status(409).json({ error: err.message });
    console.error('[slots/hold] unexpected error:', err);
    res.status(500).json({ error: 'Failed to hold slot' });
  }
});

export default router;
