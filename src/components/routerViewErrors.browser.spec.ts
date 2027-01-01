import { flushPromises, mount } from '@vue/test-utils'
import { expect, test, vi } from 'vitest'
import { h, onErrorCaptured, ref, Suspense } from 'vue'
import { createRoute, createRouter, RouterView } from '@/main'

test('a native error boundary can contain a props failure to one named view', async () => {
  const failure = new Error('sidebar failed')
  const route = createRoute({ name: 'home', path: '/' })
    .addView({ template: 'home' })
    .addView({ template: 'sidebar' }, {
      name: 'sidebar',
      props: () => {
        throw failure
      },
    })
  const router = createRouter([route], { initialUrl: '/' })
  const captured = vi.fn()
  const unhandled = vi.fn()
  const sidebar = {
    setup() {
      const failed = ref(false)

      onErrorCaptured((error) => {
        captured(error)
        failed.value = true
        return false
      })

      return () => {
        if (failed.value) {
          return h('p', 'unavailable')
        }

        return h(RouterView, { name: 'sidebar' })
      }
    },
  }

  await router.start()
  const wrapper = mount({
    render: () => [h(RouterView), h(sidebar)],
  }, { global: { plugins: [router], config: { errorHandler: unhandled } } })
  await flushPromises()

  expect(captured).toHaveBeenCalledExactlyOnceWith(failure)

  expect(wrapper.text()).toBe('homeunavailable')

  expect(unhandled).not.toHaveBeenCalled()
})

test('an async props failure on update reaches the parent once through native Suspense', async () => {
  const pending = Promise.withResolvers<Record<string, unknown>>()
  const failure = new Error('failed to update')
  const route = createRoute({ name: 'user', path: '/[id]' })
    .addView({ template: 'ready' }, {
      props: (route) => {
        if (route.params.id === '2') {
          return pending.promise
        }

        return {}
      },
    })
  const router = createRouter([route], { initialUrl: '/1' })
  const captured = vi.fn()
  const reported = vi.fn()
  router.onError(reported)
  await router.start()
  mount({
    setup() {
      onErrorCaptured((error) => {
        captured(error)
        return false
      })

      return () => h(Suspense, null, { default: () => h(RouterView) })
    },
  }, { global: { plugins: [router] } })

  await router.push('/2')
  pending.reject(failure)
  await flushPromises()

  expect(captured).toHaveBeenCalledExactlyOnceWith(failure)

  expect(reported).toHaveBeenCalledExactlyOnceWith(failure, expect.objectContaining({ source: 'props' }))
})
