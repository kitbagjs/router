import { Component, InjectionKey } from 'vue'
import { createComponentPropsWrapper } from './component'
import { RouteViews } from '@/types/routeViews'
import { Router } from '@/types/router'
import { createRouterView } from '@/components/routerView'

export type ComponentsStore = {
  getRouteComponents: (id: string, views: RouteViews) => Record<string, Component>,
}

export function createComponentsStore<TRouter extends Router>(routerKey: InjectionKey<TRouter>): ComponentsStore {
  const store = new Map<string, Record<string, Component>>()

  const getRouteComponents: ComponentsStore['getRouteComponents'] = (id, views) => {
    const existing = store.get(id)

    if (existing) {
      return existing
    }

    const components = getComponentsForViews(routerKey, id, views)

    store.set(id, components)

    return components
  }

  return {
    getRouteComponents,
  }
}

function getComponentsForViews(routerKey: InjectionKey<Router>, id: string, views: RouteViews): Record<string, Component> {
  const components = Object.entries(views)

  if (components.length === 0) {
    const component = createRouterView(routerKey)

    return { default: createComponentPropsWrapper(routerKey, { id, name: 'default', component }) }
  }

  return Object.fromEntries(
    components.map(([name, { component }]) => [name, createComponentPropsWrapper(routerKey, { id, name, component })]),
  )
}
