import { getRouteContext } from '@/services/getRouteContext'
import { isRoute, Route, RouteInternal, Routes } from '@/types/route'
import { RouterPlugin } from '@/types/routerPlugin'
import { DuplicateNamesError } from '@/errors/duplicateNamesError'
import { UnreachableRouteError } from '@/errors/unreachableRouteError'
import { isNamedRoute } from '@/utilities/isNamedRoute'
import { insertBaseRoute } from '@/services/insertBaseRoute'
import { BUILT_IN_REJECTIONS, BuiltInRejectionType, isRejection, Rejection, Rejections } from '@/types/rejection'
import { createRejection } from '@/services/createRejection'
import { isUrl } from '@/types/url'
import { AnyHook, isHook } from '@/types/hook'
import { ComponentHook, getHooks } from '@/types/hooks'
import { Hooks } from '@/models/hooks'
import { RouteContext } from '@/types/routeContext'

type GetRoutesForRouterOptions = {
  base?: string,
  rejections?: Rejections,
}

type RouterRouteRegistry = {
  routes: (Route & RouteInternal)[],
  rejections: (Rejection & RouteInternal)[],
  addHookContext: (hook: ComponentHook | AnyHook) => void,
  addContext: (context: readonly RouteContext[]) => void,
  stop: () => void,
  getRouteByName: (name: string) => Route | undefined,
  getRejectionByName: {
    (name: BuiltInRejectionType): Rejection & RouteInternal,
    (name: string): (Rejection & RouteInternal) | undefined,
  },
}

/**
 * Takes in routes and plugins and returns a list of routes with the base route inserted if provided.
 * Also checks for duplicate names and unreachable paths in the routes.
 *
 * @throws {DuplicateNamesError} If there are duplicate names in the routes.
 * @throws {UnreachableRouteError} If a named route's path does not start with `/`.
 */
export function getRoutesForRouter(routes: Routes | Routes[], plugins: RouterPlugin[] = [], options: GetRoutesForRouterOptions = {}): RouterRouteRegistry {
  const routerRoutes = new Map<string, Route & RouteInternal>()
  const routerRejections = new Map<string, Rejection & RouteInternal>()

  const allRoutes = [
    ...routes,
    ...plugins.map((plugin) => plugin.routes),
  ]

  const builtInRejections: Rejection[] = Object.entries(BUILT_IN_REJECTIONS).map(([name, status]) => createRejection({ name, status }))

  const allRejections = [
    ...builtInRejections,
    ...options.rejections ?? [],
    ...plugins.map((plugin) => plugin.rejections),
  ]

  const registeredRoutes: (Route & RouteInternal)[] = []
  const registeredRejections: (Rejection & RouteInternal)[] = []
  const stores = new Set<Hooks>()
  let stopped = false

  function addHookContext(hook: ComponentHook | AnyHook): void {
    if (stopped || !isHook(hook)) {
      return
    }

    addContext(hook.context)
  }

  function addContext(context: readonly RouteContext[]): void {
    if (stopped) {
      return
    }

    const pendingRoutes = new Map<string, Route & RouteInternal>()
    const pendingRejections = new Map<string, Rejection & RouteInternal>()

    function addRoute(route: RouteContext): void {
      if (!isRoute(route) || !isNamedRoute(route)) {
        return
      }

      if (pendingRejections.has(route.name) || routerRejections.has(route.name)) {
        throw new DuplicateNamesError(route.name)
      }

      const existing = pendingRoutes.get(route.name) ?? routerRoutes.get(route.name)

      if (existing && existing.id !== route.id) {
        throw new DuplicateNamesError(route.name)
      }

      if (existing) {
        return
      }

      const routerRoute = insertBaseRoute(route, options.base)

      if (isUnreachable(routerRoute)) {
        throw new UnreachableRouteError(route.name, getPath(routerRoute))
      }

      pendingRoutes.set(route.name, routerRoute)
      addTargets(getRouteContext(route))
    }

    function addRejection(rejection: Rejection & RouteInternal): void {
      const { name } = rejection

      if (pendingRoutes.has(name) || routerRoutes.has(name)) {
        throw new DuplicateNamesError(name)
      }

      const existing = pendingRejections.get(name) ?? routerRejections.get(name)

      if (existing?.id === rejection.id) {
        return
      }

      if (existing && !builtInRejections.includes(existing)) {
        throw new DuplicateNamesError(name)
      }

      pendingRejections.set(name, rejection)
      addTargets(getRouteContext(rejection))
    }

    function addTargets(targets: readonly RouteContext[]): void {
      for (const target of targets) {
        if (isRejection(target)) {
          addRejection(target)

          continue
        }

        addRoute(target)
      }
    }

    addTargets(context)

    for (const [name, route] of pendingRoutes) {
      routerRoutes.set(name, route)
      registeredRoutes.push(route)

      for (const store of getHooks(route)) {
        if (stores.has(store)) {
          continue
        }

        stores.add(store)
        store.onHookAdded.add(addHookContext)
      }
    }

    for (const [name, rejection] of pendingRejections) {
      routerRejections.set(name, rejection)
    }

    registeredRoutes.sort(sortByDepthDescending)
    registeredRejections.splice(0, registeredRejections.length, ...routerRejections.values())
  }

  addContext([...allRejections.flat(), ...allRoutes.flat()])

  function getRouteByName(name: string): Route | undefined {
    return routerRoutes.get(name)
  }

  function getRejectionByName(name: BuiltInRejectionType): (Rejection & RouteInternal)
  function getRejectionByName(name: string): (Rejection & RouteInternal) | undefined
  function getRejectionByName(name: string): (Rejection & RouteInternal) | undefined {
    return routerRejections.get(name)
  }

  function stop(): void {
    stopped = true

    for (const store of stores) {
      store.onHookAdded.delete(addHookContext)
    }

    stores.clear()
  }

  return {
    routes: registeredRoutes,
    rejections: registeredRejections,
    addHookContext,
    addContext,
    stop,
    getRouteByName,
    getRejectionByName,
  }
}

function sortByDepthDescending(aRoute: Route & RouteInternal, bRoute: Route & RouteInternal): number {
  return bRoute.depth - aRoute.depth
}

function getPath(route: Route): string {
  return isUrl(route) ? route.schema.path.value : ''
}

function isUnreachable(route: Route): boolean {
  return route.isRelative && !getPath(route).startsWith('/')
}
