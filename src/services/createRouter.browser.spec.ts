import { flushPromises, mount } from '@vue/test-utils'
import { assert, describe, expect, test, vi } from 'vitest'
import { createRoute } from '@/services/createRoute'
import { createRouter } from '@/services/createRouter'
import { component } from '@/utilities/testHelpers'
import { createRejection } from './createRejection'
import echo from '@/components/echo'
import { getHooks } from '@/types/hooks'
import { asUrlString } from '@/types/urlString'

test.each(['startup', 'started'] as const)('unmounting the app releases router resources during %s', async (lifecycle) => {
  const route = createRoute({ name: 'home', path: '/' })
  const router = createRouter([route], { initialUrl: '/' })
  const wrapper = mount(component, {
    global: {
      plugins: [router],
    },
  })

  const starting = router.start()

  if (lifecycle === 'started') {
    await starting
  }

  expect(getHooks(route)[0].onHookAdded.size).toBe(1)
  wrapper.unmount()
  await starting

  expect(getHooks(route)[0].onHookAdded.size).toBe(0)
  expect(router.started.value).toBe(lifecycle === 'started')
})

test('after enter and update hooks see the committed destination route', async () => {
  const route = createRoute({ name: 'destination', path: '/destination/[value]' }).addView(echo, { props: (route) => ({ value: route.params.value }) })
  const router = createRouter([route], { initialUrl: '/', historyMode: 'memory' })
  await router.start()

  const afterEnter = vi.fn((to) => {
    expect(router.route.href).toBe(to.href)

    assert(router.route.kind === 'route')

    expect(router.route.params.value).toBe('first')
  })
  const afterUpdate = vi.fn((to) => {
    expect(router.route.href).toBe(to.href)

    assert(router.route.kind === 'route')

    expect(router.route.params.value).toBe('second')
  })
  router.onAfterRouteEnter(afterEnter)
  router.onAfterRouteUpdate(afterUpdate)

  await router.push('destination', { value: 'first' })
  await router.push('destination', { value: 'second' })

  expect(afterEnter).toHaveBeenCalledOnce()
  expect(afterUpdate).toHaveBeenCalledOnce()
})

test('Router is automatically started when installed', async () => {
  const route = createRoute({
    name: 'root',
    path: '/',
  })
    .addView(component)

  const router = createRouter([route], {
    initialUrl: '/',
  })

  const root = {
    template: '<RouterView/>',
  }

  expect(router.route.name).toBe('root')
  expect(router.started.value).toBe(false)

  mount(root, {
    global: {
      plugins: [router],
    },
  })

  await router.start()

  expect(router.route.name).toBe('root')
})

describe('options.rejections', () => {
  test('given a rejection, adds the rejection to the router', async () => {
    const route = createRoute({
      name: 'root',
      path: '/',
    })
      .addView(component)

    const customRejection = createRejection({
      name: 'CustomRejection',

      status: 404,
      component: { template: '<div>This is a custom rejection</div>' },
    })

    const router = createRouter([route], {
      initialUrl: '/',
      rejections: [customRejection],
    })

    const root = {
      template: '<RouterView/>',
    }

    const wrapper = mount(root, {
      global: {
        plugins: [router],
      },
    })

    await router.start()

    expect(router.route.name).toBe('root')

    router.reject('CustomRejection')

    await flushPromises()

    expect(router.route.name).toBe('CustomRejection')
    expect(window.location.pathname).toBe('/')

    expect(wrapper.html()).toBe('<div>This is a custom rejection</div>')
  })
})

test('given child has hoist, keeps parent context and components without parent url', async () => {
  const parent = createRoute({
    name: 'parent',
    path: '/parent',
  })
    .addView({ template: '<div class="parent"><RouterView/></div>' })

  const child = createRoute({
    name: 'child',
    parent,
    hoist: true,
    path: '/child/[?child]',
  })
    .addView({ template: '<i class="child" />' })

  const router = createRouter([child], { initialUrl: '/' })

  const root = {
    template: '<RouterView/>',
  }

  const wrapper = mount(root, {
    global: {
      plugins: [router],
    },
  })

  await router.start()

  await router.push('child', { child: '42' })

  expect(router.route).toMatchObject(expect.objectContaining({
    name: 'child',
    href: '/child/42',
  }))

  expect(wrapper.html()).toBe('<div class="parent"><i class="child"></i></div>')
})

test('hash mode pushes a url on its own host into the hash', async () => {
  window.history.replaceState(null, '', '/app#/foo')
  const foo = createRoute({ name: 'foo', path: '/foo' })
  const bar = createRoute({ name: 'bar', path: '/bar' })
  const router = createRouter([foo, bar], { historyMode: 'hash' })
  await router.start()

  await router.push(asUrlString(`${window.location.origin}/bar`))

  expect(router.route.name).toBe('bar')
  expect(window.location.hash).toBe('#/bar')
})

test('hash mode starts at an absolute initial url', async () => {
  window.history.replaceState(null, '', '/app')
  const foo = createRoute({ name: 'foo', path: '/foo' })
  const router = createRouter([foo], { historyMode: 'hash', initialUrl: `${window.location.origin}/foo` })

  await router.start()

  expect(router.route.name).toBe('foo')
  expect(window.location.hash).toBe('#/foo')
})
