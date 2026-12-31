import { flushPromises, mount } from '@vue/test-utils'
import { h } from 'vue'
import { expect, test, vi } from 'vitest'
import { createRejection, createRoute, createRouterAssets, RouterView, useRejection, UseRejectionInvalidError, useRoute, UseRouteInvalidError } from '@/main'
import { createRouter } from '@/services/createRouter'
import { getError, routes } from '@/utilities/testHelpers'

test.each([
  ['/parentB', useRejection, UseRejectionInvalidError],
  ['/missing', useRoute, UseRouteInvalidError],
] as const)('rejects the wrong kind during setup at %s', async (initialUrl, useDestination, expectedError) => {
  const router = createRouter(routes, { initialUrl })
  await router.start()

  const component = {
    template: 'foo',
    setup() {
      useDestination()
    },
  }

  expect(() => mount(component, { global: { plugins: [router] } })).toThrow(expectedError)
})

test.each([
  ['/parentB', '/missing', 'useRoute', UseRouteInvalidError],
  ['/missing', '/parentB', 'useRejection', UseRejectionInvalidError],
] as const)('%s to %s invalidates a persistent %s', async (initialUrl, destination, composable, expectedError) => {
  const router = createRouter(routes, { initialUrl })
  const useDestination = createRouterAssets(router)[composable]
  const errorHandler = vi.fn()
  await router.start()

  const wrapper = mount({
    template: 'foo',
    setup() {
      return { route: useDestination() }
    },
  }, { global: { plugins: [router], config: { errorHandler } } })

  expect(wrapper.vm.route).toBe(router.route)

  expect(errorHandler).not.toHaveBeenCalled()

  await router.push(destination)

  expect(errorHandler).toHaveBeenCalledOnce()

  expect(errorHandler.mock.calls[0][0]).toBeInstanceOf(expectedError)
})

test('a named rejection stops matching when another rejection replaces it', async () => {
  const denied = createRejection({ name: 'Denied' })
  const router = createRouter(routes, { initialUrl: '/missing', rejections: [denied] })
  const errorHandler = vi.fn()
  await router.start()

  mount({
    template: 'foo',
    setup() {
      useRejection('NotFound')
    },
  }, { global: { plugins: [router], config: { errorHandler } } })

  expect(errorHandler).not.toHaveBeenCalled()

  await router.reject('Denied')

  expect(errorHandler).toHaveBeenCalledOnce()

  expect(errorHandler.mock.calls[0][0]).toBeInstanceOf(UseRejectionInvalidError)

  expect(errorHandler.mock.calls[0][0].message).toBe('useRejection expected "NotFound", received "Denied"')
})

test('cached routes and rejections validate only their own view on reactivation', async () => {
  const homeSetup = vi.fn(() => ({ route: useRoute() }))

  const deniedSetup = vi.fn(() => ({ rejection: useRejection('Denied') }))

  const home = createRoute({ name: 'home', path: '/' }).addView({ template: '{{ route.name }}', setup: homeSetup })

  const denied = createRejection({
    name: 'Denied',
    component: { template: '{{ rejection.name }}', setup: deniedSetup },
  })

  const router = createRouter([home], { initialUrl: '/', rejections: [denied] })
  const errorHandler = vi.fn()

  const wrapper = mount(RouterView, {
    global: { plugins: [router], config: { errorHandler } },
    slots: { default: '<KeepAlive><component :is="params.component" /></KeepAlive>' },
  })

  await router.start()

  for (let i = 0; i < 2; i++) {
    await router.reject('Denied')

    expect(wrapper.text()).toBe('Denied')

    await router.push('home')

    expect(wrapper.text()).toBe('home')
  }

  expect(homeSetup).toHaveBeenCalledOnce()

  expect(deniedSetup).toHaveBeenCalledOnce()

  expect(errorHandler).not.toHaveBeenCalled()

  wrapper.unmount()
})

test('the outgoing view keeps its route while Suspense waits for a rejection', async () => {
  const pending = Promise.withResolvers<void>()
  const errorHandler = vi.fn()

  const home = createRoute({ name: 'home', path: '/' }).addView({
    template: '{{ route.name }}',
    setup() {
      return { route: useRoute() }
    },
  })

  const denied = createRejection({
    name: 'Denied',
    component: {
      async setup() {
        const rejection = useRejection('Denied')

        await pending.promise

        return () => h('p', rejection.name)
      },
    },
  })

  const router = createRouter([home], { initialUrl: '/', rejections: [denied] })

  const wrapper = mount(RouterView, {
    global: { plugins: [router], config: { errorHandler } },
    slots: { default: '<Suspense><component v-if="params.component" :is="params.component" /></Suspense>' },
  })

  await router.start()
  await flushPromises()

  expect(wrapper.text()).toBe('home')

  await router.reject('Denied')
  await flushPromises()

  expect(wrapper.text()).toBe('home')

  pending.resolve()
  await flushPromises()

  expect(wrapper.text()).toBe('Denied')

  expect(errorHandler).not.toHaveBeenCalled()

  wrapper.unmount()
})

test('when given no routeKey returns the router route', async () => {
  const router = createRouter(routes, {
    initialUrl: '/parentB',
  })

  await router.start()

  const component = {
    template: 'foo',
    setup() {
      const route = useRoute()

      return { route }
    },
  }

  const wrapper = mount(component, {
    global: {
      plugins: [router],
    },
  })

  expect(wrapper.vm.route).toBe(router.route)
})

test('when given a routeKey that matches the current route returns the router route', async () => {
  const router = createRouter(routes, {
    initialUrl: '/parentB',
  })

  await router.start()

  const component = {
    template: 'foo',
    setup() {
      const route = useRoute('parentB')

      return { route }
    },
  }

  const wrapper = mount(component, {
    global: {
      plugins: [router],
    },
  })

  expect(wrapper.vm.route).toBe(router.route)
})

test('when given a routeKey that matches exactly the current route returns the router route', async () => {
  const router = createRouter(routes, {
    initialUrl: '/parentA/parentAParam/childA/childAParam',
  })

  await router.start()

  const component = {
    template: 'foo',
    setup() {
      const route = useRoute('parentA.childA')

      return { route }
    },
  }

  const wrapper = mount(component, {
    global: {
      plugins: [router],
    },
  })

  expect(wrapper.vm.route).toBe(router.route)
})

test('when given a routeKey that does not match the current route, throws UseRouteInvalidError', async () => {
  const router = createRouter(routes, {
    initialUrl: '/parentB',
  })

  await router.start()

  const component = {
    template: 'foo',
    setup() {
      const route = useRoute('parentC')

      return { route }
    },
  }

  const error = getError(() => {
    mount(component, {
      global: {
        plugins: [router],
      },
    })
  })

  expect(error).toBeInstanceOf(UseRouteInvalidError)
})

test('when given a routeKey that does not match exactly the current route, throws UseRouteInvalidError', async () => {
  const router = createRouter(routes, {
    initialUrl: '/parentA/parentAParam/childA/childAParam',
  })

  await router.start()

  const component = {
    template: 'foo',
    setup() {
      const route = useRoute('parentA', { exact: true })

      return { route }
    },
  }

  const error = getError(() => {
    mount(component, {
      global: {
        plugins: [router],
      },
    })
  })

  expect(error).toBeInstanceOf(UseRouteInvalidError)
})
