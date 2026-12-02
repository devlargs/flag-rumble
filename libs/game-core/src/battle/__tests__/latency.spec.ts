import fc from 'fast-check';
import { MAX_LATENCY_ALLOWANCE_MS } from '../constants';
import { clampElapsed } from '../latency';

describe('B9 clampElapsed', () => {
  it('stays within [max(0, serverElapsed − allowance), serverElapsed]', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 10_000_000 }),
        fc.integer({ min: -5_000, max: 30_000 }),
        fc.oneof(fc.integer({ min: -100_000, max: 100_000 }), fc.constant(Number.NaN), fc.constant(Infinity)),
        fc.integer({ min: 0, max: 5_000 }),
        (showAt, receivedOffset, clientElapsedMs, rttMs) => {
          const receivedAt = showAt + receivedOffset;
          const { elapsedUsedMs } = clampElapsed({ clientElapsedMs, showAt, receivedAt, closesAt: showAt + 20_000, rttMs });
          const serverElapsed = Math.max(0, receivedAt - showAt);
          const allowance = Math.min(rttMs, MAX_LATENCY_ALLOWANCE_MS);
          expect(elapsedUsedMs).toBeGreaterThanOrEqual(Math.max(0, serverElapsed - allowance) - 0.5);
          expect(elapsedUsedMs).toBeLessThanOrEqual(serverElapsed + 0.5);
        },
      ),
    );
  });

  it('is late only after the deadline plus min(rtt, 1000)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 5_000 }), fc.integer({ min: -3_000, max: 3_000 }), (rttMs, offset) => {
        const closesAt = 50_000;
        const { late } = clampElapsed({ clientElapsedMs: 0, showAt: 30_000, receivedAt: closesAt + offset, closesAt, rttMs });
        expect(late).toBe(offset > Math.min(rttMs, MAX_LATENCY_ALLOWANCE_MS));
      }),
    );
  });

  it('trusts an honest client within its latency', () => {
    expect(clampElapsed({ clientElapsedMs: 4_000, showAt: 0, receivedAt: 4_250, closesAt: 20_000, rttMs: 300 })).toEqual({
      elapsedUsedMs: 4_000,
      late: false,
    });
    // a client claiming 0 ms after 5 s only gains its allowance
    expect(clampElapsed({ clientElapsedMs: 0, showAt: 0, receivedAt: 5_000, closesAt: 20_000, rttMs: 5_000 }).elapsedUsedMs).toBe(4_000);
  });
});
