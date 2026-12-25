import { createPath } from '@/services/history'
import { App, computed, ref } from 'vue'
import { createRouterRoute } from '@/services/createRouterRoute'
import { createIsExternal } from '@/services/createIsExternal'
import { createActivityTracker } from '@/services/createActivityTracker'
import { SsrOptionRequiredError } from '@/errors/ssrOptionRequiredError'
import { getUrlPath, parseUrl, updateUrl } from '@/services/urlParser'
import { createRouterNavigation } from '@/services/createRouterNavigation'
import { createNavigationProgress, NavigationProgressTracker } from '@/services/createNavigationProgress'
import { getRouteData } from '@/services/getRouteData'
import { getComputations } from '@/services/getComputations'
import { getAsyncComponents, loadAsyncComponents } from '@/utilities/components'
import { getNavigationProgressKey } from '@/compositions/useNavigation'
import { createRouterHistory, RouterHistoryTraversal } from '@/services/createRouterHistory'
import { createServerRedirect } from '@/services/createServerRedirect'
import { createRouterHooks, getRouterHooksKey } from '@/services/createRouterHooks'
import { getRouterOptions } from '@/utilities/getRouterOptions'
import { warnMissingPayload } from '@/utilities/warnMissingPayload'
import { decodePayloadValues, encodePayloadValues, getHydratingPayload, payloadToScript, RouterPayload } from '@/services/payload'
import { setStateValues } from '@/services/state'
import { Routes } from '@/types/route'
import { Router, RouterOptions, ServerRenderResponse, RedirectStatus } from '@/types/router'
import { IS_ROUTER_SYMBOL, RouterInternal } from '@/types/routerInternal'
import { RouterPushInternal, RouterPushOptionsInternal, RouterReplaceInternal, RouterReplaceOptionsInternal } from '@/types/routerNavigationInternal'
import { RoutesName } from '@/types/routesMap'
import { UrlString, isUrlString } from '@/types/urlString'
import { ComputationResponse, ComputationStore } from '@/services/createComputationStore'
import { createVisibilityObserver } from './createVisibilityObserver'
import { visibilityObserverKey } from '@/compositions/useVisibilityObserver'
import { RouterResolve, RouterResolveOptions } from '@/types/routerResolve'
import { RouteNotFoundError } from '@/errors/routeNotFoundError'
import { createResolvedRoute } from '@/services/createResolvedRoute'
import { createResolvedRejection } from '@/services/createResolvedRejection'
import { isResolvedRejection, ResolvedRoute } from '@/types/resolved'
import { RejectContext, RouterRejectInternal } from '@/types/routerReject'
import { EmptyRouterPlugin, RouterPlugin } from '@/types/routerPlugin'
import { getRoutesForRouter } from './getRoutesForRouter'
import { getGlobalHooksForRouter } from './getGlobalHooksForRouter'
import { createComponentsStore } from './createComponentsStore'
import { getComponentsStoreKey } from '@/compositions/useComponentsStore'
import { getRouterNavigationInjectionKey } from '@/compositions/useRouterNavigation'
import { getViewTransitionKey } from '@/compositions/useViewTransition'
import { ViewTransition } from '@/components/viewTransition'
import { getRouterRejectionInjectionKey } from '@/compositions/useRejection'
import { routerInjectionKey } from '@/keys'
import { createRouterView } from '@/components/routerView'
import { createRouterLink } from '@/components/routerLink'
import { createRouterProgress } from '@/components/routerProgress'
import { createRouterSuspense } from '@/components/routerSuspense'
import { ContextPushError } from '@/errors/contextPushError'
import { ContextRejectionError } from '@/errors/contextRejectionError'
import { setupRouterDevtools } from '@/devtools/createRouterDevtools'
import { getMatchForUrl } from './getMatchesForUrl'
import { pathHasTrailingSlash, removeTrailingSlashesFromPath } from '@/utilities/trailingSlashes'
import { setDocumentTitle } from '@/utilities/setDocumentTitle'
import { hasViewTransition, ViewTransitionConfig } from '@/types/viewTransition'
import { createViewTransitions, PendingViewTransition } from '@/services/createViewTransitions'
import { getViewTransitionTypes, supportsViewTransitions } from '@/utilities/viewTransition'
import { NavigationBehavior } from '@/types/navigation'
import { getNavigationOption, getRouteNavigationOption } from '@/utilities/navigation'

type RouterNavigationResponseEvent = {
  to: ResolvedRoute | null,
  from: ResolvedRoute | null,
  response: ComputationResponse,
}

type HistoryOptions = {
  traversal?: RouterHistoryTraversal,
  replace?: boolean,
  state?: any,
}

type RejectNavigation = (name: string, context: RejectContext, url: string, options: HistoryOptions) => Promise<void>

type RouterUpdateOptions = HistoryOptions & {
  navigation?: NavigationBehavior,
  prefetch?: ComputationStore,
  viewTransition?: ViewTransitionConfig,
  /**
   * A hydrating navigation adopts an outcome the server already rendered, so before hooks are not
   * consulted and the title the markup carries is kept.
   */
  hydrating?: boolean,
}

type RunHooksContext = {
  controller: AbortController,
  to: ResolvedRoute | null,
  from: ResolvedRoute | null,
}

type ViewTransitionOptions = {
  to: ResolvedRoute | null,
  from: ResolvedRoute | null,
  options: RouterUpdateOptions,
  enabled: boolean,
}

type RunBeforeHooksContext = RunHooksContext & {
  url: string,
  options: RouterUpdateOptions,
  progress: NavigationProgressTracker,
}

type RunAfterHooksContext = RunHooksContext & {
  enabled: boolean,
}

/**
 * Creates a router instance for a Vue application, equipped with methods for route handling, lifecycle hooks, and state management.
 *
 * @param routes - {@link Routes} An array of route definitions specifying the configuration of routes in the application.
 * Use createRoute method to create the route definitions.
 * @param options - {@link RouterOptions} for the router, including history mode and initial URL settings.
 * @returns Router instance
 *
 * @example
 * ```ts
 * import { createRoute, createRouter } from '@kitbag/router'
 *
 * const Home = { template: '<div>Home</div>' }
 * const About = { template: '<div>About</div>' }
 *
 * export const routes = [
 *   createRoute({ name: 'home', path: '/' }).addView(Home),
 *   createRoute({ name: 'path', path: '/about' }).addView(About),
 * ] as const
 *
 * const router = createRouter(routes)
 * ```
 */
export function createRouter<
  const TRoutes extends Routes,
  const TOptions extends RouterOptions = {},
  const TPlugin extends RouterPlugin = EmptyRouterPlugin
>(routes: TRoutes, options?: TOptions, plugins?: TPlugin[]): Router<TRoutes, TOptions, TPlugin>

export function createRouter<
  const TRoutes extends Routes,
  const TOptions extends RouterOptions = {},
  const TPlugin extends RouterPlugin = EmptyRouterPlugin
>(routes: TRoutes[], options?: TOptions, plugins?: TPlugin[]): Router<TRoutes, TOptions, TPlugin>

export function createRouter<
  const TRoutes extends Routes,
  const TOptions extends RouterOptions = {},
  const TPlugin extends RouterPlugin = EmptyRouterPlugin
>(routesOrArrayOfRoutes: TRoutes | TRoutes[], options?: TOptions, plugins: TPlugin[] = []): Router<TRoutes, TOptions, TPlugin> {
  const {
    initialUrl,
    historyMode,
    ssr: isSSR,
    hydrate: isHydrating,
    base,
    rejections,
    prefetch,
    transformer,
    navigation: routerNavigation,
    viewTransition: routerViewTransition,
    removeTrailingSlashes,
    redirectStatus,
    defaultStatus,
    defaultRejectionStatus,
    isGlobalRouter,
  } = getRouterOptions(options)

  const routerKey = isGlobalRouter ? routerInjectionKey : Symbol()
  const activity = createActivityTracker()
  const navigationProgress = createNavigationProgress()
  const {
    routes,
    getRouteByName,
    getRejectionByName,
    addHookContext,
    addContext,
    stop: stopRouteContext,
  } = getRoutesForRouter(routesOrArrayOfRoutes, plugins, { base, rejections })
  const notFoundRejection = getRejectionByName('NotFound')
  const navigation = createRouterNavigation()

  const hooks = createRouterHooks({ redirectStatus, onHookAdded: addHookContext })

  hooks.addGlobalRouteHooks(getGlobalHooksForRouter(plugins))

  const viewTransitions = createViewTransitions()
  const componentsStore = createComponentsStore(routerKey)
  const visibilityObserver = createVisibilityObserver()
  const history = createRouterHistory({
    mode: historyMode,
    initialUrl,
    listener: ({ location, traversal }) => {
      const url = createPath(location)

      set(url, { state: location.state, replace: true, traversal })
    },
  })

  function find(url: string, resolveOptions: RouterResolveOptions = {}): ResolvedRoute | undefined {
    const urlIsRelative = !isExternal(url)
    const filteredRoutes = routes.filter((route) => route.isRelative === urlIsRelative)

    return getMatchForUrl(filteredRoutes, url, { ...resolveOptions, removeTrailingSlashes, defaultStatus })
  }

  function updateHistory(url: string, options: HistoryOptions): void {
    if (options.traversal) {
      options.traversal.commit()
      return
    }

    history.update(url, options)
  }

  /**
   * Runs the before hooks for a navigation and reacts to their response.
   */
  async function runBeforeHooks({ controller, to, from, url, options, progress }: RunBeforeHooksContext): Promise<void> {
    const response = await hooks.runBeforeRouteHooks({ to, from, signal: controller.signal, progress })

    if (controller.signal.aborted) {
      return
    }

    switch (response.status) {
      case 'ABORT':
        options.traversal?.restore()
        progress.abort()
        controller.abort()

        return

      case 'PUSH':
      case 'REDIRECT':
        await push(...response.to)
        controller.abort()

        return

      case 'REJECT':
        progress.abort()
        controller.abort()
        await reject(response.name, { to, from }, url, options)

        return

      case 'SUCCESS':
        updateHistory(url, options)

        return

      default:
        const exhaustive: never = response
        throw new Error(`Switch is not exhaustive for before hook response status: ${JSON.stringify(exhaustive)}`)
    }
  }

  /**
   * Runs the after hooks for a navigation and reacts to their response.
   */
  async function runAfterHooks({ controller, to, from, enabled }: RunAfterHooksContext): Promise<void> {
    if (!enabled) {
      return
    }

    const response = await hooks.runAfterRouteHooks({ to, from, signal: controller.signal })

    if (controller.signal.aborted) {
      return
    }

    switch (response.status) {
      case 'PUSH':
        await push(...response.to)
        break

      case 'REJECT':
        controller.abort()
        await reject(response.name, { to, from })
        break

      case 'SUCCESS':
        break

      default:
        const exhaustive: never = response
        throw new Error(`Switch is not exhaustive for after hook response status: ${JSON.stringify(exhaustive)}`)
    }
  }

  const set = activity.wrap(async (url: string, options: RouterUpdateOptions = {}): Promise<void> => {
    if (pathHasTrailingSlash(url) && removeTrailingSlashes) {
      const cleanedUrl = removeTrailingSlashesFromPath(url)

      if (isUrlString(cleanedUrl)) {
        return replace(cleanedUrl, { ...options, redirectStatus })
      }
    }

    if (stopped) {
      return
    }

    const to = find(url, options) ?? null

    if (!to && !isExternal(url)) {
      return reject('NotFound', { to: null, from: getFromRouteForHooks() }, url, options)
    }

    return navigate(to, url, options)
  })

  const navigate = activity.wrap(async (to: ResolvedRoute | null, url: string, options: RouterUpdateOptions = {}): Promise<void> => {
    const from = getFromRouteForHooks()
    const external = isExternal(url)

    const progress = navigationProgress.begin({
      to,
      from,
      expected: countRouteUnits(url, to),
      inert: isSSR || options.hydrating,
    })

    const transition = getViewTransition({ to, from, options, enabled: !isSSR && !external })

    const { isBlockingNavigation } = getNavigationOption({
      routerNavigation,
      routeNavigation: getRouteNavigationOption(to),
      navigation: options.navigation,
    })

    async function beforeNavigation(controller: AbortController): Promise<void> {
      await runBeforeHooks({ controller, to, from, url, options, progress })

      if (controller.signal.aborted) {
        return
      }

      if (transition) {
        viewTransitions.prepare(transition)
      } else {
        viewTransitions.reset()
      }
    }

    function commitNavigation(work: Promise<unknown>[], controller: AbortController): void {
      if (!to) {
        return
      }

      activity.add(...work)
      progress.track(...work)
      routerRoute.updateRoute(to)
      progress.close()
      started.value = true

      if (!options.hydrating) {
        updateTitle(controller.signal)
      }
    }

    try {
      await navigation.run({
        route: to,
        prefetch: options.prefetch,
        compute: (store) => {
          return to ? [...store.compute(to, getComputations(to)), ...loadAsyncComponents(to)] : []
        },
        before: options.hydrating ? undefined : beforeNavigation,
        after: (controller) => {
          if (external) {
            progress.close()
          }

          return runAfterHooks({ controller, to, from, enabled: !isSSR })
        },
        commit: !external,
        prepare: !options.hydrating && (Boolean(transition) || isBlockingNavigation),
        transition: transition ? viewTransitions.start : undefined,
        onCommit: commitNavigation,
        onResponse: (response) => onNavigationResponse({ response, to, from }),
      })
    } finally {
      if (navigation.active.value?.route !== to && transition) {
        viewTransitions.cancel(transition)
      }
    }
  })

  /**
   * The transition a navigation makes, or false when it does not transition.
   */
  function getViewTransition({ to, from, options, enabled }: ViewTransitionOptions): PendingViewTransition | false {
    if (!enabled || !to || !from || !supportsViewTransitions()) {
      return false
    }

    const types = getViewTransitionTypes({
      routerViewTransition,
      routeViewTransition: to.matches.findLast(hasViewTransition)?.viewTransition,
      navigationViewTransition: options.viewTransition,
      to,
      from,
    })

    if (types === false) {
      return false
    }

    return { to, from, types }
  }

  /**
   * The units a route needs before it has everything it renders with, known before anything runs so the
   * total never grows once the before hooks are under way.
   */
  function countRouteUnits(url: string, to: ResolvedRoute | null): number {
    if (!to || isExternal(url)) {
      return 0
    }

    return getComputations(to).length + getAsyncComponents(to).length
  }

  /**
   * Props and loaders are handled the same way, and neither is awaited here: a push or a rejection from
   * either is acted on whenever it arrives, without holding up the navigation that started it. Once that
   * navigation is superseded, its outcomes can no longer change the page or run error hooks.
   */
  function onNavigationResponse({ response, to, from }: RouterNavigationResponseEvent): void {
    const work = (async (): Promise<void> => {
      switch (response.status) {
        case 'PUSH':
          push(...response.to)
          break

        case 'REJECT':
          reject(response.name, { to, from })
          break

        case 'ERROR':
          try {
            hooks.runErrorHooks(response.error, { to, from, source: response.source })
          } catch (error) {
            if (error instanceof ContextPushError) {
              push(...error.response.to)
              return
            }

            if (error instanceof ContextRejectionError) {
              reject(error.response.name, { to, from })
              return
            }

            throw error
          }
          break

        default:
          const exhaustive: never = response
          throw new Error(`Switch is not exhaustive for route data response status: ${JSON.stringify(exhaustive)}`)
      }
    })()

    activity.add(work)
  }

  const resolve: RouterResolve<TRoutes | TPlugin['routes']> = (
    source: RoutesName<TRoutes | TPlugin['routes']>,
    params: Record<string, unknown> = {},
    options: RouterResolveOptions = {},
  ) => {
    const match = getRouteByName(source)

    if (!match) {
      throw new RouteNotFoundError(source)
    }

    return createResolvedRoute(match, params, { ...options, defaultStatus })
  }

  function getPushNavigation(
    source: UrlString | RoutesName<TRoutes | TPlugin['routes']> | ResolvedRoute,
    paramsOrOptions?: Record<string, unknown> | RouterPushOptionsInternal,
    maybeOptions?: RouterPushOptionsInternal,
  ): { url: string, options: RouterUpdateOptions, redirectStatus: RedirectStatus | undefined } {
    if (isUrlString(source)) {
      const { redirectStatus, ...options }: RouterPushOptionsInternal = { ...paramsOrOptions }
      const url = updateUrl(source, {
        query: options.query,
        hash: options.hash,
      })

      return { url, options, redirectStatus }
    }

    if (typeof source === 'string') {
      const { replace, navigation, prefetch, viewTransition, redirectStatus, ...options }: RouterPushOptionsInternal = { ...maybeOptions }
      const params: any = { ...paramsOrOptions }
      const resolved = resolve(source, params, options)
      const state = setStateValues({ ...resolved.matched.state }, { ...resolved.state, ...options.state })

      return { url: resolved.href, options: { replace, state, navigation, prefetch, viewTransition }, redirectStatus }
    }

    const { replace, navigation, prefetch, viewTransition, redirectStatus, ...options }: RouterPushOptionsInternal = { ...paramsOrOptions }
    const state = setStateValues({ ...source.matched.state }, { ...source.state, ...options.state })

    const url = updateUrl(source.href, {
      query: options.query,
      hash: options.hash,
    })

    return { url, options: { replace, state, navigation, prefetch, viewTransition }, redirectStatus }
  }

  const push: RouterPushInternal<TRoutes | TPlugin['routes']> = async (
    source: UrlString | RoutesName<TRoutes | TPlugin['routes']> | ResolvedRoute,
    paramsOrOptions?: Record<string, unknown> | RouterPushOptionsInternal,
    maybeOptions?: RouterPushOptionsInternal,
  ) => {
    const { url, options, redirectStatus } = getPushNavigation(source, paramsOrOptions, maybeOptions)

    if (isSSR) {
      setServerRedirect(redirectStatus ?? 302, url)
      navigation.active.value?.store.abandon()

      return
    }

    return set(url, options)
  }

  const replace: RouterReplaceInternal<TRoutes | TPlugin['routes']> = (
    source: UrlString | RoutesName<TRoutes | TPlugin['routes']> | ResolvedRoute,
    paramsOrOptions?: Record<string, unknown> | RouterReplaceOptionsInternal,
    maybeOptions?: RouterReplaceOptionsInternal,
  ) => {
    if (isUrlString(source)) {
      const options: RouterPushOptionsInternal = { ...paramsOrOptions, replace: true }

      return push(source, options)
    }

    if (typeof source === 'string') {
      const options: RouterPushOptionsInternal = { ...maybeOptions, replace: true }
      const params: any = { ...paramsOrOptions }

      return push(source, params, options)
    }

    const options: RouterPushOptionsInternal = { ...paramsOrOptions, replace: true }

    return push(source, options)
  }

  const reject: RouterRejectInternal<TOptions['rejections'] | TPlugin['rejections']> & RejectNavigation = async (
    name: string,
    context?: RejectContext,
    url: string = createPath(history.location),
    { replace, state, traversal }: HistoryOptions = { replace: true, state: history.location.state },
  ) => {
    const rejection = getRejectionByName(name)

    if (!rejection) {
      return
    }

    const source = context ? context.to : getFromRouteForHooks()
    const href = getUrlPath(url)
    const route = createResolvedRejection(rejection, { href, state, source, defaultRejectionStatus })

    hooks.runRejectionHooks(rejection, context ?? { to: null, from: null })

    return navigate(route, href, { replace, state, traversal })
  }

  const currentRejection = computed(() => {
    const route = navigation.active.value?.route

    if (isResolvedRejection(route)) {
      return getRejectionByName(route.name) ?? null
    }

    return null
  })

  const initialState = history.location.state ?? undefined
  const { host } = parseUrl(initialUrl)
  const isExternal = createIsExternal(host)

  function getInitialRoute(): ResolvedRoute {
    const route = find(initialUrl, { state: initialState })

    if (route) {
      return route
    }

    return createResolvedRejection(notFoundRejection, { href: initialUrl, state: initialState, defaultRejectionStatus })
  }

  const routerRoute = createRouterRoute<Router<TRoutes, TOptions, TPlugin>>({
    routerKey,
    route: getInitialRoute(),
    push,
    getRouteData: (route) => {
      const active = navigation.active.value
      return active ? getRouteData(active.store, route) : {}
    },
  })

  /**
   * The title that should currently be rendered.
   */
  async function getTitle(): Promise<string | undefined> {
    return navigation.active.value?.route?.getTitle()
  }

  /**
   * Sets the document title to the title that should currently be rendered.
   */
  async function updateTitle(signal: AbortSignal): Promise<void> {
    if (isSSR) {
      return
    }

    const title = await getTitle()

    if (signal.aborted) {
      return
    }

    setDocumentTitle(title)
  }

  let starting = false
  let stopped = false
  const { setServerRedirect, getServerRedirect } = createServerRedirect()
  /**
   * Whether a route or rejection has been committed. Until then there is nothing to render, and nothing
   * for a navigation to leave from.
   */
  const started = ref(false)

  const {
    promise: startup,
    resolve: resolveStartup,
    reject: rejectStartup,
  } = Promise.withResolvers<void>()

  /**
   * Adopts the outcome the server rendered for the initial url, committed synchronously so the first
   * paint matches the markup already in the dom.
   */
  async function hydrate(payload: RouterPayload): Promise<void> {
    const to = find(initialUrl, { state: initialState }) ?? null
    const route = getHydratingRoute(payload, to)

    if (!route) {
      return
    }

    const store = navigation.createStore()

    if (payload.kind === 'success') {
      const values = decodePayloadValues(route, payload.values, transformer)

      store.setEntries(values)
    }

    await navigate(route, initialUrl, {
      replace: true,
      state: initialState,
      hydrating: true,
      prefetch: store,
    })
  }

  /**
   * Restores the server-rendered destination and runs rejection hooks if needed.
   */
  function getHydratingRoute(payload: RouterPayload, to: ResolvedRoute | null): ResolvedRoute | undefined {
    if (payload.kind === 'reject') {
      const rejection = getRejectionByName(payload.rejection)

      if (!rejection) {
        return
      }

      hooks.runRejectionHooks(rejection, { to, from: null })

      return createResolvedRejection(rejection, { href: initialUrl, state: initialState, source: to, defaultRejectionStatus })
    }

    if (to) {
      return to
    }

    hooks.runRejectionHooks(notFoundRejection, { to, from: null })

    return createResolvedRejection(notFoundRejection, { href: initialUrl, state: initialState, defaultRejectionStatus })
  }

  function start(): Promise<void> {
    if (stopped) {
      return Promise.resolve()
    }

    if (!starting) {
      starting = true
      initialize().then(resolveStartup, rejectStartup)
    }

    return startup
  }

  async function initialize(): Promise<void> {
    const payload = getHydratingPayload()

    if (isHydrating && !payload) {
      warnMissingPayload()
    }

    if (payload) {
      await hydrate(payload)
    } else {
      await set(initialUrl, { replace: true, state: initialState, hydrating: isHydrating })
    }

    // stop() can run while navigation or hydration is awaited.
    if (stopped) {
      return
    }

    history.startListening()

    started.value = true
  }

  /**
   * Waits for the view to finish rendering and returns everything the server needs to render the page.
   *
   * Requires the router to be created with the `ssr` option, and throws
   * {@link SsrOptionRequiredError} without it.
   */
  async function render(): Promise<ServerRenderResponse> {
    if (!isSSR) {
      throw new SsrOptionRequiredError()
    }

    await start()
    await activity.idle()

    const serverRedirect = getServerRedirect()

    if (serverRedirect) {
      return serverRedirect
    }

    const title = await getTitle()
    const resolved = routerRoute.getResolvedRoute()

    if (isResolvedRejection(resolved)) {
      return {
        kind: 'reject',
        status: resolved.status,
        rejection: resolved.name,
        title,
        payload: payloadToScript({ kind: 'reject', url: initialUrl, rejection: resolved.name }),
      }
    }

    const { values, failures } = encodePayloadValues(resolved, navigation.active.value?.store.getEntries() ?? [], transformer)

    return {
      kind: 'success',
      status: resolved.status,
      title,
      failures,
      payload: payloadToScript({ kind: 'success', url: initialUrl, values }),
    }
  }

  function stop(): void {
    stopped = true
    stopRouteContext()
    navigation.stop()
    navigationProgress.stop()
    history.stopListening()
  }

  function getFromRouteForHooks(): ResolvedRoute | null {
    return started.value ? routerRoute.getResolvedRoute() : null
  }

  function install(app: App): void {
    app.onUnmount(stop)
    hooks.setVueApp(app)
    navigation.setVueApp(app)

    const routerView = createRouterView(routerKey)
    const routerLink = createRouterLink(routerKey)
    const routerProgress = createRouterProgress(routerKey)
    const routerSuspense = createRouterSuspense(routerKey)

    app.component('RouterView', routerView)
    app.component('RouterLink', routerLink)
    app.component('RouterProgress', routerProgress)
    app.component('RouterSuspense', routerSuspense)
    app.component('ViewTransition', ViewTransition)
    app.provide(getViewTransitionKey(routerKey), viewTransitions.viewTransition)
    app.provide(getRouterRejectionInjectionKey(routerKey), currentRejection)
    app.provide(getRouterHooksKey(routerKey), hooks)
    app.provide(getRouterNavigationInjectionKey(routerKey), navigation)
    app.provide(getComponentsStoreKey(routerKey), componentsStore)
    app.provide(getNavigationProgressKey(routerKey), navigationProgress)
    app.provide(visibilityObserverKey, visibilityObserver)

    app.provide(routerKey, router)

    // Setup DevTools integration
    setupRouterDevtools({ router, app, routes })

    start()
  }

  const internal = {
    [IS_ROUTER_SYMBOL]: true,
    addContext,
  } satisfies RouterInternal

  const router: Router<TRoutes, TOptions, TPlugin> & RouterInternal = {
    ...internal,
    route: routerRoute,
    resolve,
    find,
    push,
    replace,
    reject,
    refresh: history.refresh,
    forward: history.forward,
    back: history.back,
    go: history.go,
    install,
    isExternal,
    onBeforeRouteEnter: hooks.onBeforeRouteEnter,
    onBeforeRouteUpdate: hooks.onBeforeRouteUpdate,
    onBeforeRouteLeave: hooks.onBeforeRouteLeave,
    onAfterRouteEnter: hooks.onAfterRouteEnter,
    onAfterRouteUpdate: hooks.onAfterRouteUpdate,
    onAfterRouteLeave: hooks.onAfterRouteLeave,
    onError: hooks.onError,
    onRejection: hooks.onRejection,
    prefetch,
    start,
    started,
    render,
    stop,
    key: routerKey,
    hasDevtools: false,
  }

  return router
}
