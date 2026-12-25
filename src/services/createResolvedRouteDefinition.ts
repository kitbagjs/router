import { createParamGetters } from '@/services/createParamGetters'
import { createResolvedRouteQuery } from '@/services/createResolvedRouteQuery'
import { getMatchedLoaders } from '@/services/getMatchedLoaders'
import { parseUrl } from '@/services/urlParser'
import { getHooks } from '@/types/hooks'
import { ParamGetters } from '@/types/paramGetters'
import { ParamValues } from '@/types/params'
import { IS_RESOLVED_ROUTE_SYMBOL, ResolvedRoute, ResolvedRouteInternal } from '@/types/resolved'
import { CreatedRouteOptions, isRoute, Route } from '@/types/route'
import { RouteLoaders } from '@/types/routeLoaders'
import { isUrl } from '@/types/url'
import { UrlString } from '@/types/urlString'

type CreateResolvedRouteDefinitionOptions = {
  href: UrlString,
  params?: ParamValues,
}

type ResolvedRouteDefinition = ResolvedRouteInternal & ParamGetters & {
  id: string,
  name: string,
  matches: CreatedRouteOptions[],
  matched: CreatedRouteOptions,
  params: ParamValues,
  href: UrlString,
  query: URLSearchParams,
  hash: string,
  loaders: RouteLoaders,
}

export function createResolvedRouteDefinition(route: Route, options: CreateResolvedRouteDefinitionOptions): ResolvedRouteDefinition {
  if (!isUrl(route)) {
    throw new Error('createResolvedRoute called with an invalid URL')
  }

  const matched = route.matches.at(-1)

  if (!matched) {
    throw new Error('createResolvedRoute called with a route that has no matches')
  }

  const { href, params = {} } = options
  const { query, hash } = parseUrl(href)

  async function getRouteTitle(to: ResolvedRoute): Promise<string | undefined> {
    if (!isRoute(route)) {
      return undefined
    }

    return route.getTitle(to)
  }

  return {
    [IS_RESOLVED_ROUTE_SYMBOL]: true,
    ...createParamGetters({ schema: route.schema, params }),
    id: route.id,
    name: route.name,
    schema: route.schema,
    matches: route.matches,
    matched,
    params,
    href,
    query: createResolvedRouteQuery(query),
    hash,
    hooks: getHooks(route),
    loaders: getRouteLoaders(route.matches),
    getRouteTitle,
  }
}

function getRouteLoaders(matches: CreatedRouteOptions[]): RouteLoaders {
  const loaders = getMatchedLoaders(matches)

  return Object.fromEntries(loaders.map(({ loader, location }) => [location.name, loader]))
}
