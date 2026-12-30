import { mount, flushPromises } from '@vue/test-utils'
import { onActivated, onDeactivated, watch } from 'vue'
import { expect, test, vi } from 'vitest'
import { createHook, createParam, createRoute, createRouter, onBeforeRouteLeave, RouterView, useLoader, useParam, useQueryValue, useRoute, useRouter, withParams } from '@/main'

const slot = '<KeepAlive><component :is="params.component" /></KeepAlive>'

test('native KeepAlive retains the last matching route and reuses the view on return', async () => {
  const errorHandler = vi.fn()
  const activated = vi.fn()
  const deactivated = vi.fn()
  const seen: string[] = []

  const setup = vi.fn(() => {
    const route = useRoute('user')
    const router = useRouter()

    onActivated(() => activated(route.params.id))

    onDeactivated(() => deactivated(route.href, router.route.href))

    watch(() => route.href, (href) => seen.push(href), { immediate: true, flush: 'sync' })

    return { route }
  })

  const user = createRoute({ name: 'user', path: '/users/[id]' }).addView({ template: 'User {{ route.params.id }}', setup })
  const about = createRoute({ name: 'about', path: '/about' }).addView({ template: 'About' })
  const router = createRouter([user, about], { initialUrl: '/users/1' })
  const wrapper = mount(RouterView, { slots: { default: slot }, global: { plugins: [router], config: { errorHandler } } })

  await router.start()

  expect(wrapper.text()).toBe('User 1')

  await router.push('/users/2?tab=b')

  expect(wrapper.text()).toBe('User 2')

  await router.push('/about')

  expect(wrapper.text()).toBe('About')

  expect(deactivated).toHaveBeenCalledWith('/users/2?tab=b', '/about')

  await router.push('/users/3')

  expect(wrapper.text()).toBe('User 3')

  expect(setup).toHaveBeenCalledOnce()

  expect(activated.mock.calls).toEqual([['1'], ['3']])

  expect(seen).toEqual(['/users/1', '/users/2?tab=b', '/users/3'])

  expect(errorHandler).not.toHaveBeenCalled()

  wrapper.unmount()
})

test('a cached parent retains its child and follows child navigation when active', async () => {
  const errorHandler = vi.fn()
  const parentSetup = vi.fn(() => ({ route: useRoute('parent') }))

  const parent = createRoute({ name: 'parent', path: '/parent' }).addView({
    components: { RouterView },
    template: '<div>{{ route.name }}:<RouterView /></div>',
    setup: parentSetup,
  })
  const child = createRoute({ name: 'child', parent, path: '/child' }).addView({ template: 'Child' })
  const other = createRoute({ name: 'other', parent, path: '/other' }).addView({ template: 'Other' })
  const home = createRoute({ name: 'home', path: '/' }).addView({ template: 'Home' })
  const router = createRouter([parent, child, other, home], { initialUrl: '/parent/child' })
  const wrapper = mount(RouterView, { slots: { default: slot }, global: { plugins: [router], config: { errorHandler } } })

  await router.start()
  await flushPromises()

  expect(wrapper.text()).toBe('child:Child')

  await router.push('/parent/other')

  expect(wrapper.text()).toBe('other:Other')

  await router.push('/')

  expect(wrapper.text()).toBe('Home')

  await router.push('/parent/child')

  expect(wrapper.text()).toBe('child:Child')

  expect(parentSetup).toHaveBeenCalledOnce()

  expect(errorHandler).not.toHaveBeenCalled()

  wrapper.unmount()
})

test('distinct cached keys retain distinct params', async () => {
  const id = createParam(Number)
  const readers: (() => unknown)[] = []

  const user = createRoute({ name: 'user', path: withParams('/u/[id]', { id }) })
    .addLoader((route) => route.params.id)
    .addView({
      template: 'User',
      setup() {
        const route = useRoute('user')
        const loader = useLoader(route.loaders.default)
        const { value: userId } = useParam(id)
        const { value: tab } = useQueryValue('tab')

        readers.push(() => [route.href, userId.value, tab.value, loader.data.value])
      },
    })

  const router = createRouter([user], { initialUrl: '/u/1?tab=a' })
  const wrapper = mount(RouterView, {
    global: { plugins: [router] },
    slots: { default: '<KeepAlive><component :is="params.component" :key="params.route.href" /></KeepAlive>' },
  })

  await router.start()
  await flushPromises()
  await router.push('/u/2?tab=b')
  await flushPromises()

  const expected = [['/u/1?tab=a', 1, 'a', 1], ['/u/2?tab=b', 2, 'b', 2]]

  expect(readers.map((read) => read())).toEqual(expected)

  await router.push('/u/1?tab=a')
  await flushPromises()

  expect(readers.map((read) => read())).toEqual(expected)

  wrapper.unmount()
})

test('a cached view does not receive another view’s leave hook', async () => {
  const leave = vi.fn()

  const home = createRoute({ name: 'home', path: '/' }).addView({
    template: 'Home',
    setup() {
      onBeforeRouteLeave(leave)
    },
  })
  const about = createRoute({ name: 'about', path: '/about' }).addView({ template: 'About' })
  const router = createRouter([home, about], { initialUrl: '/' })
  const wrapper = mount(RouterView, {
    global: { plugins: [router] },
    slots: { default: slot },
  })

  await router.start()
  await router.push('/about')

  expect(leave).toHaveBeenCalledOnce()

  await router.push('/')

  expect(leave).toHaveBeenCalledOnce()

  await router.push('/about')

  expect(leave).toHaveBeenCalledTimes(2)

  wrapper.unmount()
})

test('reactivating a cached view keeps hook order and respects permanent removals', async () => {
  const calls: string[] = []
  const controller = new AbortController()
  let removeHook: (() => void) | undefined

  function record(name: string): () => void {
    return () => {
      calls.push(name)
    }
  }

  const reusable = createHook({ hook: record('first') })

  const home = createRoute({ name: 'home', path: '/' }).addView({
    template: 'Home',
    setup() {
      onBeforeRouteLeave(reusable)
      onBeforeRouteLeave((_to, { remove }) => {
        calls.push('once')
        remove()
      })
      removeHook = onBeforeRouteLeave(record('removed'))
      onBeforeRouteLeave(record('aborted'), { signal: controller.signal })
      onBeforeRouteLeave(record('last'))
    },
  })
  const about = createRoute({ name: 'about', path: '/about' }).addView({ template: 'About' })
  const router = createRouter([home, about], { initialUrl: '/' })
  const wrapper = mount(RouterView, { global: { plugins: [router] }, slots: { default: slot } })

  await router.start()
  await router.push('/about')

  expect(calls).toEqual(['first', 'once', 'removed', 'aborted', 'last'])

  calls.length = 0
  removeHook?.()
  controller.abort()
  await router.push('/')
  await router.push('/about')

  expect(calls).toEqual(['first', 'last'])

  wrapper.unmount()
})
