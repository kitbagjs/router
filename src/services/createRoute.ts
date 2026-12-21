import { CreateRouteOptions, ToRouteMatches, ToRouteUrl } from '@/types/createRouteOptions'
import { Route } from '@/types/route'
import { RouteWithMethods } from '@/types/routeWithMethods'
import { withRouteMethods } from '@/services/withRouteMethods'
import { createRouteDefinition } from '@/services/createRouteDefinition'

export function createRoute<
  const TOptions extends CreateRouteOptions
>(options: TOptions): RouteWithMethods<ToRouteUrl<TOptions>, ToRouteMatches<TOptions>>

export function createRoute(options: CreateRouteOptions): Route {
  const { route, hooks } = createRouteDefinition(options)

  return withRouteMethods(route, hooks)
}
