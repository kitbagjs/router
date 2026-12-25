import { createResolvedRouteDefinition } from '@/services/createResolvedRouteDefinition'
import { updateUrl } from '@/services/urlParser'
import { createCanonicalUrl } from '@/services/createCanonicalUrl'
import { getStateValues } from '@/services/state'
import { ParamValues } from '@/types/params'
import { RouterResolveOptions } from '@/types/routerResolve'
import { ResolvedRouteInternal, ResolvedUrlRoute } from '@/types/resolved'
import { Route } from '@/types/route'
import { RouteAliasMatch } from '@/types/routeAlias'
import { UrlString } from '@/types/urlString'

type ResolvedUrlRouteInternal = ResolvedUrlRoute & ResolvedRouteInternal

type CreateResolvedRouteOptions = RouterResolveOptions & {
  defaultStatus: number,

  /**
   * The alias the route was matched through, which is what `href` is built from instead of the route's
   * own url.
   */
  alias?: RouteAliasMatch,
}

function getRouteHref(route: Route, params: ParamValues, options: CreateResolvedRouteOptions): UrlString {
  const { alias, query, hash } = options

  if (alias) {
    const url = alias.url.stringify(alias.params)

    return updateUrl(url, { query, hash })
  }

  const url = route.stringify(params)

  return updateUrl(url, { query, hash })
}

type ResolvedUrls = {
  canonical: UrlString,
  href: UrlString,
}

function getResolvedUrls(route: Route, params: ParamValues, options: CreateResolvedRouteOptions): ResolvedUrls {
  const href = getRouteHref(route, params, options)
  const canonical = createCanonicalUrl(href, {
    route,
    params,
    alias: options.alias,
  })

  return { canonical, href }
}

export function createResolvedRoute(route: Route, params: ParamValues, options: CreateResolvedRouteOptions): ResolvedUrlRouteInternal {
  const { state, defaultStatus } = options
  const { canonical, href } = getResolvedUrls(route, params, options)
  const definition = createResolvedRouteDefinition(route, { href, params })

  const resolved: ResolvedUrlRouteInternal = {
    ...definition,
    kind: 'route',
    status: defaultStatus,
    canonical,
    state: getStateValues(route.state, state),
    getTitle: () => definition.getRouteTitle(resolved),
  }

  return resolved
}
