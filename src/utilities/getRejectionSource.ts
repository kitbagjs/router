import { ResolvedRoute, ResolvedUrlRoute } from '@/types/resolved'

export function getRejectionSource(route: ResolvedRoute | null = null): ResolvedUrlRoute | null {
  if (route === null) {
    return null
  }

  if (route.kind === 'rejection') {
    return route.source
  }

  return route
}
