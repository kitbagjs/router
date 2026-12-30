import { computed, ComputedRef, InjectionKey } from 'vue'
import { createUseView } from '@/compositions/useView'
import { Param } from '@/types/param'
import { Router } from '@/types/router'

type UseParam<T> = {
  value: ComputedRef<T | undefined>,
  values: ComputedRef<T[]>,
}

export function createUseParam<TRouter extends Router>(routerKey: InjectionKey<TRouter>): <T>(param: Param<T>) => UseParam<T> {
  const useView = createUseView(routerKey)

  return <T>(param: Param<T>): UseParam<T> => {
    const { route } = useView()

    return {
      value: computed(() => route.getParam(param)),
      values: computed(() => route.getAllParams(param)),
    }
  }
}
