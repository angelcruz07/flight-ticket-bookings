import { describe, expect, test } from 'bun:test'
import { formatDuration, formatPrice, formatTime, formatDate } from '@/app/flights/_lib/format'

describe('flight formatting', () => {
  test('formats cents as a currency amount', () => {
    expect(formatPrice(32000, 'usd')).toBe('$320.00')
    expect(formatPrice(45050, 'USD')).toBe('$450.50')
  })

  test('formats the duration between two ISO dates', () => {
    expect(formatDuration('2027-03-01T08:00:00.000Z', '2027-03-01T12:40:00.000Z')).toBe('4h 40m')
    expect(formatDuration('2027-03-01T08:00:00.000Z', '2027-03-01T10:00:00.000Z')).toBe('2h')
    expect(formatDuration('2027-03-01T08:00:00.000Z', '2027-03-01T08:45:00.000Z')).toBe('45m')
  })

  test('formats time and date in UTC so output is deterministic', () => {
    expect(formatTime('2027-03-01T08:05:00.000Z')).toBe('08:05')
    expect(formatDate('2027-03-01T08:05:00.000Z')).toBe('lun 1 de mar')
  })
})
