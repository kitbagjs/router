import { flushPromises, mount } from '@vue/test-utils'
import { Component, defineAsyncComponent, defineComponent } from 'vue'
import { assert, afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { register } from 'view-transitions-mock'
import { createRoute } from '@/services/createRoute'
import { createExternalRoute } from '@/services/createExternalRoute'
import { createRejection } from '@/services/createRejection'
import { createRouter } from '@/services/createRouter'
import { createUseLink } from '@/compositions/useLink'
import { RouterPushOptions } from '@/types/routerPush'
import { NavigationBehavior } from '@/types/navigation'
import { payloadToScript } from '@/services/payload'

beforeEach(() => {
  vi.spyOn(console, 'info').mockImplementation(() => {})
  register({ forced: true })
})

afterEach(async () => {
  const transition = document.activeViewTransition
  transition?.skipTransition()
  await transition?.finished

  document.body.innerHTML = ''
})

function mountRouter(router: ReturnType<typeof createRouter>): ReturnType<typeof mount> {
  return mount({ template: '<RouterView />' }, { global: { plugins: [router] } })
}

describe('route commitment', () => {
  test('blocking navigation to an unmatched URL renders NotFound', async () => {
    const home = createRoute({ name: 'home', path: '/' }).addView({ template: '<div>Home</div>' })
    const notFound = createRejection({ name: 'NotFound', component: { template: '<div>Not found</div>' } })
    const router = createRouter([home], {
      initialUrl: '/',
      historyMode: 'memory',
      navigation: 'blocking',
      rejections: [notFound],
    })
    const wrapper = mountRouter(router)
    await router.start()

    await router.push('/missing')

    expect(wrapper.text()).toBe('Not found')
  })

  test.each(['https://kitbag.dev/', 'https://elsewhere.dev/'] as const)('blocking external navigation to %s completes without replacing or retitling the local page', async (destination) => {
    const title = vi.fn(() => 'Home')
    const home = createRoute({ name: 'home', path: '/' })
      .addView({ template: '<div>Home</div>' })
      .setTitle(title)
    const external = createExternalRoute({ name: 'external', host: 'https://kitbag.dev', path: '/' })
    const router = createRouter([home, external], {
      initialUrl: '/',
      historyMode: 'memory',
      navigation: 'blocking',
    })
    const wrapper = mountRouter(router)
    await router.start()
    const afterLeave = vi.fn()
    router.onAfterRouteLeave(afterLeave)

    await router.push(destination)

    expect(router.route.name).toBe('home')
    expect(wrapper.text()).toBe('Home')
    expect(afterLeave).toHaveBeenCalledOnce()
    expect(afterLeave.mock.calls[0][1].signal.aborted).toBe(false)
    expect(title).toHaveBeenCalledOnce()
  })

  test('progressive navigation commits while assets are loading', async () => {
    const loaded = Promise.withResolvers<string>()
    const home = createRoute({ name: 'home', path: '/' }).addView({ template: '<div>Home</div>' })
    const page = createRoute({ name: 'page', path: '/page' })
      .addView({ template: '<div>Page</div>' })
      .addLoader(() => loaded.promise)
    const router = createRouter([home, page], { initialUrl: '/', historyMode: 'memory' })
    const wrapper = mountRouter(router)
    await router.start()

    await router.push('page')

    expect(router.route.name).toBe('page')
    expect(wrapper.text()).toBe('Page')

    loaded.resolve('data')
    await flushPromises()
  })

  test('blocking navigation renders nested views together after every asset settles', async () => {
    const parentProps = Promise.withResolvers<{ label: string }>()
    const childProps = Promise.withResolvers<{ label: string }>()
    const sidebarProps = Promise.withResolvers<{ label: string }>()
    const loaded = Promise.withResolvers<string>()
    const imported = Promise.withResolvers<Component>()
    const onAfterEnter = vi.fn()
    const home = createRoute({ name: 'home', path: '/' }).addView({ template: '<div>Home</div>' })
    const parent = createRoute({ name: 'parent', path: '/parent', navigation: 'blocking' })
      .addView({
        props: ['label'],
        template: '<div>{{ label }}<RouterView /><RouterView name="sidebar" /></div>',
      }, { props: () => parentProps.promise })
      .addLoader(() => loaded.promise)
    const child = createRoute({ name: 'child', parent, path: '/child' })
      .addView(defineAsyncComponent(() => imported.promise), { props: () => childProps.promise })
      .addView({ props: ['label'], template: '<aside>{{ label }}</aside>' }, {
        name: 'sidebar',
        props: () => sidebarProps.promise,
      })
    const router = createRouter([home, child], { initialUrl: '/', historyMode: 'memory' })
    router.onAfterRouteEnter(onAfterEnter)
    const wrapper = mountRouter(router)
    await router.start()
    onAfterEnter.mockClear()

    const navigation = router.push('child')
    await flushPromises()
    expect(wrapper.text()).toBe('Home')

    parentProps.resolve({ label: 'Parent' })
    childProps.resolve({ label: 'Child' })
    sidebarProps.resolve({ label: 'Sidebar' })
    loaded.resolve('data')
    await flushPromises()

    expect(router.route.name).toBe('home')
    expect(wrapper.text()).toBe('Home')
    expect(onAfterEnter).not.toHaveBeenCalled()

    imported.resolve({ props: ['label'], template: '<div>{{ label }}</div>' })
    await navigation

    expect(router.route.name).toBe('child')
    expect(wrapper.text()).toBe('ParentChildSidebar')
    expect(onAfterEnter).toHaveBeenCalled()
  })

  test.each(['props', 'loaders', 'components'] as const)('waits for pending %s independently', async (asset) => {
    const loaded = Promise.withResolvers<void>()
    const view = { template: '<div>Page</div>' }
    const home = createRoute({ name: 'home', path: '/' })
    const page = createRoute({ name: 'page', path: '/page', navigation: 'blocking' })
      .addView(defineAsyncComponent(async () => {
        if (asset === 'components') {
          await loaded.promise
        }

        return view
      }), {
        props: async () => {
          if (asset === 'props') {
            await loaded.promise
          }

          return {}
        },
      })
      .addLoader(() => {
        return asset === 'loaders' ? loaded.promise : 'ready'
      })
    const router = createRouter([home, page], { initialUrl: '/', historyMode: 'memory' })
    await router.start()

    const navigation = router.push('page')
    await flushPromises()
    expect(router.route.name).toBe('home')

    loaded.resolve()
    await navigation
    expect(router.route.name).toBe('page')
  })

  test('parameter updates keep the current props and data until their replacements are ready', async () => {
    const loaded = Promise.withResolvers<string>()
    const props = vi.fn(async (route) => ({ value: await route.getData() }))
    const load = vi.fn((route) => {
      return route.params.id === '1' ? 'First' : loaded.promise
    })
    const page = createRoute({ name: 'page', path: '/[id]', navigation: 'blocking' })
      .addLoader(load)
      .addView({ props: ['value'], template: '<div>{{ value }}</div>' }, { props })
    const router = createRouter([page], { initialUrl: '/1', historyMode: 'memory' })
    const wrapper = mountRouter(router)
    await router.start()

    const navigation = router.push('page', { id: '2' })
    await flushPromises()

    assert(router.route.kind === 'route')

    expect(router.route.params.id).toBe('1')
    expect(wrapper.text()).toBe('First')

    loaded.resolve('Second')
    await navigation
    expect(wrapper.text()).toBe('Second')
    expect(load).toHaveBeenCalledTimes(2)
    expect(props).toHaveBeenCalledTimes(2)
  })

  test('a newer navigation abandons a blocked destination even if its loader never settles', async () => {
    const onAfterEnter = vi.fn()
    const home = createRoute({ name: 'home', path: '/' })
    const slow = createRoute({ name: 'slow', path: '/slow', navigation: 'blocking' })
      .addLoader(() => new Promise(() => {}))
    const next = createRoute({ name: 'next', path: '/next' })
    const router = createRouter([home, slow, next], { initialUrl: '/', historyMode: 'memory' })
    router.onAfterRouteEnter(onAfterEnter)
    await router.start()
    onAfterEnter.mockClear()

    const blocked = router.push('slow')
    await flushPromises()
    await router.push('next')
    await blocked

    expect(router.route.name).toBe('next')
    expect(onAfterEnter).toHaveBeenCalledTimes(1)
    expect(onAfterEnter).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'next' }),
      expect.objectContaining({ from: expect.objectContaining({ name: 'home' }) }),
    )
  })

  test.each(['push', 'replace'] as const)('a superseded blocking %s leaves the current history entry intact', async (method) => {
    const started = Promise.withResolvers<void>()
    const home = createRoute({ name: 'home', path: '/' })
    const slow = createRoute({ name: 'slow', path: '/slow', navigation: 'blocking' })
      .addLoader(() => {
        started.resolve()
        return new Promise(() => {})
      })
    const blocked = createRoute({ name: 'blocked', path: '/blocked' })
      .onBeforeRouteEnter((_to, { abort }) => abort())
    const router = createRouter([home, slow, blocked], { initialUrl: '/', historyMode: 'browser' })

    await router.start()

    const { state, length } = window.history
    const pending = router[method]('/slow')

    await started.promise
    await router.push('/blocked')
    await pending

    expect(router.route.href).toBe('/')
    expect(window.location.pathname).toBe('/')
    expect(window.history.state).toEqual(state)
    expect(window.history.length).toBe(length)

    router.stop()
  })

  test('stopping the router releases a blocked navigation', async () => {
    const home = createRoute({ name: 'home', path: '/' })
    const page = createRoute({ name: 'page', path: '/page', navigation: 'blocking' })
      .addLoader(() => new Promise(() => {}))
    const router = createRouter([home, page], { initialUrl: '/', historyMode: 'memory' })
    await router.start()

    const navigation = router.push('page')
    await flushPromises()
    router.stop()
    await navigation

    expect(router.route.name).toBe('home')
  })
})

describe('configuration precedence', () => {
  type Configuration = {
    name: string,
    router?: NavigationBehavior,
    parent?: NavigationBehavior,
    route?: NavigationBehavior,
    navigation?: NavigationBehavior,
    expected: NavigationBehavior,
  }

  test.each<Configuration>([
    { name: 'router default', router: 'blocking', expected: 'blocking' },
    { name: 'parent inheritance', parent: 'blocking', expected: 'blocking' },
    { name: 'route overrides router', router: 'progressive', route: 'blocking', expected: 'blocking' },
    { name: 'child overrides parent', parent: 'blocking', route: 'progressive', expected: 'progressive' },
    { name: 'navigation overrides route', route: 'blocking', navigation: 'progressive', expected: 'progressive' },
    { name: 'navigation enables blocking', route: 'progressive', navigation: 'blocking', expected: 'blocking' },
  ])('$name', async (configuration) => {
    const loaded = Promise.withResolvers<void>()
    const home = createRoute({ name: 'home', path: '/' })
    const parent = createRoute({ path: '/parent', navigation: configuration.parent })
    const page = createRoute({ name: 'page', parent, path: '/page', navigation: configuration.route })
      .addLoader(() => loaded.promise)
    const router = createRouter([home, page], {
      initialUrl: '/',
      historyMode: 'memory',
      navigation: configuration.router,
    })
    await router.start()

    const navigation = router.push('page', {}, { navigation: configuration.navigation })
    await flushPromises()

    expect(router.route.name).toBe(configuration.expected === 'blocking' ? 'home' : 'page')

    loaded.resolve()
    await navigation
    expect(router.route.name).toBe('page')
  })

  test.each(['url', 'resolved', 'replace'] as const)('%s navigation preserves its override', async (source) => {
    const loaded = Promise.withResolvers<void>()
    const home = createRoute({ name: 'home', path: '/' })
    const page = createRoute({ name: 'page', path: '/page' }).addLoader(() => loaded.promise)
    const router = createRouter([home, page], { initialUrl: '/', historyMode: 'memory' })
    await router.start()
    const options: RouterPushOptions = { navigation: 'blocking' }
    const navigate = {
      url: () => router.push('/page', options),
      resolved: () => router.push(router.resolve('page'), options),
      replace: () => router.replace('page', {}, options),
    }
    const navigation = navigate[source]()
    await flushPromises()

    expect(router.route.name).toBe('home')
    loaded.resolve()
    await navigation
    expect(router.route.name).toBe('page')
  })
})

describe('links', () => {
  test('a blocking link waits for prefetched work without loading it again', async () => {
    const loaded = Promise.withResolvers<void>()
    const load = vi.fn(() => loaded.promise)
    const home = createRoute({ name: 'home', path: '/' }).addView({
      template: '<RouterLink to="/page" navigation="blocking" prefetch="eager">Page</RouterLink>',
    })
    const page = createRoute({ name: 'page', path: '/page' }).addLoader(load)
    const router = createRouter([home, page], { initialUrl: '/', historyMode: 'memory' })
    const wrapper = mountRouter(router)
    await router.start()
    await flushPromises()
    expect(load).toHaveBeenCalledTimes(1)
    expect(wrapper.find('a').attributes('navigation')).toBeUndefined()

    await wrapper.find('a').trigger('click')
    await flushPromises()
    expect(router.route.name).toBe('home')

    loaded.resolve()
    await flushPromises()
    expect(router.route.name).toBe('page')
    expect(load).toHaveBeenCalledTimes(1)
  })

  test('useLink push options override its configured navigation behavior', async () => {
    const loaded = Promise.withResolvers<void>()
    const home = createRoute({ name: 'home', path: '/' })
    const page = createRoute({ name: 'page', path: '/page' }).addLoader(() => loaded.promise)
    const router = createRouter([home, page], { initialUrl: '/', historyMode: 'memory' })
    const useLink = createUseLink(router.key)
    await router.start()
    const wrapper = mount(defineComponent({
      setup() {
        const { push } = useLink('/page', { navigation: 'blocking' })

        return { push }
      },
      template: '<div />',
    }), { global: { plugins: [router] } })

    await wrapper.vm.push({ navigation: 'progressive' })
    expect(router.route.name).toBe('page')

    loaded.resolve()
    await flushPromises()
  })
})

describe('view transitions', () => {
  test.each(['progressive', 'blocking'] as const)('%s navigation prepares assets before starting the transition', async (navigationBehavior) => {
    const loaded = Promise.withResolvers<string>()
    const load = vi.fn(() => loaded.promise)
    const props = vi.fn(() => ({ label: 'Page' }))
    const home = createRoute({ name: 'home', path: '/' }).addView({ template: '<div>Home</div>' })
    const page = createRoute({ name: 'page', path: '/page' })
      .addView({ props: ['label'], template: '<div>{{ label }}</div>' }, { props })
      .addLoader(load)
    const router = createRouter([home, page], {
      initialUrl: '/',
      historyMode: 'memory',
      navigation: navigationBehavior,
      viewTransition: true,
    })
    const wrapper = mountRouter(router)
    await router.start()
    const startTransition = vi.spyOn(document, 'startViewTransition')

    const navigation = router.push('page')
    await flushPromises()
    expect(wrapper.text()).toBe('Home')
    expect(startTransition).not.toHaveBeenCalled()

    loaded.resolve('data')
    await navigation
    expect(wrapper.text()).toBe('Page')
    expect(startTransition).toHaveBeenCalledTimes(1)
    expect(load).toHaveBeenCalledTimes(1)
    expect(props).toHaveBeenCalledTimes(1)
  })
})

describe('initial navigation', () => {
  test('server rendering can wait for blocking initial navigation', async () => {
    const loaded = Promise.withResolvers<string>()
    const page = createRoute({ name: 'page', path: '/' }).addLoader(() => loaded.promise)
    const router = createRouter([page], { initialUrl: '/', ssr: true, navigation: 'blocking' })
    const rendering = router.render()
    await flushPromises()
    expect(router.started.value).toBe(false)

    loaded.resolve('server data')
    const response = await rendering
    expect(response.status).toBe(200)
    expect(router.route.name).toBe('page')
    expect(response).toMatchObject({ kind: 'success', payload: expect.stringContaining('server data') })
  })

  test('hydration still adopts the server result synchronously with blocking configured', async () => {
    document.body.innerHTML = payloadToScript({ kind: 'success', url: '/', values: [] })
    const page = createRoute({ name: 'page', path: '/' })
    const router = createRouter([page], { initialUrl: '/', navigation: 'blocking' })

    const started = router.start()
    expect(router.started.value).toBe(true)
    expect(router.route.name).toBe('page')
    await started
  })
})
