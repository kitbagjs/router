import { Route, Routes } from '@/types/route'
import { DefaultNotFound, Rejection, Rejections } from '@/types/rejection'

/**
 * Includes statically declared context destinations and the default NotFound unless overridden.
 */
type ContextDestinations<TRoute extends Route, TSeen extends string = never> = TRoute extends Route
  ? string extends TRoute['name'] ? TRoute
    : TRoute['name'] extends TSeen ? never
      : TRoute | ContextDestinations<Extract<TRoute['context'][number], Route>, TSeen | TRoute['name']>
  : never

export type RouterDestinations<TRoutes extends Routes, TRejections extends Rejections> = Routes extends TRoutes ? Routes
  : (ContextDestinations<TRoutes[number] | TRejections[number]> | (Extract<ContextDestinations<TRoutes[number] | TRejections[number]>, { name: 'NotFound' }> extends never ? DefaultNotFound : never))[]

export type RouterRejectionDefinitions<TRoutes extends Routes, TRejections extends Rejections> = Routes extends TRoutes ? Rejections
  : Extract<ContextDestinations<TRoutes[number] | TRejections[number]>, Rejection>[]

export type RouterSourceDefinitions<TRoutes extends Routes, TRejections extends Rejections> = Routes extends TRoutes ? Route
  : Exclude<ContextDestinations<TRoutes[number] | TRejections[number]>, { kind: 'rejection' }>
