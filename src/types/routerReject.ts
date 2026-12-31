import { BuiltInRejectionType, Rejections, RejectionType } from '@/types/rejection'
import { ResolvedRoute } from '@/types/resolved'

export type RouterReject<TRejections extends Rejections | undefined> = <TSource extends (RejectionType<TRejections> | BuiltInRejectionType)>(name: TSource) => Promise<void>

/**
 * The routes a rejection happened between, which rejection hooks are given.
 */
export type RejectContext = {
  to: ResolvedRoute | null,
  from: ResolvedRoute | null,
}
