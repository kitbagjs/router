import { createResolvedRouteDefinition } from '@/services/createResolvedRouteDefinition'
import { isRejection, Rejection } from '@/types/rejection'
import { ResolvedRejection, ResolvedRoute, ResolvedRouteInternal } from '@/types/resolved'
import { UrlString } from '@/types/urlString'
import { getRejectionCanonical } from '@/utilities/getRejectionCanonical'
import { getRejectionSource } from '@/utilities/getRejectionSource'
import { getRejectionState } from '@/utilities/getRejectionState'
import { getRejectionStatus } from '@/utilities/getRejectionStatus'

type ResolvedRejectionOptions = {
  href: UrlString,
  state?: unknown,
  defaultRejectionStatus: number,
  source?: ResolvedRoute | null,
}

type ResolvedRejectionInternal = ResolvedRejection & ResolvedRouteInternal

export function createResolvedRejection(rejection: Rejection, options: ResolvedRejectionOptions): ResolvedRejectionInternal {
  if (!isRejection(rejection)) {
    throw new TypeError('Expected a rejection created by createRejection')
  }

  const { href, state, defaultRejectionStatus } = options
  const source = getRejectionSource(options.source)
  const definition = createResolvedRouteDefinition(rejection, { href })

  const resolved: ResolvedRejectionInternal = {
    ...definition,
    kind: 'rejection',
    source,
    status: getRejectionStatus(rejection, defaultRejectionStatus),
    canonical: getRejectionCanonical(source, href),
    state: getRejectionState(state),
    getTitle: () => definition.getRouteTitle(resolved),
  }

  return resolved
}
