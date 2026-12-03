import { describe, expect, test } from 'bun:test'
import { LEGEND, seatPosition, toSeatViewModel } from '@/app/_lib/seat-view-model'

const seat = (state: 'available' | 'held' | 'mine' | 'pending' | 'sold', label = '3C') => ({
  id: 's1',
  label,
  row: Number(label.slice(0, -1)),
  column: label.slice(-1),
  state
})

describe('toSeatViewModel', () => {
  test('available seats are interactive', () => {
    const model = toSeatViewModel(seat('available'))
    expect(model.visual).toBe('available')
    expect(model.interactive).toBe(true)
  })

  test('my seat is interactive (click releases it)', () => {
    const model = toSeatViewModel(seat('mine'))
    expect(model.visual).toBe('mine')
    expect(model.interactive).toBe(true)
  })

  test('seats held by others are not interactive', () => {
    const model = toSeatViewModel(seat('held'))
    expect(model.visual).toBe('held')
    expect(model.interactive).toBe(false)
  })

  test('payment pending for another traveler renders as held', () => {
    const model = toSeatViewModel(seat('pending'))
    expect(model.visual).toBe('held')
    expect(model.interactive).toBe(false)
  })

  test('sold seats are not interactive', () => {
    const model = toSeatViewModel(seat('sold'))
    expect(model.visual).toBe('sold')
    expect(model.interactive).toBe(false)
  })

  test('aria labels carry label, position and state without relying on color', () => {
    expect(toSeatViewModel(seat('available', '3C')).ariaLabel).toBe('Seat 3C, aisle, available. Press to hold it.')
    expect(toSeatViewModel(seat('mine', '1A')).ariaLabel).toBe('Seat 1A, window, held by you. Press to release it.')
    expect(toSeatViewModel(seat('held', '2B')).ariaLabel).toBe('Seat 2B, middle, held by another traveler.')
    expect(toSeatViewModel(seat('pending', '2E')).ariaLabel).toBe('Seat 2E, middle, held by another traveler.')
    expect(toSeatViewModel(seat('sold', '5F')).ariaLabel).toBe('Seat 5F, window, sold.')
  })
})

describe('seatPosition', () => {
  test('maps columns to window, middle and aisle', () => {
    expect(['A', 'B', 'C', 'D', 'E', 'F'].map(seatPosition)).toEqual([
      'window',
      'middle',
      'aisle',
      'aisle',
      'middle',
      'window'
    ])
  })
})

describe('LEGEND', () => {
  test('lists every visual state once', () => {
    expect(LEGEND.map((entry) => entry.visual)).toEqual(['available', 'mine', 'held', 'sold'])
  })
})
