import { getMatchedLoaders } from '@/services/getMatchedLoaders'
import { parseUrl, updateUrl } from '@/services/urlParser'
import { createCanonicalUrl } from '@/services/createCanonicalUrl'
import { createResolvedRouteQuery } from '@/services/createResolvedRouteQuery'
import { getStateValues } from '@/services/state'
import { ParamValues } from '@/types/params'
import { RouterResolveOptions } from '@/types/routerResolve'
import { IS_RESOLVED_ROUTE_SYMBOL, ResolvedRoute, ResolvedRouteInternal } from '@/types/resolved'
import { isRoute, Route } from '@/types/route'
import { RouteAliasMatch } from '@/types/routeAlias'
import { UrlString } from '@/types/urlString'
import { getHooks } from '@/types/hooks'
import { isUrl } from '@/types/url'
import { createParamGetters } from '@/services/createParamGetters'

type CreateResolvedRouteOptions = RouterResolveOptions & {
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
  query: URLSearchParams,
  hash: string,
}

/**
 * The urls with the query and hash the route did not declare applied to both, plus the query and hash the
 * resolved route ends up with.
 */
function getResolvedUrls(route: Route, params: ParamValues, options: CreateResolvedRouteOptions): ResolvedUrls {
  const href = getRouteHref(route, params, options)
  const canonical = createCanonicalUrl(href, {
    route,
    params,
    alias: options.alias,
  })
  const { query, hash } = parseUrl(href)

  return { canonical, href, query, hash }
}

export function createResolvedRoute(route: Route, params: ParamValues = {}, options: CreateResolvedRouteOptions = {}): ResolvedRoute & ResolvedRouteInternal {
  if (!isUrl(route)) {
    throw new Error('createResolvedRoute called with an invalid URL')
  }

  const { canonical, href, query, hash } = getResolvedUrls(route, params, options)
  const matched = route.matches.at(-1)

  if (!matched) {
    throw new Error('createResolvedRoute called with a route that has no matches')
  }

  async function getRouteTitle(to: ResolvedRoute): Promise<string | undefined> {
    if (!isRoute(route)) {
      return undefined
    }

    return route.getTitle(to)
  }

  const resolvedRoute: ResolvedRoute & ResolvedRouteInternal = {
    kind: 'route',
    [IS_RESOLVED_ROUTE_SYMBOL]: true,
    schema: route.schema,
    hooks: getHooks(route),
    getRouteTitle,
    loaders: Object.fromEntries(getMatchedLoaders(route.matches).map(({ loader, location }) => [location.name, loader])),
    ...createParamGetters({ schema: route.schema, params }),
    id: route.id,
    name: route.name,
    matches: route.matches,
    matched,
    query: createResolvedRouteQuery(query),
    state: getStateValues(route.state, options.state),
    hash,
    params,
    href,
    canonical,
    getTitle: () => getRouteTitle(resolvedRoute),
  }

  return resolvedRoute
}
