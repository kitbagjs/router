import { NavigationBehavior } from '@/types/navigation'
import { App, InjectionKey, Ref } from 'vue'
import { RouterHistoryMode } from '@/services/createRouterHistory'
import { TransformerOptions } from '@/services/payload'
import { RouterRoute } from '@/types/routerRoute'
import { AddBeforeEnterHook, AddBeforeUpdateHook, AddBeforeLeaveHook, AddAfterEnterHook, AddAfterUpdateHook, AddAfterLeaveHook, AddErrorHook, AddRejectionHook } from '@/types/hooks'
import { PrefetchConfig } from '@/types/prefetch'
import { ResolvedRoute } from '@/types/resolved'
import { Route, Routes } from '@/types/route'
import { RouterPush } from '@/types/routerPush'
import { RouterReplace } from '@/types/routerReplace'
import { RouterResolve, RouterResolveOptions } from '@/types/routerResolve'
import { RouterReject } from '@/types/routerReject'
import { RouterPlugin } from '@/types/routerPlugin'
import { ExtractRejections, ExtractRejectionTypes, Rejection, Rejections, DefaultNotFound, BuiltInRejectionType } from '@/types/rejection'
import { PayloadValueError } from '@/errors/payloadValueError'
import { ViewTransitionConfig } from '@/types/viewTransition'

/**
 * Options to initialize a {@link Router} instance.
 */
export type RouterOptions = TransformerOptions & {
  /**
   * Initial URL for the router to use. Required if using Node environment. Defaults to window.location when using browser.
   *
   * @default window.location.toString()
   */
  initialUrl?: string,

  /**
   * Marks the router as rendering on a server, so every navigation is part of the server render from
   * the moment the router is created. Required to call `render`.
   */
  ssr?: boolean,

  /**
   * Marks the router as hydrating markup the server rendered. Use with an app created with
   * `createSSRApp`. Ignored when `ssr` is set.
   */
  hydrate?: boolean,

  /**
   * Specifies the history mode for the router, such as "browser", "memory", or "hash".
   *
   * @default "auto"
   */
  historyMode?: RouterHistoryMode,

  /**
   * Base path to be prepended to any URL. Can be used for Vue applications that run in nested folder for domain.
   * For example having `base` of `/foo` would assume all routes should start with `your.domain.com/foo`.
   */
  base?: string,

  /**
   * Determines what assets are prefetched when router-link is rendered for a specific route
   */
  prefetch?: PrefetchConfig,
  /**
   * Whether navigation waits for props, loaders, and components before committing.
   * @default 'progressive'
   */
  navigation?: NavigationBehavior,

  /**
   * Animates navigations with the View Transitions API. Overridden per route and per navigation.
   *
   * @default false
   */
  viewTransition?: ViewTransitionConfig,

  /**
   * Rejection routes your router supports.
   */
  rejections?: Rejections,

  /**
   * Removes trailing slashes from the URL before matching routes. The browser's url is updated to reflect using `router.replace`.
   *
   * @default true
   */
  removeTrailingSlashes?: boolean,

  /**
   * The status `render` responds with for a normalized url or a route redirect that does not declare
   * its own.
   *
   * @default 302
   */
  redirectStatus?: RedirectStatus,

  /**
   * The status `render` responds with for a rejection that does not declare its own.
   *
   * @default 200
   */
  rejectStatus?: number,

  /**
   * When false, createRouterAssets must be used for component and hooks. Assets exported by the library
   * will not work with the created router instance.
   *
   * @default true
   */
  isGlobalRouter?: boolean,
}

/**
 * What a server should respond with for what the router rendered. `location` exists only on a redirect,
 * so narrowing on it is what proves a `Location` header is available.
 */
export type ServerRenderResponse = RenderSuccess | RenderReject | RenderRedirect

export type RenderSuccess = {
  kind: 'success',
  /**
   * Suggested http status.
   */
  status: number,
  /**
   * A script tag to embed in the document sent to the client, so it adopts what this render settled on
   * rather than working it out again.
   */
  payload: string,
  /**
   * The title of the route that rendered, for the document sent to the client.
   */
  title: string | undefined,
  /**
   * Values that could not be encoded into the payload. Each was left out, so the client computes it
   * again, which can cause a hydration mismatch. Returned so a server can log or inspect them.
   */
  failures: PayloadValueError[],
}

export type RenderReject = {
  kind: 'reject',
  /**
   * Suggested http status.
   */
  status: number,
  /**
   * The name of the rejection in effect.
   */
  rejection: string,
  /**
   * A script tag to embed in the document sent to the client, so it adopts this rejection rather than
   * working it out again.
   */
  payload: string,
  /**
   * The title of the rejection that rendered, for the document sent to the client.
   */
  title: string | undefined,
  /**
   * Rejection computations omitted from the payload because they could not be encoded.
   */
  failures: PayloadValueError[],
}

export type RenderRedirect = {
  kind: 'redirect',
  /**
   * Suggested http status.
   */
  status: RedirectStatus,
  /**
   * Value for the `Location` header.
   */
  location: string,
}

/**
 * The statuses the router reports for a redirect.
 */
export type RedirectStatus = 301 | 302

export type Router<
  TRoutes extends Routes = any,
  TOptions extends RouterOptions = any,
  TPlugin extends RouterPlugin = any
> = {
  /**
   * Installs the router into a Vue application instance.
   * @param app The Vue application instance to install the router into
   */
  install: (app: App) => void,
  /**
   * Manages the current route state.
  */
  route: RouterRouteUnion<RouterDestinations<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>, RouterSourceDefinitions<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>>,
  /**
   * Creates a ResolvedRoute record for a given route name and params.
   */
  resolve: RouterResolve<TRoutes | TPlugin['routes']>,
  /**
   * Creates a ResolvedRoute record for a given URL.
   */
  find: (url: string, options?: RouterResolveOptions) => ResolvedRoute | undefined,
  /**
   * Navigates to a specified path or route object in the history stack, adding a new entry.
   */
  push: RouterPush<TRoutes | TPlugin['routes']>,
  /**
   * Replaces the current entry in the history stack with a new one.
   */
  replace: RouterReplace<TRoutes | TPlugin['routes']>,
  /**
   * Replaces the current route with the named rejection at the current URL.
   */
  reject: RouterReject<RouterRejectionDefinitions<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>>,
  /**
   * Forces the router to re-evaluate the current route.
   */
  refresh: () => void,
  /**
   * Navigates to the previous entry in the browser's history stack.
   */
  back: () => void,
  /**
   * Navigates to the next entry in the browser's history stack.
   */
  forward: () => void,
  /**
   * Moves the current history entry to a specific point in the history stack.
   */
  go: (delta: number) => void,
  /**
   * Registers a hook to be called before a route is entered.
   */
  onBeforeRouteEnter: AddBeforeEnterHook<TRoutes | TPlugin['routes'], RouterRejectionDefinitions<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>, RouterDestinations<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>[number], RouterDestinations<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>[number]>,
  /**
   * Registers a hook to be called before a route is left.
   */
  onBeforeRouteLeave: AddBeforeLeaveHook<TRoutes | TPlugin['routes'], RouterRejectionDefinitions<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>, RouterDestinations<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>[number], RouterDestinations<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>[number]>,
  /**
   * Registers a hook to be called before a route is updated.
   */
  onBeforeRouteUpdate: AddBeforeUpdateHook<TRoutes | TPlugin['routes'], RouterRejectionDefinitions<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>, RouterDestinations<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>[number], RouterDestinations<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>[number]>,
  /**
   * Registers a hook to be called after a route is entered.
   */
  onAfterRouteEnter: AddAfterEnterHook<TRoutes | TPlugin['routes'], RouterRejectionDefinitions<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>, RouterDestinations<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>[number], RouterDestinations<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>[number]>,
  /**
   * Registers a hook to be called after a route is left.
   */
  onAfterRouteLeave: AddAfterLeaveHook<TRoutes | TPlugin['routes'], RouterRejectionDefinitions<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>, RouterDestinations<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>[number], RouterDestinations<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>[number]>,
  /**
   * Registers a hook to be called after a route is updated.
   */
  onAfterRouteUpdate: AddAfterUpdateHook<TRoutes | TPlugin['routes'], RouterRejectionDefinitions<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>, RouterDestinations<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>[number], RouterDestinations<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>[number]>,
  /**
   * Registers a hook to be called when an error occurs.
   * If the hook returns true, the error is considered handled and the other hooks are not run. If all hooks return false the error is rethrown
   */
  onError: AddErrorHook<TRoutes | TPlugin['routes'], RouterRejectionDefinitions<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>>,
  /**
   * Registers a hook to be called when a rejection occurs.
   */
  onRejection: AddRejectionHook<ExtractRejectionTypes<RouterRejectionDefinitions<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>> | BuiltInRejectionType, TRoutes | TPlugin['routes']>,
  /**
  * Given a URL, returns true if host does not match host stored on router instance
  */
  isExternal: (url: string) => boolean,
  /**
   * Determines what assets are prefetched.
   */
  prefetch?: PrefetchConfig,
  /**
   * Initializes the router based on the initial route. Automatically called when the router is installed. Calling this more than once has no effect.
   */
  start: () => Promise<void>,
  /**
   * Returns true if the router has been started.
   */
  started: Ref<boolean>,
  /**
   * Resolves once the router has nothing left to render: every prop and loader has settled, following
   * any navigation one of them caused, so this waits for the next *full* render rather than for one
   * navigation. Resolves with what a server should respond with.
   *
   * Awaiting `push` only waits for the route to commit; this also waits for its data.
   *
   * Requires the router to be created with the `ssr` option, and throws `SsrOptionRequiredError`
   * without it.
   */
  render: () => Promise<ServerRenderResponse>,
  /**
   * Stops the router. Releases history listeners and context subscriptions and ignores any navigation
   * still in flight or started afterwards. Called automatically when the Vue app unmounts.
   */
  stop: () => void,
  /**
   * Returns the key of the router.
   *
   * @private
   */
  key: InjectionKey<Router<TRoutes, TOptions, TPlugin>>,
  /**
   * Returns true if the router's devtools plugin has been installed
   * @private
   */
  hasDevtools: boolean,
}

/**
 * This type is the same as `RouterRoute<ResolvedRoute<TRoutes[number]>>` while remaining distributive.
 * Routes without a name (empty string) are excluded so that router.route.name is never ''.
 */
export type RouterRouteUnion<TRoutes extends Routes, TSource extends Route = TRoutes[number]> = {
  [K in keyof TRoutes]: CurrentRoute<TRoutes[K], TSource>
}[number]

export type RouterRoutes<TRouter extends Router> = TRouter extends Router<infer TRoutes extends Routes, any, infer TPlugin extends RouterPlugin>
  ? Routes extends TRoutes | TPlugin['routes'] ? Routes : TRoutes | TPlugin['routes']
  : Routes

export type RouterRejections<TRouter extends Router> = TRouter extends Router<any, infer TOptions extends RouterOptions, infer TPlugins extends RouterPlugin>
  ? ExtractRejections<TOptions> | ExtractRejections<TPlugins>
  : []

export type RouterRouteName<TRouter extends Router> = TRouter['route']['name']

/**
 * Includes statically declared context destinations and the default NotFound unless overridden.
 */
type ContextDestinations<TRoute extends Route, TSeen extends string = never> = TRoute extends Route
  ? string extends TRoute['name'] ? TRoute
    : TRoute['name'] extends TSeen ? never
      : TRoute | ContextDestinations<Extract<TRoute['context'][number], Route>, TSeen | TRoute['name']>
  : never

type RouterDestinations<TRoutes extends Routes, TRejections extends Rejections> = Routes extends TRoutes ? Routes
  : (ContextDestinations<TRoutes[number] | TRejections[number]> | (Extract<ContextDestinations<TRoutes[number] | TRejections[number]>, { name: 'NotFound' }> extends never ? DefaultNotFound : never))[]

type CurrentRoute<TRoute extends Route, TSource extends Route> = TRoute extends Route ? TRoute['name'] extends '' ? never : RouterRoute<ResolvedRoute<TRoute, TSource>> : never

type RouterRejectionDefinitions<TRoutes extends Routes, TRejections extends Rejections> = Routes extends TRoutes ? Rejections
  : Extract<ContextDestinations<TRoutes[number] | TRejections[number]>, Rejection>[]

type RouterSourceDefinitions<TRoutes extends Routes, TRejections extends Rejections> = Routes extends TRoutes ? Route
  : Exclude<ContextDestinations<TRoutes[number] | TRejections[number]>, { kind: 'rejection' }>

export type RouterHookRoutes<TRouter extends Router> = TRouter extends Router<infer TRoutes, infer TOptions, infer TPlugin>
  ? RouterDestinations<TRoutes | TPlugin['routes'], ExtractRejections<TOptions> | ExtractRejections<TPlugin>>
  : Routes
