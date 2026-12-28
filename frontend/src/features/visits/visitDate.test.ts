import { describe, expect, it } from 'vitest';
import { visitDay } from './visitDate';

const visit = (visitedAt: string | null, createdAt: string, source: 'manual' | 'flight' = 'manual') => ({
  visitedAt,
  createdAt,
  source,
});

describe('visitDay', () => {
  it('ignores the day the country was tapped', () => {
    expect(visitDay(visit('2026-08-18', '2026-08-18T09:12:00.000Z'))).toBeNull();
  });
  it('keeps a date someone chose, or a flight brought', () => {
    expect(visitDay(visit('2019-05-01', '2026-08-18T09:12:00.000Z'))).toBe('2019-05-01');
    expect(visitDay(visit('2026-08-18', '2026-08-18T09:12:00.000Z', 'flight'))).toBe('2026-08-18');
  });
  it('trusts same-day dates now that nothing is stamped', () => {
    expect(visitDay(visit('2027-01-04', '2027-01-04T09:12:00.000Z'))).toBe('2027-01-04');
  });
  it('has no day without a date', () => {
    expect(visitDay(visit(null, '2026-08-18T09:12:00.000Z'))).toBeNull();
    expect(visitDay(null)).toBeNull();
  });
});
