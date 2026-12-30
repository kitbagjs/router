import { createUseComponentsStore } from '@/compositions/useComponentsStore'
import { createUseRejection } from '@/compositions/useRejection'
import { createUseView } from '@/compositions/useView'
import { createUseRouter } from '@/compositions/useRouter'
import { createUseRouterDepth } from '@/compositions/useRouterDepth'
import { RouterRejection } from '@/types/rejection'
import { RouterRoute } from '@/types/routerRoute'
import { Router } from '@/types/router'
import { defineComponent, EmitsOptions, h, InjectionKey, onServerPrefetch, SetupContext, SlotsType, UnwrapRef, VNode } from 'vue'

export type RouterViewProps = {
  name?: string,
}

type RouterViewSlots = {
  default?: (props: {
    route: RouterRoute,
    component: VNode | null,
    rejection: UnwrapRef<RouterRejection>,
  }) => VNode,
}

// Inferring the return type of the component is more accurate than defining it manually
// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
export function createRouterView<TRouter extends Router>(routerKey: InjectionKey<TRouter>) {
  const useView = createUseView(routerKey)
  const useRouter = createUseRouter(routerKey)
  const useRejection = createUseRejection(routerKey)
  const useRouterDepth = createUseRouterDepth(routerKey)
  const useComponentsStore = createUseComponentsStore(routerKey)

  return defineComponent((props: RouterViewProps, context: SetupContext<EmitsOptions, SlotsType<RouterViewSlots>>) => {
    const { route, navigation } = useView()
    const router = useRouter()
    const rejection = useRejection()
    const depth = useRouterDepth({ increment: true })

    onServerPrefetch(async () => {
      await router.start()
    })

    const { getRouteComponents } = useComponentsStore()

    function renderView(): VNode | null {
      if (!router.started.value) {
        return null
      }

      const match = navigation.value?.route?.matches.at(depth)

      if (!match) {
        return null
      }

      const name = props.name ?? 'default'

      const components = getRouteComponents(match.id, match.views)

      if (!Object.hasOwn(components, name)) {
        return null
      }

      return h(components[name], { viewNavigation: navigation.value })
    }

    return () => {
      const component = renderView()

      if (context.slots.default) {
        return context.slots.default({
          route,
          component,
          rejection: rejection.value,
        })
      }

      return component
    }
  }, {
    name: 'RouterView',
    // The prop types are defined above. Vue requires manually defining the prop names themselves here to distinguish from attrs
    // eslint-disable-next-line vue/require-prop-types
    props: ['name'],
  })
}
