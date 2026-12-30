import { InjectionKey, watch } from 'vue'
import { createUseView } from '@/compositions/useView'
import { UseRouteInvalidError } from '@/errors/useRouteInvalidError'
import { IsRouteOptions, createIsRoute, RouteWithMatch } from '@/guards/routes'
import { Router } from '@/types/router'
import { RouterRoute } from '@/types/routerRoute'

type UseRouteFunction<TRoute extends RouterRoute> = {
  (): TRoute,
  <
    const TRouteName extends TRoute['name']
  >(routeName: TRouteName, options: IsRouteOptions & { exact: true }): TRoute & { name: TRouteName },
  <
    const TRouteName extends TRoute['name']
  >(routeName: TRouteName, options?: IsRouteOptions): RouteWithMatch<TRoute, TRouteName>,
}

export function createUseRoute<TRouter extends Router>(routerKey: InjectionKey<TRouter>): UseRouteFunction<Extract<TRouter['route'], { kind: 'route' }>>
export function createUseRoute(routerKey: InjectionKey<Router>): (routeName?: string, options?: IsRouteOptions) => RouterRoute {
  const useView = createUseView(routerKey)

  const isRoute = createIsRoute(routerKey)

  return (routeName?: string, options?: IsRouteOptions): RouterRoute => {
    const { route } = useView()

    function validateRoute(): void {
      if (route.kind !== 'route') {
        throw new UseRouteInvalidError('route', route.kind)
      }

      if (routeName === undefined) {
        return
      }

      const routeNameIsValid: boolean = isRoute(route, routeName, options)

      if (!routeNameIsValid) {
        throw new UseRouteInvalidError(routeName, route.name)
      }
    }

    watch([() => route.kind, () => route.matches], validateRoute, { immediate: true })

    return route
  }
}
