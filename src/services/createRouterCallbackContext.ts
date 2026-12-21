import { ContextAbortError } from '@/errors/contextAbortError'
import { createRouteUpdate } from '@/services/createRouteUpdate'
import { ContextPushError } from '@/errors/contextPushError'
import { ContextRejectionError } from '@/errors/contextRejectionError'
import { RouterPush, RouterPushOptions } from '@/types/routerPush'
import { RouterReject } from '@/types/routerReject'
import { RouterReplace } from '@/types/routerReplace'
import { isUrlString } from '@/types/urlString'
import { Routes } from '@/types/route'
import { Rejections } from '@/types/rejection'
import { RouteUpdate } from '@/types/routeUpdate'
import { ResolvedRoute } from '@/types/resolved'

/**
 * A function that can be called to abort a routing operation.
 */
export type CallbackContextAbort = () => void

type RouterCallbackContext<
  TRoutes extends Routes = Routes,
  TRejections extends Rejections = Rejections
> = {
  reject: RouterReject<TRejections>,
  push: RouterPush<TRoutes>,
  replace: RouterReplace<TRoutes>,
  update: RouteUpdate<ResolvedRoute<TRoutes[number]>>,
  abort: CallbackContextAbort,
}

export function createRouterCallbackContext<
  TRoutes extends Routes,
  TRejections extends Rejections
>({ to }: { to: ResolvedRoute | null }): RouterCallbackContext<TRoutes, TRejections>

export function createRouterCallbackContext({ to }: { to: ResolvedRoute | null }): RouterCallbackContext {
  const reject: RouterCallbackContext['reject'] = (name) => {
    throw new ContextRejectionError(name)
  }

  const push: RouterCallbackContext['push'] = (...parameters: any[]) => {
    throw new ContextPushError(parameters)
  }

  const replace: RouterCallbackContext['replace'] = (source: any, paramsOrOptions?: any, maybeOptions?: any) => {
    if (isUrlString(source)) {
      const options: RouterPushOptions = paramsOrOptions ?? {}
      throw new ContextPushError([source, { ...options, replace: true }])
    }

    const params = paramsOrOptions
    const options: RouterPushOptions = maybeOptions ?? {}
    throw new ContextPushError([source, params, { ...options, replace: true }])
  }

  const update = createRouteUpdate(() => to, push)

  const abort: CallbackContextAbort = () => {
    throw new ContextAbortError()
  }

  return { reject, push, replace, update, abort }
}
