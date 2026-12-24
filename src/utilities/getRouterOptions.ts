import { getInitialUrl } from '@/services/getInitialUrl'
import { RouterOptions } from '@/types/router'
import { UrlString } from '@/types/urlString'

type ResolvedRouterOptions = Required<Omit<RouterOptions, 'rejectStatus' | 'initialUrl' | 'base' | 'prefetch' | 'transformer'>> & {
  initialUrl: UrlString,
  base: RouterOptions['base'],
  prefetch: RouterOptions['prefetch'],
  transformer: RouterOptions['transformer'],
}

export function getRouterOptions(options: RouterOptions = {}): ResolvedRouterOptions {
  const historyMode = options.historyMode ?? 'auto'
  const ssr = options.ssr ?? false

  return {
    initialUrl: getInitialUrl(options.initialUrl, historyMode),
    historyMode,
    ssr,
    hydrate: !ssr && (options.hydrate ?? false),
    base: options.base,
    prefetch: options.prefetch,
    transformer: options.transformer,
    navigation: options.navigation ?? 'progressive',
    viewTransition: options.viewTransition ?? false,
    rejections: options.rejections ?? [],
    removeTrailingSlashes: options.removeTrailingSlashes ?? true,
    redirectStatus: options.redirectStatus ?? 302,
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- Support the legacy option.
    defaultStatus: options.defaultStatus ?? options.rejectStatus ?? 200,
    isGlobalRouter: options.isGlobalRouter ?? true,
  }
}
