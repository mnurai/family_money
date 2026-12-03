import { afterEach, describe, expect, it, vi } from 'vitest';
import { seedDb } from './demoStore';

describe('demo seed', () => {
  afterEach(() => vi.useRealTimers());

  // On the 1st – 4th of a month "day N of this month" is clamped to today, which used to put
  // seeded rows later than now, above new notifications (FR-35).
  it.each(['2026-12-01T00:30:00Z', '2026-12-03T09:39:00Z', '2026-12-20T15:00:00Z'])(
    'fr35 no seeded timestamp is later than now (%s)',
    async (at) => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(at));
      const db = await seedDb();
      const now = new Date().toISOString();
      const stamps = [
        ...db.transactions.flatMap((t) => [t.createdAt, t.updatedAt]),
        ...db.notifications.map((n) => n.createdAt),
        ...db.familyChallenges.map((c) => c.createdAt),
        ...db.audit.map((a) => a.createdAt),
      ];
      for (const s of stamps) expect(s <= now, `${s} is after ${now}`).toBe(true);
      const food = db.notifications.find((n) => n.message.startsWith('Food'))!;
      const housing = db.notifications.find((n) => n.message.startsWith('Housing'))!;
      expect(food.createdAt > housing.createdAt).toBe(true);
    },
  );
});
