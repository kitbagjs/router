import { describe, expect, test } from 'vitest'
import { createRoute } from '@/services/createRoute'
import { getRoutesForRouter } from '@/services/getRoutesForRouter'
import { component } from '@/utilities'
import { createRouterPlugin } from '@/services/createRouterPlugin'
import { createExternalRoute } from '@/services/createExternalRoute'
import { UnreachableRouteError } from '@/errors/unreachableRouteError'
import { createHook } from '@/services/createHook'
import { createRejection } from '@/services/createRejection'
import { DuplicateNamesError } from '@/errors/duplicateNamesError'

test('hook context can add a rejection but cannot replace it', () => {
  const denied = createRejection({ name: 'Denied' })
  const registry = getRoutesForRouter([])
  const { rejections } = registry

  registry.addHookContext(createHook({ context: [denied], hook: () => {} }))

  const replacement = createRejection({ name: 'Denied', status: 403 })
  const hook = createHook({ context: [replacement], hook: () => {} })

  expect(() => registry.addHookContext(hook)).toThrow(DuplicateNamesError)
  expect(rejections).toContain(denied)
  expect(registry.getRejectionByName('Denied')).toBe(denied)
})

test('route context can override a built-in rejection once', () => {
  const notFound = createRejection({ name: 'NotFound' })
  const route = createRoute({ name: 'home', path: '/', context: [notFound] })
  const registry = getRoutesForRouter([route])

  expect(registry.getRejectionByName('NotFound')).toBe(notFound)
  expect(() => registry.addContext([createRejection({ name: 'NotFound' })])).toThrow(DuplicateNamesError)
})

test('reusing a rejection across options, plugins and context preserves the first definition', () => {
  const denied = createRejection({ name: 'Denied' })
  const plugin = createRouterPlugin({ rejections: [denied] })
  const route = createRoute({ name: 'home', path: '/', context: [denied] })
  const registry = getRoutesForRouter([route], [plugin], { rejections: [denied] })

  expect(registry.getRejectionByName('Denied')).toBe(denied)
})

test('distinct overrides of a built-in in options and plugins throw', () => {
  const plugin = createRouterPlugin({ rejections: [createRejection({ name: 'NotFound' })] })
  const options = { rejections: [createRejection({ name: 'NotFound' })] }

  expect(() => getRoutesForRouter([], [plugin], options)).toThrow(DuplicateNamesError)
})

test('routes and rejections cannot share a name in either registration order', () => {
  const route = createRoute({ name: 'Denied', path: '/denied' })
  const denied = createRejection({ name: 'Denied' })

  expect(() => getRoutesForRouter([route], [], { rejections: [denied] })).toThrow(DuplicateNamesError)
  expect(() => getRoutesForRouter([route]).addContext([denied])).toThrow(DuplicateNamesError)
  expect(() => getRoutesForRouter([createRoute({ name: 'NotFound', path: '/' })])).toThrow(DuplicateNamesError)
})

test('custom NotFound replaces the built in rejection', () => {
  const notFound = createRejection({ name: 'NotFound' })
  const registry = getRoutesForRouter([], [], { rejections: [notFound] })

  expect(registry.getRejectionByName('NotFound')).toBe(notFound)
})

test('rejections are excluded from routes', () => {
  const denied = createRejection({ name: 'Denied' })
  const registry = getRoutesForRouter([], [], { rejections: [denied] })

  expect(registry.routes).toEqual([])
})

test('given routes without names, removes routes from response', () => {
  const foo = createRoute({ name: 'foo', path: '/foo' })

  const { routes } = getRoutesForRouter([
    foo,
    createRoute({ name: '' })
      .addView(component),
    createRoute({ name: undefined })
      .addView(component),
    createRoute({})
      .addView(component),
  ])

  expect(routes).toMatchObject([foo])
})

test('given named routes inside plugins, includes them in the response', () => {
  const pluginFoo = createRoute({ name: 'plugin-foo', path: '/plugin-foo' })
  const plugins = [
    createRouterPlugin({
      routes: [
        pluginFoo,
        createRoute({ name: '' }),
        createRoute({ name: undefined }),
        createRoute({})
          .addView(component),
      ],
    }),
  ]

  const { routes } = getRoutesForRouter([], plugins)

  expect(routes).toMatchObject([pluginFoo])
})

test('given named routes inside route context, includes them in the response', () => {
  const relatedRoute = createRoute({ name: 'related', path: '/related' })
  const fooRoute = createRoute({ name: 'foo', path: '/foo', context: [relatedRoute] })
  const barRoute = createRoute({ name: 'bar', path: '/bar', context: [relatedRoute] })
  const zooRoute = createRoute({ name: 'zoo', path: '/zoo', context: [relatedRoute] })
  const plugins = [
    createRouterPlugin({
      routes: [
        fooRoute,
        barRoute,
        zooRoute,
      ],
    }),
  ]

  const { routes } = getRoutesForRouter([], plugins)

  expect(routes).toMatchObject([
    fooRoute,
    relatedRoute,
    barRoute,
    zooRoute,
  ])
})

test('given named routes inside route context of plugin routes, includes them in the response', () => {
  const relatedRoute = createRoute({ name: 'related', path: '/related' })
  const fooRoute = createRoute({ name: 'foo', path: '/foo', context: [relatedRoute] })
  const barRoute = createRoute({ name: 'bar', path: '/bar', context: [relatedRoute] })
  const zooRoute = createRoute({ name: 'zoo', path: '/zoo', context: [relatedRoute] })

  const { routes } = getRoutesForRouter([
    fooRoute,
    barRoute,
    zooRoute,
  ])

  expect(routes).toMatchObject([
    fooRoute,
    relatedRoute,
    barRoute,
    zooRoute,
  ])
})

test('return routes sorted by depth', () => {
  const routeA = createRoute({ name: 'a', path: '/a' })
  const routeB = createRoute({ name: 'b', parent: routeA, path: '/b' })
  const routeC = createRoute({ name: 'c', parent: routeB, path: '/c' })
  const routeD = createRoute({ name: 'd', parent: routeA, path: '/d' })
  const routeE = createRoute({ name: 'e', path: '/e' })

  const { routes } = getRoutesForRouter([routeA, routeB, routeC, routeD, routeE])

  expect(routes.map((route) => route.name)).toMatchObject([
    'c',
    'b',
    'd',
    'a',
    'e',
  ])
})

describe('getRouteByName', () => {
  test('circular context is ignored', () => {
    const routeA = createRoute({ name: 'a', path: '/a' })
    const routeB = createRoute({ name: 'b', path: '/b', context: [routeA] })

    // @ts-expect-error - you cannot actually do this
    routeA.context.push(routeB)
    routeB.context.push(routeA)

    expect(() => getRoutesForRouter([routeA, routeB])).not.toThrow()
  })

  test('returns the route by name', () => {
    const route = createRoute({ name: 'foo', path: '/foo' })
    const { getRouteByName } = getRoutesForRouter([route])

    expect(getRouteByName('foo')).toBe(route)
  })

  test('getRouteByName returns undefined if the route is not found', () => {
    const { getRouteByName } = getRoutesForRouter([])

    expect(getRouteByName('foo')).toBeUndefined()
  })
})

describe('unreachable routes', () => {
  test('throws for a named route with an empty path', () => {
    const route = createRoute({ name: 'main', path: '' })

    expect(() => getRoutesForRouter([route])).toThrow(UnreachableRouteError)
  })

  test('throws for a named route without a path', () => {
    const route = createRoute({ name: 'main' })

    expect(() => getRoutesForRouter([route])).toThrow(UnreachableRouteError)
  })

  test('throws for a named route whose path does not start with a slash', () => {
    const route = createRoute({ name: 'foo', path: 'foo' })

    expect(() => getRoutesForRouter([route])).toThrow(UnreachableRouteError)
  })

  test('throws for a named child whose combined path does not start with a slash', () => {
    const parent = createRoute({ path: 'parent' })
    const child = createRoute({ name: 'child', parent, path: '/child' })

    expect(() => getRoutesForRouter([parent, child])).toThrow(UnreachableRouteError)
  })

  test('does not throw for an unnamed route with an empty path', () => {
    const parent = createRoute({ path: '' })
    const child = createRoute({ name: 'child', parent, path: '/child' })

    expect(() => getRoutesForRouter([parent, child])).not.toThrow()
  })

  test('does not throw for a child whose combined path starts with a slash', () => {
    const parent = createRoute({ name: 'parent', path: '/' })
    const child = createRoute({ name: 'child', parent, path: 'child' })

    expect(() => getRoutesForRouter([parent, child])).not.toThrow()
  })

  test('does not throw for an external route with an empty path', () => {
    const route = createExternalRoute({ name: 'docs', host: 'https://kitbag.dev', path: '' })

    expect(() => getRoutesForRouter([route])).not.toThrow()
  })

  test('does not throw when the base makes the path start with a slash', () => {
    const route = createRoute({ name: 'main', path: '' })

    expect(() => getRoutesForRouter([route], [], { base: '/app' })).not.toThrow()
  })

  test('throws for an unreachable plugin route', () => {
    const plugins = [
      createRouterPlugin({
        routes: [createRoute({ name: 'plugin-foo', path: '' })],
      }),
    ]

    expect(() => getRoutesForRouter([], plugins)).toThrow(UnreachableRouteError)
  })
})
