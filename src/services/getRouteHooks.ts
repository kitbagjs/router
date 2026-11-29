import { createResolvedHooks } from '@/services/createResolvedHooks'
import { ResolvedRoute } from '@/types/resolved'
import { Hooks } from '@/models/hooks'
import { getHooks } from '@/types/hooks'

export function getBeforeHooksFromRoutes(to: ResolvedRoute | null, from: ResolvedRoute | null): Hooks {
  const hooks = new Hooks()
  const toHooks = createResolvedHooks(getHooks(to))
  const fromHooks = createResolvedHooks(getHooks(from))

  hooks.redirects.push(...toHooks.redirects)
  hooks.onBeforeRouteEnter.push(...toHooks.onBeforeRouteEnter)
  hooks.onBeforeRouteUpdate.push(...toHooks.onBeforeRouteUpdate)
  hooks.onBeforeRouteLeave.push(...fromHooks.onBeforeRouteLeave)

  return hooks
}

export function getAfterHooksFromRoutes(to: ResolvedRoute | null, from: ResolvedRoute | null): Hooks {
  const hooks = new Hooks()
  const toHooks = createResolvedHooks(getHooks(to))
  const fromHooks = createResolvedHooks(getHooks(from))

  hooks.onAfterRouteEnter.push(...toHooks.onAfterRouteEnter)
  hooks.onAfterRouteUpdate.push(...toHooks.onAfterRouteUpdate)
  hooks.onAfterRouteLeave.push(...fromHooks.onAfterRouteLeave)

  return hooks
}
