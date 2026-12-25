import { BuiltInRejectionType, Rejections, RejectionType } from '@/types/rejection'
import { ResolvedRejection, ResolvedRoute } from '@/types/resolved'

export type RouterReject<TRejections extends Rejections | undefined> = <TSource extends (RejectionType<TRejections> | BuiltInRejectionType)>(name: TSource) => Promise<void>

/**
 * The rejection being navigated to and the previously committed route.
 */
export type RejectContext = {
  to: ResolvedRejection,
  from: ResolvedRoute | null,
}
