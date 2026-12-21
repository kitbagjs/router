import { ResolvedRoute } from '@/types/resolved'
import { RouterPushOptions } from '@/types/routerPush'
import { isPropertyKey } from '@/utilities/guards'

type SingleParamUpdate = [name: PropertyKey, value: unknown, options?: RouterPushOptions]

type ParamsUpdate = [params: Partial<ResolvedRoute['params']>, options?: RouterPushOptions]

type RouteUpdateArgs = SingleParamUpdate | ParamsUpdate

export type RouteUpdateInternal = (...args: RouteUpdateArgs) => Promise<void>

export function isSingleParamUpdate(args: RouteUpdateArgs): args is SingleParamUpdate {
  return isPropertyKey(args[0])
}

export type RouteUpdate<TRoute extends ResolvedRoute = ResolvedRoute> = ResolvedRoute extends TRoute ? {
  (paramName: string, paramValue: unknown, options?: RouterPushOptions): Promise<void>,
  (params: Partial<TRoute['params']>, options?: RouterPushOptions): Promise<void>,
} : {
  <TParamName extends keyof TRoute['params']>(paramName: TParamName, paramValue: TRoute['params'][TParamName], options?: RouterPushOptions): Promise<void>,
  (params: Partial<TRoute['params']>, options?: RouterPushOptions): Promise<void>,
}
