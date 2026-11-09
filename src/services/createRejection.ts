import { Rejection, RejectionOptions, RejectionWithMethods } from '@/types/rejection'
import { createRouteDefinition } from '@/services/createRouteDefinition'
import { withRouteMethods } from '@/services/withRouteMethods'
import { Route, RouteInternal } from '@/types/route'
import { addViewToMatch } from '@/services/addView'
import { getRejectionName } from '@/utilities/getRejectionName'
import { getRejectionView } from '@/utilities/getRejectionView'

export function createRejection<const TOptions extends RejectionOptions>(options: TOptions): RejectionWithMethods<TOptions>

export function createRejection(options: RejectionOptions): Route {
  const name = getRejectionName(options)
  const { route, hooks } = createRouteDefinition({ ...options, name })
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- Support the legacy component option.
  const view = getRejectionView(name, options.component)

  const rejection: Rejection & RouteInternal = {
    ...route,
    kind: 'rejection',
    type: name,
    status: options.status,
    matches: route.matches.map((match) => addViewToMatch({ ...match, kind: 'rejection' }, view)),
  }

  return withRouteMethods(rejection, hooks)
}
