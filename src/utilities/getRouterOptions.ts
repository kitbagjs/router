import { getInitialUrl } from '@/services/getInitialUrl'
import { RouterOptions } from '@/types/router'
import { UrlString } from '@/types/urlString'

const DEFAULT_HISTORY_MODE = 'auto'
const DEFAULT_SSR = false
const DEFAULT_HYDRATE = false
const DEFAULT_NAVIGATION = 'progressive'
const DEFAULT_VIEW_TRANSITION = false
const DEFAULT_REJECTIONS = [] as const
const DEFAULT_REMOVE_TRAILING_SLASHES = true
const DEFAULT_REDIRECT_STATUS = 302
export const DEFAULT_STATUS = 200
const DEFAULT_IS_GLOBAL_ROUTER = true

type ResolvedRouterOptions = Required<Omit<RouterOptions, 'rejectStatus' | 'initialUrl' | 'base' | 'prefetch' | 'transformer'>> & {
  defaultRejectionStatus: number,
  initialUrl: UrlString,
  base: RouterOptions['base'],
  prefetch: RouterOptions['prefetch'],
  transformer: RouterOptions['transformer'],
}

export function getRouterOptions(options: RouterOptions = {}): ResolvedRouterOptions {
  const historyMode = options.historyMode ?? DEFAULT_HISTORY_MODE
  const ssr = options.ssr ?? DEFAULT_SSR

  return {
    initialUrl: getInitialUrl(options.initialUrl, historyMode),
    historyMode,
    ssr,
    hydrate: getHydrateOption(options, ssr),
    base: options.base,
    prefetch: options.prefetch,
    transformer: options.transformer,
    navigation: options.navigation ?? DEFAULT_NAVIGATION,
    viewTransition: options.viewTransition ?? DEFAULT_VIEW_TRANSITION,
    rejections: options.rejections ?? DEFAULT_REJECTIONS,
    removeTrailingSlashes: options.removeTrailingSlashes ?? DEFAULT_REMOVE_TRAILING_SLASHES,
    redirectStatus: options.redirectStatus ?? DEFAULT_REDIRECT_STATUS,
    defaultStatus: options.defaultStatus ?? DEFAULT_STATUS,
    defaultRejectionStatus: getDefaultRejectionStatusOption(options),
    isGlobalRouter: options.isGlobalRouter ?? DEFAULT_IS_GLOBAL_ROUTER,
  }
}

function getHydrateOption(options: RouterOptions, ssr: boolean): boolean {
  if (ssr) {
    return false
  }

  return options.hydrate ?? DEFAULT_HYDRATE
}

function getDefaultRejectionStatusOption(options: RouterOptions): number {
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- Support the legacy option.
  return options.defaultStatus ?? options.rejectStatus ?? DEFAULT_STATUS
}
