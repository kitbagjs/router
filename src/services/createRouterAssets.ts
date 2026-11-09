import { createHook } from '@/services/createHook'
import { CreateHook } from '@/types/hook'
import { createView } from '@/services/createView'
import { CreateView } from '@/types/view'
import { createLoader } from '@/services/createLoader'
import { CreateLoader } from '@/types/loader'
import { ViewTransition } from '@/components/viewTransition'
import { Router, RouterRoutes, RouterRejections, RouterHookRoutes } from '@/types/router'
import { InjectionKey } from 'vue'
import { createComponentHooks } from './createComponentHooks'
import { createRouterView } from '@/components/routerView'
import { createRouterLink } from '@/components/routerLink'
import { createRouterProgress } from '@/components/routerProgress'
import { createRouterSuspense } from '@/components/routerSuspense'
import { createUseLink } from '@/compositions/useLink'
import { createUseLoader, UseLoaderFunction } from '@/compositions/useLoader'
import { createUseNavigation } from '@/compositions/useNavigation'
import { createUseParam } from '@/compositions/useParam'
import { createUseQueryValue } from '@/compositions/useQueryValue'
import { createUseRejection } from '@/compositions/useRejection'
import { createUseRoute } from '@/compositions/useRoute'
import { createUseRouter } from '@/compositions/useRouter'
import { createUseViewTransition } from '@/compositions/useViewTransition'
import { createIsRejection, createIsRoute } from '@/guards/routes'
import { AddBeforeLeaveHook, AddBeforeUpdateHook, AddAfterLeaveHook, AddAfterUpdateHook } from '@/types/hooks'

export type RouterAssets<TRouter extends Router> = {
  /**
   * Creates a reusable hook with callbacks typed to this router's resolved routes.
   */
  createHook: CreateHook<RouterRoutes<TRouter>>,
  /**
   * Creates a reusable view with props callbacks typed to this router's resolved routes and loader data.
   */
  createView: CreateView<RouterRoutes<TRouter>>,
  /**
   * Creates a reusable loader with callbacks typed to this router's resolved routes.
   */
  createLoader: CreateLoader<RouterRoutes<TRouter>>,
  /**
   * Registers a hook that is called before a route is left. Must be called from setup.
   * This is useful for performing actions or cleanups before navigating away from a route component.
   *
   * @param BeforeRouteHook - The hook callback function
   * @returns {RouteHookRemove} A function that removes the added hook.
   * @group Hooks
   */
  onBeforeRouteLeave: AddBeforeLeaveHook<RouterRoutes<TRouter>, RouterRejections<TRouter>, RouterHookRoutes<TRouter>[number], RouterHookRoutes<TRouter>[number]>,

  /**
   * Registers a hook that is called before a route is updated. Must be called from setup.
   * This is particularly useful for handling changes in route parameters or query while staying within the same component.
   *
   * @param BeforeRouteHook - The hook callback function
   * @returns {RouteHookRemove} A function that removes the added hook.
   * @group Hooks
   */
  onBeforeRouteUpdate: AddBeforeUpdateHook<RouterRoutes<TRouter>, RouterRejections<TRouter>, RouterHookRoutes<TRouter>[number], RouterHookRoutes<TRouter>[number]>,

  /**
   * Registers a hook that is called after a route has been left. Must be called during setup.
   * This can be used for cleanup actions after the component is no longer active, ensuring proper resource management.
   *
   * @param AfterRouteHook - The hook callback function
   * @returns {RouteHookRemove} A function that removes the added hook.
   * @group Hooks
   */
  onAfterRouteLeave: AddAfterLeaveHook<RouterRoutes<TRouter>, RouterRejections<TRouter>, RouterHookRoutes<TRouter>[number], RouterHookRoutes<TRouter>[number]>,

  /**
   * Registers a hook that is called after a route has been updated. Must be called during setup.
   * This is ideal for responding to updates within the same route, such as parameter changes, without full component reloads.
   *
   * @param AfterRouteHook - The hook callback function
   * @returns {RouteHookRemove} A function that removes the added hook.
   * @group Hooks
   */
  onAfterRouteUpdate: AddAfterUpdateHook<RouterRoutes<TRouter>, RouterRejections<TRouter>, RouterHookRoutes<TRouter>[number], RouterHookRoutes<TRouter>[number]>,

  /**
   * A guard to verify if a route or unknown value matches a given route name.
   *
   * @param routeName - The name of the route to check against the current route.
   * @returns True if the current route matches the given route name, false otherwise.
   * @group Guards
   */
  isRoute: ReturnType<typeof createIsRoute<TRouter>>,

  /**
   * Checks for a rejection, optionally matching its exact name.
   * @group Guards
   */
  isRejection: ReturnType<typeof createIsRejection<TRouter>>,

  /**
   * A component to render the current route's component.
   *
   * @param props - The props to pass to the router view component.
   * @returns The router view component.
   * @group Components
   */
  RouterView: ReturnType<typeof createRouterView<TRouter>>,

  /**
   * A component to render a link to a route or any url.
   *
   * @param props - The props to pass to the router link component.
   * @returns The router link component.
   * @group Components
   */
  RouterLink: ReturnType<typeof createRouterLink<TRouter>>,

  /** Names a shared element for a view transition. @group Components */
  ViewTransition: typeof ViewTransition,

  /**
   * A component to render a bar across the top of the page while a navigation is pending, filled by how
   * much of the navigation's work has settled.
   *
   * @param props - The props to pass to the router progress component.
   * @returns The router progress component.
   * @group Components
   */
  RouterProgress: ReturnType<typeof createRouterProgress<TRouter>>,

  /** Wraps async content with loading and error slots. @group Components */
  RouterSuspense: ReturnType<typeof createRouterSuspense<TRouter>>,

  /**
   * A composition to export much of the functionality that drives RouterLink component.
   * Also exports some useful context about routes relationship to current URL and convenience methods
   * for navigating.
   *
   * @param source - The name of the route or a valid URL.
   * @param params - If providing route name, this argument will expect corresponding params.
   * @param options - {@link RouterResolveOptions} Same options as router resolve.
   * @returns {UseLink} Reactive context values for as well as navigation methods.
   * @group Compositions
   */
  useLink: ReturnType<typeof createUseLink<TRouter>>,

  /**
   * Reads a loader's reactive state.
   */
  useLoader: UseLoaderFunction,

  /**
   * A composition to access the navigation under way: whether one is pending, which routes it leaves and
   * leads to, and how much of the work it waits on has settled.
   *
   * @returns {UseNavigation} Reactive state of the navigation under way.
   * @group Compositions
   */
  useNavigation: ReturnType<typeof createUseNavigation<TRouter>>,

  /**
   * A composition to access a specific query value from the current route.
   *
   * @returns The query value from the router.
   * @group Compositions
   */
  useQueryValue: ReturnType<typeof createUseQueryValue<TRouter>>,

  /**
   * Reads param values by definition as readonly computed refs that follow the current route.
   * @group Compositions
   */
  useParam: ReturnType<typeof createUseParam<TRouter>>,

  /**
   * The hook version of [`isRejection`](/api/type-guards/isRejection). Returns the current rejection instead of a boolean.
   * The rejection is checked at setup and whenever the view’s route changes.
   *
   * @param routeName - Optional rejection name. The name must match exactly.
   * @returns The reactive rejection, narrowed by name if provided.
   * @throws {UseRejectionInvalidError} If a regular route is active or the name does not match.
   * @group Compositions
   */
  useRejection: ReturnType<typeof createUseRejection<TRouter>>,

  /**
   * The hook version of [`isRoute`](/api/type-guards/isRoute). Returns the current route instead of a boolean.
   * The route is checked at setup and whenever the view’s route changes.
   *
   * @param routeName - Optional route name. Parent routes match by default.
   * @param options - Set `exact` to `true` to match only the current route.
   * @returns The reactive route, narrowed by name if provided.
   * @throws {UseRouteInvalidError} If a rejection is active or the name does not match.
   * @group Compositions
   */
  useRoute: ReturnType<typeof createUseRoute<TRouter>>,

  /**
   * A composition to access the installed router instance within a Vue component.
   *
   * @returns The installed router instance.
   * @throws {RouterNotInstalledError} Throws an error if the router has not been installed,
   *         ensuring the component does not operate without routing functionality.
   * @group Compositions
   */
  useRouter: ReturnType<typeof createUseRouter<TRouter>>,

  /**
   * A composition to access the view transition in flight, if any.
   *
   * @returns The router's view transition state.
   * @group Compositions
   */
  useViewTransition: ReturnType<typeof createUseViewTransition<TRouter>>,
}

export function createRouterAssets<TRouter extends Router>(router: TRouter): RouterAssets<TRouter>
export function createRouterAssets<TRouter extends Router>(routerKey: InjectionKey<TRouter>): RouterAssets<TRouter>
export function createRouterAssets<TRouter extends Router>(routerOrRouterKey: TRouter | InjectionKey<TRouter>): RouterAssets<TRouter> {
  const routerKey: InjectionKey<TRouter> = typeof routerOrRouterKey === 'object' ? routerOrRouterKey.key : routerOrRouterKey

  const {
    onBeforeRouteLeave,
    onBeforeRouteUpdate,
    onAfterRouteLeave,
    onAfterRouteUpdate,
  } = createComponentHooks(routerKey)

  const isRoute = createIsRoute(routerKey)

  const isRejection = createIsRejection(routerKey)

  const RouterView = createRouterView(routerKey)
  const RouterLink = createRouterLink(routerKey)
  const RouterProgress = createRouterProgress(routerKey)
  const RouterSuspense = createRouterSuspense(routerKey)

  const useLink = createUseLink(routerKey)
  const useLoader = createUseLoader(routerKey)
  const useNavigation = createUseNavigation(routerKey)
  const useParam = createUseParam(routerKey)
  const useQueryValue = createUseQueryValue(routerKey)
  const useRejection = createUseRejection(routerKey)
  const useRoute = createUseRoute(routerKey)
  const useRouter = createUseRouter(routerKey)
  const useViewTransition = createUseViewTransition(routerKey)

  return {
    createHook,
    createView,
    createLoader,
    onBeforeRouteLeave,
    onBeforeRouteUpdate,
    onAfterRouteLeave,
    onAfterRouteUpdate,
    isRoute,
    isRejection,
    RouterView,
    RouterLink,
    ViewTransition,
    RouterProgress,
    RouterSuspense,
    useLink,
    useLoader,
    useNavigation,
    useParam,
    useQueryValue,
    useRejection,
    useRoute,
    useRouter,
    useViewTransition,
  }
}
