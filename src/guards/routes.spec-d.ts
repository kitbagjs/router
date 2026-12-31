import { expectTypeOf, test } from 'vitest'
import { createIsRoute } from '@/guards/routes'
import { createRejection, createRouterAssets, isRejection } from '@/main'
import { createRoute } from '@/services/createRoute'
import { createRouter } from '@/services/createRouter'
import { component } from '@/utilities/testHelpers'
import { withParams } from '@/services/withParams'

test('narrows current routes to registered rejections', () => {
  const home = createRoute({ name: 'home', path: '/' })

  const locked = createRejection({ name: 'Locked' })

  const router = createRouter([home], { rejections: [locked] })

  const assets = createRouterAssets(router)

  const { route } = router

  if (assets.isRejection(route)) {
    expectTypeOf(route.name).toEqualTypeOf<'Locked' | 'NotFound'>()
    expectTypeOf(route.source?.name).toEqualTypeOf<'home' | undefined>()
  } else {
    expectTypeOf(route.name).toEqualTypeOf<'home'>()
  }

  if (assets.isRejection(route, 'NotFound')) {
    expectTypeOf(route.name).toEqualTypeOf<'NotFound'>()
    expectTypeOf(route.kind).toEqualTypeOf<'rejection'>()
  }

  // @ts-expect-error ordinary route names are not rejection names
  assets.isRejection(route, 'home')
})

test('narrows resolved routes by rejection name', () => {
  const home = createRoute({ name: 'home', path: '/' })

  const route = createRouter([home]).resolve('home')

  if (isRejection(route, 'NotFound')) {
    expectTypeOf(route.name).toEqualTypeOf<'NotFound'>()
    expectTypeOf(route.kind).toEqualTypeOf<'rejection'>()
  }
})

test('router route can be narrowed', () => {
  const parentA = createRoute({
    name: 'parentA',
    path: '/parentA',
  })

  const childA = createRoute({
    parent: parentA,
    name: 'childA',
    path: '[?foo]',
    query: withParams('bar=[?bar]', { bar: Boolean }),
  })
    .addView(component)

  const routes = [
    parentA,
    childA,
    createRoute({
      name: 'parentB',
      path: '/parentB',
    })
      .addView(component),
  ] as const

  const { route, key } = createRouter(routes)
  const isRoute = createIsRoute(key)

  expectTypeOf<typeof route.name>().toEqualTypeOf<'parentA' | 'parentB' | 'childA' | 'NotFound'>()

  if (route.name === 'parentA') {
    expectTypeOf<typeof route.name>().toEqualTypeOf<'parentA'>()
  }

  if (isRoute(route, 'parentA', { exact: true })) {
    expectTypeOf<typeof route.name>().toEqualTypeOf<'parentA'>()
  }

  if (isRoute(route, 'parentB', { exact: true })) {
    expectTypeOf<typeof route.name>().toEqualTypeOf<'parentB'>()
  }

  if (isRoute(route, 'parentA', { exact: false })) {
    expectTypeOf<typeof route.name>().toEqualTypeOf<'parentA' | 'childA'>()
  }

  if (isRoute(route, 'parentB', { exact: false })) {
    expectTypeOf<typeof route.name>().toEqualTypeOf<'parentB'>()
  }

  if (isRoute(route, 'parentA')) {
    expectTypeOf<typeof route.name>().toEqualTypeOf<'parentA' | 'childA'>()
  }

  if (route.name === 'parentA') {
    expectTypeOf<typeof route.params>().toEqualTypeOf<{}>()
  }

  if (isRoute(route, 'parentA', { exact: true })) {
    expectTypeOf<typeof route.params>().toEqualTypeOf<{}>()
  }

  if (isRoute(route, 'parentA', { exact: false })) {
    expectTypeOf<typeof route.params>().toEqualTypeOf<{} | {
      foo?: string | undefined,
      bar?: boolean | undefined,
    }>()
  }

  if (isRoute(route, 'parentA')) {
    expectTypeOf<typeof route.params>().toEqualTypeOf<{} | {
      foo?: string | undefined,
      bar?: boolean | undefined,
    }>()
  }
})
