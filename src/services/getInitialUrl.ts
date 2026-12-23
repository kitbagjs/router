import { InitialRouteMissingError } from '@/errors/initialRouteMissingError'
import { RouterHistoryMode } from '@/services/createRouterHistory'
import { asUrlString, UrlString } from '@/types/urlString'
import { isBrowser } from '@/utilities/isBrowser'

export function getInitialUrl(initialUrl?: string, mode?: RouterHistoryMode): UrlString {
  if (initialUrl) {
    return asUrlString(initialUrl)
  }

  if (isBrowser()) {
    if (mode === 'hash') {
      return asUrlString(getHashUrl(window.location))
    }

    return asUrlString(window.location.toString())
  }

  throw new InitialRouteMissingError()
}

/**
 * Keeps the page's origin so the router knows its host, unless the page has none (`file://`, sandboxed
 * iframes), where `origin` is "null".
 */
function getHashUrl({ origin, hash }: Location): string {
  const path = getHashPath(hash)

  if (!origin.startsWith('http')) {
    return path
  }

  return `${origin}${path}`
}

function getHashPath(hash: string): string {
  const path = hash.slice(1)

  if (path.startsWith('/')) {
    return path
  }

  return `/${path}`
}
