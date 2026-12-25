import { describe, expect, test, vi } from 'vitest'
import { createRoute } from '@/services/createRoute'
import { createResolvedRoute } from '@/services/createResolvedRoute'
import { isResolvedRoute } from '@/types/resolved'
import { isRoute } from '@/types/route'
import { isUrl } from '@/types/url'
import { component } from '@/utilities/testHelpers'

const defaultStatus = 201

test('uses the supplied default status when the route has no status', () => {
  const route = createRoute({ path: '/' })
  const resolved = createResolvedRoute(route, {}, { defaultStatus })

  expect(resolved.status).toBe(defaultStatus)
})

test('stringifies the route once when resolving its own URL', () => {
  const route = createRoute({ path: '/user/[id]' })
  const stringify = vi.spyOn(route, 'stringify')

  createResolvedRoute(route, { id: '42' }, { defaultStatus })

  expect(stringify).toHaveBeenCalledTimes(1)
})

test('stringifies the route once when resolving an alias', () => {
  const route = createRoute({ path: '/user/[id]' })
  const stringify = vi.spyOn(route, 'stringify')
  const alias = { url: createRoute({ path: '/member' }), params: {} }

  createResolvedRoute(route, { id: '42' }, { defaultStatus, alias })

  expect(stringify).toHaveBeenCalledTimes(1)
})

test('given a route with params returns all params', () => {
  const route = createRoute({
    name: 'route',
    path: '/[paramA]',
    query: 'paramB=[paramB]',
  })
    .addView(component)
  const response = createResolvedRoute(route, { paramA: 'A', paramB: 'B' }, { defaultStatus })

  expect(response.params).toMatchObject({
    paramA: 'A',
    paramB: 'B',
  })
})

test('given state that matches state params, returns state', () => {
  const parent = createRoute({
    name: 'parent',
    state: { foo: Boolean },
  })

  const child = createRoute({
    parent,
    name: 'foo',
    path: '/foo',
    state: { bar: String },
  })
    .addView(component)

  const response = createResolvedRoute(child, {}, { defaultStatus, state: { foo: 'true', bar: 'abc' } })

  expect(response.state).toMatchObject({ foo: true, bar: 'abc' })
})

describe('resolve options', () => {
  test('given options with query combines with query from route', () => {
    const route = createRoute({
      name: 'route',
      path: '/',
      query: 'foo=foo1&foo=foo2',
    })
      .addView(component)

    const response = createResolvedRoute(route, {}, { defaultStatus, query: 'bar=bar&baz' })

    expect(response.query.get('foo')).toBe('foo1')
    expect(response.query.getAll('foo')).toMatchObject(['foo1', 'foo2'])
    expect(response.query.get('bar')).toBe('bar')
    expect(response.query.getAll('bar')).toMatchObject(['bar'])
    expect(response.query.get('baz')).toBe('')
    expect(response.query.getAll('baz')).toMatchObject([''])
    expect(response.query.get('does-not-exist')).toBe(null)
    expect(response.query.getAll('does-not-exist')).toMatchObject([])
  })

  test('given options with hash replaces hash from route', () => {
    const route = createRoute({
      name: 'route',
      path: '/',
      hash: 'bar',
    })
      .addView(component)

    const response = createResolvedRoute(route, {}, { defaultStatus, hash: 'baz' })

    expect(response.hash).toBe('#baz')
  })
})

test('matched is the last of the resolved matches', () => {
  const parent = createRoute({ name: 'parent', path: '/parent' })
  const child = createRoute({ name: 'child', parent, path: '/child' })

  const resolved = createResolvedRoute(child, {}, { defaultStatus })

  expect(resolved.matches).toHaveLength(2)
  expect(resolved.matched).toBe(resolved.matches.at(-1))
  expect(resolved.matched.name).toBe('child')
})

describe('getTitle', () => {
  test('runs the callback and resolves to its value', async () => {
    const route = createRoute({ name: 'home', path: '/' }).addView(component)

    route.setTitle(() => 'Home')

    await expect(createResolvedRoute(route, {}, { defaultStatus }).getTitle()).resolves.toBe('Home')
  })

  test('direct title resolution only provides getParentTitle in the context', async () => {
    const route = createRoute({ name: 'home', path: '/' }).addView(component)
    const callback = vi.fn(() => 'Home')
    route.setTitle(callback)
    const resolved = createResolvedRoute(route, {}, { defaultStatus })

    await resolved.getTitle()

    expect(callback).toHaveBeenCalledExactlyOnceWith(resolved, {
      getParentTitle: expect.any(Function),
    })
  })

  test('resolves to undefined for a route with no title', async () => {
    const route = createRoute({ name: 'home', path: '/' }).addView(component)

    await expect(createResolvedRoute(route, {}, { defaultStatus }).getTitle()).resolves.toBeUndefined()
  })
})

test('is a resolved route, and the route it was created from is not', () => {
  const route = createRoute({ name: 'route', path: '/route' }).addView(component)

  expect(isResolvedRoute(createResolvedRoute(route, {}, { defaultStatus }))).toBe(true)
  expect(isResolvedRoute(route)).toBe(false)
})

test('is not a route or a url', () => {
  const route = createRoute({ name: 'route', path: '/route' }).addView(component)
  const resolved = createResolvedRoute(route, {}, { defaultStatus })

  expect(isRoute(resolved)).toBe(false)
  expect(isUrl(resolved)).toBe(false)
})

test('returns default and named loaders from the route and its ancestors', () => {
  const grandparent = createRoute({ path: '/grandparent' })
    .addLoader(() => 'default')
    .addLoader(() => 'ancestor', { name: 'ancestor' })
  const parent = createRoute({ parent: grandparent, path: '/parent' })
  const child = createRoute({ parent, path: '/child' })
    .addLoader(() => 'child', { name: 'child' })

  const route = createResolvedRoute(child, {}, { defaultStatus })

  expect(Object.keys(route.loaders)).toEqual(['default', 'ancestor', 'child'])
  expect(route.loaders.default).toBe(route.matches[0].loaders.default)
  expect(route.loaders.ancestor).toBe(route.matches[0].loaders.ancestor)
  expect(route.loaders.child).toBe(route.matches[2].loaders.child)
})

test('returns an empty record for a route without loaders', () => {
  const route = createResolvedRoute(createRoute({ path: '/' }), {}, { defaultStatus })

  expect(route.loaders).toEqual({})
})
