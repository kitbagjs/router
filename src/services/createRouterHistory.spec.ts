import { expect, test, vi } from 'vitest'
import { createRouterHistory } from '@/services/createRouterHistory'
import { createPath } from '@/services/history'

test('updates from the router do not notify the listener', () => {
  const listener = vi.fn()
  const history = createRouterHistory({ initialUrl: '/', mode: 'memory', listener })

  history.startListening()
  history.update('/foo')
  history.update('/bar', { replace: true })

  expect(listener).not.toHaveBeenCalled()
})

test('history changes from outside the router notify the listener', () => {
  const listener = vi.fn()
  const history = createRouterHistory({ initialUrl: '/', mode: 'memory', listener })

  history.startListening()
  history.push('/foo')

  expect(listener).toHaveBeenCalledOnce()
})

test('refresh notifies the listener', () => {
  const listener = vi.fn()
  const history = createRouterHistory({ initialUrl: '/', mode: 'memory', listener })

  history.startListening()
  history.refresh()

  expect(listener).toHaveBeenCalledOnce()
})

test('memory history starts at the path of the initial url', () => {
  const history = createRouterHistory({ mode: 'memory', listener: vi.fn(), initialUrl: 'https://example.com/billing?page=2#details' })

  expect(createPath(history.location)).toBe('/billing?page=2#details')
})
