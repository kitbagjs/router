import { InjectionKey, watch } from 'vue'
import { createUseView } from '@/compositions/useView'
import { UseRejectionInvalidError } from '@/errors/useRejectionInvalidError'
import { createIsRejection } from '@/guards/routes'
import { Router } from '@/types/router'
import { RouterRoute } from '@/types/routerRoute'

type UseRejectionFunction<TRoute extends RouterRoute> = {
  (): TRoute,
  <const TName extends TRoute['name']>(routeName: TName): TRoute & { name: TName },
}

export function createUseRejection<TRouter extends Router>(routerKey: InjectionKey<TRouter>): UseRejectionFunction<Extract<TRouter['route'], { kind: 'rejection' }>>
export function createUseRejection(routerKey: InjectionKey<Router>): (routeName?: string) => RouterRoute {
  const useView = createUseView(routerKey)

  const isRejection = createIsRejection(routerKey)

  return (routeName?: string): RouterRoute => {
    const { route } = useView()

    function validateRejection(): void {
      if (!isRejection(route)) {
        throw new UseRejectionInvalidError('rejection', route.kind)
      }

      if (routeName === undefined) {
        return
      }

      const routeNameIsValid: boolean = isRejection(route, routeName)

      if (!routeNameIsValid) {
        throw new UseRejectionInvalidError(routeName, route.name)
      }
    }

    watch([() => route.kind, () => route.name], validateRejection, { immediate: true })

    return route
  }
}
