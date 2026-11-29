import { InjectionKey, onActivated, onDeactivated, onUnmounted } from 'vue'
import { createUseRouterDepth } from '@/compositions/useRouterDepth'
import { createUseRouterHooks } from '@/compositions/useRouterHooks'
import { AddBeforeUpdateHook, AddBeforeLeaveHook, AddAfterUpdateHook, AddAfterLeaveHook, ComponentHookRegistrationOptions, HookRemove } from '@/types/hooks'
import { Router, RouterRejections, RouterRoutes } from '@/types/router'
import { RouterDestinations } from '@/types/routerDestinations'

type ComponentHookRoute<TRouter extends Router> = RouterDestinations<RouterRoutes<TRouter>, RouterRejections<TRouter>>[number]

export type ComponentHooks<TRouter extends Router> = {
  onBeforeRouteLeave: AddBeforeLeaveHook<RouterRoutes<TRouter>, RouterRejections<TRouter>, ComponentHookRoute<TRouter>, ComponentHookRoute<TRouter>>,
  onBeforeRouteUpdate: AddBeforeUpdateHook<RouterRoutes<TRouter>, RouterRejections<TRouter>, ComponentHookRoute<TRouter>, ComponentHookRoute<TRouter>>,
  onAfterRouteLeave: AddAfterLeaveHook<RouterRoutes<TRouter>, RouterRejections<TRouter>, ComponentHookRoute<TRouter>, ComponentHookRoute<TRouter>>,
  onAfterRouteUpdate: AddAfterUpdateHook<RouterRoutes<TRouter>, RouterRejections<TRouter>, ComponentHookRoute<TRouter>, ComponentHookRoute<TRouter>>,
}

export function createComponentHooks<TRouter extends Router>(routerKey: InjectionKey<TRouter>): ComponentHooks<TRouter>
export function createComponentHooks(routerKey: symbol): ComponentHooks<Router> {
  const useRouterDepth = createUseRouterDepth(routerKey)
  const useRouterHooks = createUseRouterHooks(routerKey)

  function addHook(registration: ComponentHookRegistrationOptions): HookRemove {
    const depth = useRouterDepth()
    const hooks = useRouterHooks()
    let active = true

    onDeactivated(() => {
      active = false
    })

    onActivated(() => {
      active = true
    })

    const remove = hooks.addComponentHook({ ...registration, depth: depth - 1, isActive: () => active })

    onUnmounted(remove)

    return remove
  }

  return {
    onBeforeRouteLeave: (hook, options) => addHook({ ...options, lifecycle: 'onBeforeRouteLeave', hook }),
    onBeforeRouteUpdate: (hook, options) => addHook({ ...options, lifecycle: 'onBeforeRouteUpdate', hook }),
    onAfterRouteLeave: (hook, options) => addHook({ ...options, lifecycle: 'onAfterRouteLeave', hook }),
    onAfterRouteUpdate: (hook, options) => addHook({ ...options, lifecycle: 'onAfterRouteUpdate', hook }),
  }
}
