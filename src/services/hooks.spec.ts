import { expect, test, vi } from 'vitest'
import { createRouterHooks } from '@/services/createRouterHooks'
import { BeforeEnterHook } from '@/types/hooks'
import { ResolvedRoute } from '@/types/resolved'
import { component, resolveOptions } from '@/utilities/testHelpers'
import { createRoute } from './createRoute'
import { createResolvedRoute } from './createResolvedRoute'

const { signal } = new AbortController()

test('hook context identifies the lifecycle', async () => {
  const observed: string[] = []
  const hooks = createRouterHooks({ redirectStatus: 302 })
  const to = createResolvedRoute(createRoute({ name: 'home', path: '/' }), {}, resolveOptions)
  hooks.onBeforeRouteEnter((_to, { lifecycle }) => {
    observed.push(lifecycle)
  })
  hooks.onAfterRouteEnter((_to, { lifecycle }) => {
    observed.push(lifecycle)
  })

  await hooks.runBeforeRouteHooks({ to, from: null, signal })
  await hooks.runAfterRouteHooks({ to, from: null, signal })
  expect(observed).toEqual(['before', 'after'])
})

test('calls hook with correct routes', () => {
  const hook = vi.fn()
  const { runBeforeRouteHooks } = createRouterHooks({ redirectStatus: 302 })

  const toRoute = createRoute({
    id: Math.random().toString(),
    name: 'routeA',
  })
    .addView(component)

  toRoute.onBeforeRouteEnter(hook)

  const fromRoute = createRoute({
    id: Math.random().toString(),
    name: 'routeB',
  })
    .addView(component)

  const to = createResolvedRoute(toRoute, {}, resolveOptions)
  const from = createResolvedRoute(fromRoute, {}, resolveOptions)

  runBeforeRouteHooks({ to, from, signal })

  expect(hook).toHaveBeenCalledOnce()
})

test.each<{ type: string, status: string, hook: BeforeEnterHook }>([
  {
    type: 'reject',
    status: 'REJECT',
    hook: (_to, { reject }) => {
      reject('NotFound')
    },
  },
  { type: 'push', status: 'PUSH', hook: (_to, { push }) => push('/') },
  { type: 'replace', status: 'PUSH', hook: (_to, { replace }) => replace('/') },
  { type: 'update', status: 'PUSH', hook: (_to, { update }) => update('paramName', 'value') },
  {
    type: 'abort',
    status: 'ABORT',
    hook: (_to, { abort }) => {
      abort()
    },
  },
])('Returns correct status when hook is called', async ({ status, hook }) => {
  const { runBeforeRouteHooks } = createRouterHooks({ redirectStatus: 302 })

  const toRoute = createRoute({
    id: Math.random().toString(),
    name: 'routeA',
  })
    .addView(component)

  toRoute.onBeforeRouteEnter(hook)

  const fromRoute = createRoute({
    id: Math.random().toString(),
    name: 'routeB',
  })
    .addView(component)

  fromRoute.onBeforeRouteEnter(hook)

  const to = createResolvedRoute(toRoute, {}, resolveOptions)
  const from = createResolvedRoute(fromRoute, {}, resolveOptions)

  const response = await runBeforeRouteHooks({ to, from, signal })

  expect(response.status).toBe(status)
})

test('hook is called in order', async () => {
  const hookA = vi.fn()
  const hookB = vi.fn()
  const hookC = vi.fn()
  const { runBeforeRouteHooks } = createRouterHooks({ redirectStatus: 302 })

  const toRoute = createRoute({
    id: Math.random().toString(),
    name: 'routeA',
  })
    .addView(component)

  toRoute.onBeforeRouteEnter(hookA)
  toRoute.onBeforeRouteEnter(hookB)
  toRoute.onBeforeRouteEnter(hookC)

  const fromRoute = createRoute({
    id: Math.random().toString(),
    name: 'routeB',
  })
    .addView(component)

  const to = createResolvedRoute(toRoute, {}, resolveOptions)
  const from = createResolvedRoute(fromRoute, {}, resolveOptions)

  await runBeforeRouteHooks({ to, from, signal })

  const [orderA] = hookA.mock.invocationCallOrder
  const [orderB] = hookB.mock.invocationCallOrder
  const [orderC] = hookC.mock.invocationCallOrder

  expect(orderA).toBeLessThan(orderB)
  expect(orderB).toBeLessThan(orderC)
})

test('multiple onError callbacks run in order', () => {
  const errorHook1 = vi.fn((error) => {
    throw error
  })
  const errorHook2 = vi.fn()
  const errorHook3 = vi.fn()

  const { runErrorHooks, onError } = createRouterHooks({ redirectStatus: 302 })

  onError(errorHook1)
  onError(errorHook2)
  onError(errorHook3)

  const testError = new Error('Test error')
  const toRoute = createRoute({
    name: 'routeA',
    href: '/',
    hash: '',
  })
    .addView(component)

  const to = createResolvedRoute(toRoute, {}, resolveOptions)
  const from: ResolvedRoute | null = null

  runErrorHooks(testError, { to, from, source: 'hook' })

  expect(errorHook1).toHaveBeenCalledOnce()
  expect(errorHook2).toHaveBeenCalledOnce()
  expect(errorHook3).not.toHaveBeenCalled()

  const [order1] = errorHook1.mock.invocationCallOrder
  const [order2] = errorHook2.mock.invocationCallOrder

  expect(order1).toBeLessThan(order2)
})

test('when onError callback calls reject, other onError callbacks do not run', () => {
  const errorHook1 = vi.fn((_error, { reject }) => {
    reject('NotFound')
    return true
  })
  const errorHook2 = vi.fn(() => false)
  const errorHook3 = vi.fn(() => false)
  const { runErrorHooks, onError } = createRouterHooks({ redirectStatus: 302 })

  onError(errorHook1)
  onError(errorHook2)
  onError(errorHook3)

  const testError = new Error('Test error')
  const toRoute = createRoute({
    name: 'routeA',
    href: '/',
    hash: '',
  })
    .addView(component)

  const to = createResolvedRoute(toRoute, {}, resolveOptions)
  const from: ResolvedRoute | null = null

  expect(() => {
    runErrorHooks(testError, { to, from, source: 'hook' })
  }).toThrow()

  expect(errorHook1).toHaveBeenCalledOnce()
  expect(errorHook2).not.toHaveBeenCalled()
  expect(errorHook3).not.toHaveBeenCalled()
})

test('when onError callback calls push, other onError callbacks do not run', () => {
  const errorHook1 = vi.fn((_error, { push }) => {
    push('/other')
  })
  const errorHook2 = vi.fn()
  const errorHook3 = vi.fn()
  const { runErrorHooks, onError } = createRouterHooks({ redirectStatus: 302 })

  onError(errorHook1)
  onError(errorHook2)
  onError(errorHook3)

  const testError = new Error('Test error')
  const toRoute = createRoute({
    id: Math.random().toString(),
    name: 'routeA',
    href: '/',
    hash: '',
  })
    .addView(component)

  const to = createResolvedRoute(toRoute, {}, resolveOptions)
  const from: ResolvedRoute | null = null

  expect(() => {
    runErrorHooks(testError, { to, from, source: 'hook' })
  }).toThrow()

  expect(errorHook1).toHaveBeenCalledOnce()
  expect(errorHook2).not.toHaveBeenCalled()
  expect(errorHook3).not.toHaveBeenCalled()
})

test('when onError callback calls replace, other onError callbacks do not run', () => {
  const errorHook1 = vi.fn((_error, { replace }) => {
    replace('/other')
  })
  const errorHook2 = vi.fn()
  const errorHook3 = vi.fn()
  const { runErrorHooks, onError } = createRouterHooks({ redirectStatus: 302 })

  onError(errorHook1)
  onError(errorHook2)
  onError(errorHook3)

  const testError = new Error('Test error')
  const toRoute = createRoute({
    name: 'routeA',
    href: '/',
    hash: '',
  })
    .addView(component)

  const to = createResolvedRoute(toRoute, {}, resolveOptions)
  const from: ResolvedRoute | null = null

  expect(() => {
    runErrorHooks(testError, { to, from, source: 'hook' })
  }).toThrow()

  expect(errorHook1).toHaveBeenCalledOnce()
  expect(errorHook2).not.toHaveBeenCalled()
  expect(errorHook3).not.toHaveBeenCalled()
})

test('when to is null, only leave hooks are called', async () => {
  const calls: string[] = []
  const { runBeforeRouteHooks, ...hooks } = createRouterHooks({ redirectStatus: 302 })

  hooks.onBeforeRouteEnter(() => {
    calls.push('enter')
  })
  hooks.onBeforeRouteUpdate(() => {
    calls.push('update')
  })
  hooks.onBeforeRouteLeave(() => {
    calls.push('leave')
  })

  const fromRoute = createRoute({ name: 'routeA' }).addView(component)
  const from = createResolvedRoute(fromRoute, {}, resolveOptions)

  await runBeforeRouteHooks({ to: null, from, signal })

  expect(calls).toEqual(['leave'])
})
