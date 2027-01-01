import { ComponentPublicInstance, inject, InjectionKey } from 'vue'
import { createRouterKeyStore } from '@/services/createRouterKeyStore'
import { Router } from '@/types/router'

export type RouterSuspenseErrorKind = 'props' | 'loader'

export type RouterSuspenseContext = {
  captureError: (error: unknown, source: ComponentPublicInstance | null) => false | void,
  reportError: (error: unknown, kind: RouterSuspenseErrorKind) => boolean,
}

export const getRouterSuspenseInjectionKey = createRouterKeyStore<RouterSuspenseContext>()

export function createUseRouterSuspense(routerKey: InjectionKey<Router>): () => RouterSuspenseContext | undefined {
  const key = getRouterSuspenseInjectionKey(routerKey)

  return () => inject(key, undefined)
}
