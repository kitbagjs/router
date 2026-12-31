import { ResolvedUrlRoute } from '@/types/resolved'
import { UrlString } from '@/types/urlString'

export function getRejectionCanonical(source: ResolvedUrlRoute | null, href: UrlString): UrlString {
  if (source === null) {
    return href
  }

  return source.canonical
}
