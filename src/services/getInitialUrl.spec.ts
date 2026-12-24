import { expect, test } from 'vitest'
import { getInitialUrl } from '@/services/getInitialUrl'

test('adds a leading slash to a relative initial URL', () => {
  const url = getInitialUrl('dashboard?tab=1#settings')

  expect(url).toBe('/dashboard?tab=1#settings')
})

test('throws error if initial route is not set', () => {
  expect(() => getInitialUrl()).toThrow('initialUrl must be set if window.location is unavailable')
})
