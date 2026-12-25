import { describe, expect, it } from 'vitest';
import { formatDate, formatNumber, initials } from './format';

describe('format', () => {
  it('writes dates the way people read them', () => {
    expect(formatDate('2024-03-12')).toBe('12 Mar 2024');
  });

  it('leaves an unreadable date as it is', () => {
    expect(formatDate('soon')).toBe('soon');
  });

  it('groups thousands', () => {
    expect(formatNumber(85000)).toBe('85,000');
  });

  it('takes initials from first and last name', () => {
    expect(initials('eve', 'Adams')).toBe('EA');
  });
});
