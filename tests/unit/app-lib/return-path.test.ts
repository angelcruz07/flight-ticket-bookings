import { describe, expect, test } from 'bun:test'
import { authHref, safeReturnPath } from '@/app/_lib/return-path'

describe('safeReturnPath', () => {
  test('keeps a same-site path with its query', () => {
    expect(safeReturnPath('/flights/abc?x=1')).toBe('/flights/abc?x=1')
  })

  test.each([
    ['missing', null],
    ['not a string', 42],
    ['empty', ''],
    ['absolute url', 'https://evil.example/flights'],
    ['protocol-relative url', '//evil.example'],
    ['backslash trick', '/\\evil.example'],
    ['relative path', 'flights'],
    ['auth page loop', '/auth/sign-in']
  ])('falls back to / when the value is %s', (_label, value) => {
    expect(safeReturnPath(value)).toBe('/')
  })
})

describe('authHref', () => {
  test('carries the return path to the auth page', () => {
    expect(authHref('/auth/sign-in', '/flights/abc')).toBe('/auth/sign-in?returnTo=%2Fflights%2Fabc')
  })

  test('drops an unsafe or default return path', () => {
    expect(authHref('/auth/sign-up', '//evil.example')).toBe('/auth/sign-up')
    expect(authHref('/auth/sign-up', '/')).toBe('/auth/sign-up')
    expect(authHref('/auth/sign-up', null)).toBe('/auth/sign-up')
  })
})
