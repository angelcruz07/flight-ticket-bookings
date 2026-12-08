import { describe, expect, test } from 'bun:test'
import { describeOutcome } from '@/app/_lib/hold-outcome'

const ok = { ok: true as const, data: {} }
const fail = (code: 'UNAUTHENTICATED' | 'SEAT_UNAVAILABLE' | 'ACTIVE_HOLD_EXISTS' | 'HOLD_NOT_RELEASABLE' | 'INVALID_INPUT') => ({
  kind: 'result' as const,
  result: { ok: false as const, code }
})

describe('describeOutcome', () => {
  test('seat taken: toast, refresh to show the truth, never retry', () => {
    const feedback = describeOutcome('hold', fail('SEAT_UNAVAILABLE'))
    expect(feedback.toast?.tone).toBe('warning')
    expect(feedback.toast?.title).toBe('Ese asiento acaba de ocuparse')
    expect(feedback.refresh).toBe(true)
    expect(feedback.retry).toBe(false)
    expect(feedback.redirectTo).toBeNull()
  })

  test('active hold exists: toast offers a release action', () => {
    const feedback = describeOutcome('hold', fail('ACTIVE_HOLD_EXISTS'))
    expect(feedback.toast?.action).toBe('release-current-hold')
    expect(feedback.toast?.title).toBe('Ya tienes un asiento reservado')
    expect(feedback.retry).toBe(false)
  })

  test('unauthenticated: never leaves the seat map, tells the user to try again', () => {
    const feedback = describeOutcome('release', fail('UNAUTHENTICATED'))
    expect(feedback.redirectTo).toBeNull()
    expect(feedback.toast?.tone).toBe('warning')
    expect(feedback.refresh).toBe(true)
    expect(feedback.retry).toBe(false)
  })

  test('offline: no request is made and the user is told a connection is needed', () => {
    const feedback = describeOutcome('hold', { kind: 'offline' })
    expect(feedback.sendRequest).toBe(false)
    expect(feedback.toast?.title).toBe('Se necesita conexión')
    expect(feedback.refresh).toBe(false)
    expect(feedback.redirectTo).toBeNull()
  })

  test('online outcomes send a request', () => {
    expect(describeOutcome('hold', fail('SEAT_UNAVAILABLE')).sendRequest).toBe(true)
  })

  test('network failure after retries: error toast, no refresh', () => {
    const feedback = describeOutcome('hold', { kind: 'network-failure' })
    expect(feedback.toast?.tone).toBe('error')
    expect(feedback.toast?.title).toBe('No pudimos contactar al servidor')
    expect(feedback.refresh).toBe(false)
  })

  test('hold success confirms and refreshes', () => {
    const feedback = describeOutcome('hold', { kind: 'result', result: ok })
    expect(feedback.toast?.tone).toBe('success')
    expect(feedback.toast?.title).toBe('Asiento reservado')
    expect(feedback.refresh).toBe(true)
  })

  test('release success confirms and refreshes', () => {
    const feedback = describeOutcome('release', { kind: 'result', result: ok })
    expect(feedback.toast?.title).toBe('Asiento liberado')
    expect(feedback.refresh).toBe(true)
  })

  test('release during payment explains why it is not possible', () => {
    const feedback = describeOutcome('release', fail('HOLD_NOT_RELEASABLE'))
    expect(feedback.toast?.title).toBe('Este asiento no se puede liberar')
    expect(feedback.refresh).toBe(true)
  })

  test('invalid input falls back to a generic error', () => {
    const feedback = describeOutcome('hold', fail('INVALID_INPUT'))
    expect(feedback.toast?.tone).toBe('error')
    expect(feedback.retry).toBe(false)
  })
})
