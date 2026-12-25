import { UpdateWithoutRouteError } from '@/errors/updateWithoutRouteError'
import { ResolvedRoute } from '@/types/resolved'
import { isSingleParamUpdate, RouteUpdateInternal } from '@/types/routeUpdate'
import { RouterPush } from '@/types/routerPush'

export function createRouteUpdate(getRoute: () => ResolvedRoute | null, push: RouterPush): RouteUpdateInternal {
  const update: RouteUpdateInternal = (...args) => {
    if (isSingleParamUpdate(args)) {
      const [name, value, options] = args

      return update({ [name]: value }, options)
    }

    const to = getRoute()

    if (!to) {
      throw new UpdateWithoutRouteError()
    }

    const [params, options] = args

    if (to.kind === 'rejection') {
      return push(to.href, options)
    }

    return push(to.name, { ...to.params, ...params }, options)
  }

  return update
}
