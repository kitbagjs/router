import { createResolvedRoute as resolveRoute } from '@/services/createResolvedRoute'
import { getMatchForUrl as matchUrl } from '@/services/getMatchesForUrl'
import { ParamValues } from '@/types/params'
import { ResolvedRoute } from '@/types/resolved'
import { Route, Routes } from '@/types/route'
import { RouteAliasMatch } from '@/types/routeAlias'
import { RouterResolveOptions } from '@/types/routerResolve'
import { DEFAULT_STATUS } from '@/utilities/getRouterOptions'

type ResolveOptions = RouterResolveOptions & {
  alias?: RouteAliasMatch,
}

export function createResolvedRoute(route: Route, params: ParamValues = {}, options: ResolveOptions = {}): ReturnType<typeof resolveRoute> {
  return resolveRoute(route, params, { ...options, defaultStatus: DEFAULT_STATUS })
}

export function getMatchForUrl(routes: Routes, url: string): ResolvedRoute | undefined {
  return matchUrl(routes, url, { defaultStatus: DEFAULT_STATUS })
}
