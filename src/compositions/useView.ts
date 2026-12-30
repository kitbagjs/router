import { inject, InjectionKey, provide, watch } from 'vue'
import { createUseRouter } from '@/compositions/useRouter'
import { createUseRouterNavigation } from '@/compositions/useRouterNavigation'
import { createRouterKeyStore } from '@/services/createRouterKeyStore'
import { createRouterRoute } from '@/services/createRouterRoute'
import { getRouteData } from '@/services/getRouteData'
import { RouterNavigation } from '@/services/createRouterNavigation'
import { Router } from '@/types/router'
import { RouterRoute } from '@/types/routerRoute'

type ViewContext = {
  route: RouterRoute,
  navigation: RouterNavigation['active'],
}

const getViewContextKey = createRouterKeyStore<ViewContext>()

export function createUseView(routerKey: InjectionKey<Router>): () => ViewContext {
  const key = getViewContextKey(routerKey)
  const useRouter = createUseRouter(routerKey)
  const useRouterNavigation = createUseRouterNavigation(routerKey)

  return () => {
    const view = inject(key, null)

    if (view) {
      return view
    }

    const router = useRouter()
    const routerNavigation = useRouterNavigation()

    return { route: router.route, navigation: routerNavigation.active }
  }
}

export function provideViewRoute(routerKey: InjectionKey<Router>, navigation: RouterNavigation['active']): void {
  const router = createUseRouter(routerKey)()
  const initial = navigation.value

  if (!initial?.route) {
    return
  }

  const route = createRouterRoute({
    routerKey,
    route: initial.route,
    push: router.push,
    getRouteData: (current) => {
      if (!navigation.value) {
        return {}
      }

      return getRouteData(navigation.value.store, current)
    },
  })

  provide(getViewContextKey(routerKey), { route, navigation })

  watch(navigation, (current) => {
    if (current?.route) {
      route.updateRoute(current.route)
    }
  }, { flush: 'sync' })
}
