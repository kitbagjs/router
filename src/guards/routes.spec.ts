import { expect, test } from 'vitest'
import { createRejection, createRoute, createRouter, createRouterAssets, isRejection } from '@/main'
import { createResolvedRejection } from '@/services/createResolvedRejection'

test('checks the current route by kind and exact rejection name', () => {
  const home = createRoute({ name: 'home', path: '/' })

  const locked = createRejection({ name: 'Locked' })

  const router = createRouter([home], { initialUrl: '/missing', rejections: [locked] })

  const assets = createRouterAssets(router)

  expect(assets.isRejection(router.route)).toBe(true)

  expect(assets.isRejection(router.route, 'NotFound')).toBe(true)

  expect(assets.isRejection(router.route, 'Locked')).toBe(false)

  const ordinary = createRouter([home], { initialUrl: '/' })

  expect(createRouterAssets(ordinary).isRejection(ordinary.route)).toBe(false)

  expect(isRejection(ordinary.resolve('home'))).toBe(false)
})

test('matches resolved rejections but not definitions or lookalikes', () => {
  const rejection = createRejection({ name: 'Locked' })

  const resolved = createResolvedRejection(rejection, { href: '/', defaultRejectionStatus: 403 })

  expect(isRejection(resolved)).toBe(true)

  expect(isRejection(resolved, 'Locked')).toBe(true)

  expect(isRejection(resolved, 'NotFound')).toBe(false)

  expect(isRejection(rejection)).toBe(false)

  expect(isRejection({ kind: 'rejection', name: 'Locked' })).toBe(false)
})
