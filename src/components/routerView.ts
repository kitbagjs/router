import { createUseComponentsStore } from '@/compositions/useComponentsStore'
import { createUseView } from '@/compositions/useView'
import { createUseRouter } from '@/compositions/useRouter'
import { createUseRouterDepth } from '@/compositions/useRouterDepth'
import { RouterRoute } from '@/types/routerRoute'
import { Router } from '@/types/router'
import { getRouterSuspenseInjectionKey } from '@/compositions/useRouterSuspense'
import { defineComponent, EmitsOptions, h, inject, InjectionKey, onMounted, onServerPrefetch, SetupContext, SlotsType, VNode } from 'vue'

export type RouterViewProps = {
  name?: string,
}

type RouterViewSlots = {
  default?: (props: {
    route: RouterRoute,
    component: VNode | null,
  }) => VNode,
}

// Inferring the return type of the component is more accurate than defining it manually
// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
export function createRouterView<TRouter extends Router>(routerKey: InjectionKey<TRouter>) {
  const useView = createUseView(routerKey)
  const useRouter = createUseRouter(routerKey)
  const useRouterDepth = createUseRouterDepth(routerKey)
  const useComponentsStore = createUseComponentsStore(routerKey)

  return defineComponent((props: RouterViewProps, context: SetupContext<EmitsOptions, SlotsType<RouterViewSlots>>) => {
    const { route, navigation } = useView()
    const router = useRouter()
    const depth = useRouterDepth({ increment: true })
    const boundary = inject(getRouterSuspenseInjectionKey(routerKey), null)

    let mounted = false

    if (boundary) {
      onMounted(() => {
        mounted = true
      })
    }

    onServerPrefetch(async () => {
      await router.start()
    })

    const { getRouteComponents } = useComponentsStore()

    function renderView(attrs?: SetupContext['attrs']): VNode | null {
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

      return h(components[name], { ...attrs, viewNavigation: navigation.value })
    }

    return () => {
      if (boundary && !context.slots.default) {
        return boundary.suspend(renderView(context.attrs), mounted)
      }

      const component = renderView()

      if (context.slots.default) {
        return context.slots.default({
          route,
          component,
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
