import { describe, expect, test } from 'bun:test'
import { InputParseError } from '@/src/shared/entities/errors/common.errors'

describe('test runner', () => {
  test('runs tests', () => {
    expect(1 + 1).toBe(2)
  })

  test('resolves the @/ path alias', () => {
    const error = new InputParseError('invalid')
    expect(error.name).toBe('InputParseError')
  })
})
