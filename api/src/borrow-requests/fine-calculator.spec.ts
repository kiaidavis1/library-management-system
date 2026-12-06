import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  it('returns 0 when returned on time', () => {
    const due = new Date('2026-01-10');
    const returned = new Date('2026-01-10');
    expect(calculateFine(due, returned)).toBe(0);
  });

  it('returns 0 when returned early', () => {
    const due = new Date('2026-01-10');
    const returned = new Date('2026-01-08');
    expect(calculateFine(due, returned)).toBe(0);
  });

  it('charges for each day late', () => {
    const due = new Date('2026-01-10');
    const returned = new Date('2026-01-13');
    expect(calculateFine(due, returned)).toBe(30);
  });

  it('charges a full day for a partial day late', () => {
    const due = new Date('2026-01-10T00:00:00');
    const returned = new Date('2026-01-10T12:00:00');
    expect(calculateFine(due, returned)).toBe(10);
  });
});