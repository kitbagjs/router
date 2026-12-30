import { createRoute, createRouter, createRouterAssets } from '@/main'
import { expectTypeOf, test } from 'vitest'
import { createRejection } from '@/services/createRejection'

test('status is optional', () => {
  createRejection({ name: 'Unauthorized', status: 401 })

  createRejection({ name: 'Unauthorized' })
})

test('route and rejection composables only accept names of their own kind', () => {
  const denied = createRejection({ name: 'Denied' })
  const home = createRoute({ name: 'home', path: '/' })
  const router = createRouter([home], { rejections: [denied] })
  const { useRoute, useRejection } = createRouterAssets(router)

  const route = useRoute()
  const rejection = useRejection()
  const deniedRejection = useRejection('Denied')
  const notFound = useRejection('NotFound')

  expectTypeOf(route.kind).toEqualTypeOf<'route'>()
  expectTypeOf(rejection.name).toEqualTypeOf<'Denied' | 'NotFound'>()
  expectTypeOf(deniedRejection.name).toEqualTypeOf<'Denied'>()
  expectTypeOf(notFound.source?.name).toEqualTypeOf<'home' | undefined>()

  // @ts-expect-error a rejection is not a route name
  useRoute('Denied')
  // @ts-expect-error a route is not a rejection name
  useRejection('home')
  // @ts-expect-error rejection names always match exactly
  useRejection('Denied', { exact: false })
})

test('current route and source narrow independently by kind and name', () => {
  const denied = createRejection({ name: 'Denied' })
  const users = createRoute({ name: 'users', path: '/users/[id]', context: [denied] })
  const home = createRoute({ name: 'home', path: '/' })
  const router = createRouter([users, home])
  const { useRejection } = createRouterAssets(router)
  const route = router.route

  expectTypeOf(route.name).toEqualTypeOf<'users' | 'home' | 'Denied' | 'NotFound'>()
  const rejection = useRejection('Denied')
  expectTypeOf(rejection.kind).toEqualTypeOf<'rejection'>()
  expectTypeOf(rejection.params).toEqualTypeOf<{}>()

  if (route.kind === 'rejection' && route.source?.name === 'users') {
    expectTypeOf(route.source.params.id).toEqualTypeOf<string>()
    expectTypeOf(route.source.kind).toEqualTypeOf<'route'>()
    // @ts-expect-error source params do not become rejection params
    expectTypeOf(route.params.id).toBeNever()
  }

  if (route.name === 'users') {
    expectTypeOf(route.kind).toEqualTypeOf<'route'>()
    route.update('id', '42')
    // @ts-expect-error id is a string
    route.update('id', 42)
  }

  router.onBeforeRouteLeave((to) => {
    if (to?.kind === 'rejection' && to.source?.name === 'users') {
      expectTypeOf(to.source.params.id).toEqualTypeOf<string>()
    }
  })

  expectTypeOf(router.reject('Denied')).toEqualTypeOf<Promise<void>>()
  // @ts-expect-error rejection names cannot construct a URL
  router.resolve('Denied')
  // @ts-expect-error rejection names are not named push destinations
  router.push('Denied')
})

test('custom NotFound replaces the built in definition in the route union', () => {
  const notFound = createRejection({ name: 'NotFound', meta: { missing: true } })
  const router = createRouter([], { rejections: [notFound] })
  expectTypeOf(router.route.name).toEqualTypeOf<'NotFound'>()
  expectTypeOf(router.route.matched.meta.missing).toEqualTypeOf<true>()
  expectTypeOf(router.route.source).toEqualTypeOf<null>()
})

test('both naming options preserve literal inference', () => {
  const named = createRejection({ name: 'Denied' })
  const legacy = createRejection({ type: 'Denied' })
  expectTypeOf(named.name).toEqualTypeOf<'Denied'>()
  expectTypeOf(legacy.name).toEqualTypeOf<'Denied'>()
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- The alias keeps its literal type.
  expectTypeOf(named.type).toEqualTypeOf<'Denied'>()
  // @ts-expect-error a rejection still requires a name
  createRejection({ status: 403 })
})

test('rejections have rejection kind', () => {
  const rejection = createRejection({ name: 'Denied' })

  expectTypeOf(rejection.kind).toEqualTypeOf<'rejection'>()
})
