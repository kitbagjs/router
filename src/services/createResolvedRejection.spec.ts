import { expect, test, vi } from 'vitest'
import { createRejection } from '@/services/createRejection'
import { createResolvedRejection } from '@/services/createResolvedRejection'
import { createRoute } from '@/services/createRoute'
import { createRouter } from '@/services/createRouter'
import { isRejection } from '@/types/rejection'
import { isResolvedRejection } from '@/types/resolved'
import { component } from '@/utilities/testHelpers'

test('distinguishes rejection definitions from resolved rejections', () => {
  const rejection = createRejection({ name: 'Locked' })
  const resolved = createResolvedRejection(rejection, { href: '/', defaultRejectionStatus: 200 })

  expect(isRejection(rejection)).toBe(true)

  expect(isRejection(resolved)).toBe(false)

  expect(isResolvedRejection(rejection)).toBe(false)

  expect(isResolvedRejection(resolved)).toBe(true)
})

test('preserves the canonical URL when an alias is rejected more than once', async () => {
  const user = createRoute({ name: 'user', path: '/users/[id]' }).addView(component)
    .addAlias({ path: '/members/[id]' })
  const href = '/members/42?tab=settings#profile'
  const canonical = '/users/42?tab=settings#profile'
  const router = createRouter([user], { initialUrl: href, historyMode: 'memory' })

  user.onBeforeRouteEnter((_to, { reject }) => reject('NotFound'))

  await router.start()

  expect(router.route).toMatchObject({ kind: 'rejection', href, canonical })

  await router.reject('NotFound')

  expect(router.route).toMatchObject({ kind: 'rejection', href, canonical })

  router.stop()
})

test('uses the rejected URL without stringifying the rejection', () => {
  const rejection = createRejection({ name: 'Locked' })
  const stringify = vi.spyOn(rejection, 'stringify')
  const href = '/account?tab=settings#profile'

  const resolved = createResolvedRejection(rejection, { href, defaultRejectionStatus: 200 })

  expect(stringify).not.toHaveBeenCalled()

  expect(resolved).toMatchObject({ href, canonical: href, hash: '#profile' })

  expect(resolved.query.get('tab')).toBe('settings')
})
