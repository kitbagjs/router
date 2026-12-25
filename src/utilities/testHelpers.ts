import { createRoute } from '@/services/createRoute'
import { DEFAULT_STATUS } from '@/utilities/getRouterOptions'

export const resolveOptions = { defaultStatus: DEFAULT_STATUS }

export const random = {
  number(options: { min?: number, max?: number } = {}): number {
    const { min, max } = { min: 0, max: 1, ...options }
    const randomNumber = Math.floor(Math.random() * (max - min + 1)) + min

    return randomNumber
  },
}

export function getError(callback: () => any): unknown {
  try {
    callback()
  } catch (error) {
    return error
  }

  throw new Error('callback given to getError ran without throwing an error')
}

export const component = { template: '<div>This is component</div>' }

const parentA = createRoute({
  name: 'parentA',
  path: '/parentA/[paramA]',
})

const childA = createRoute({
  parent: parentA,
  name: 'parentA.childA',
  path: '/childA/[?paramB]',
})

const childB = createRoute({
  parent: parentA,
  name: 'parentA.childB',
  path: '/childB/[paramD]',
}).addView(component)

const grandChild = createRoute({
  parent: childA,
  name: 'parentA.childA.grandChildA',
  path: '/[paramC]',
}).addView(component)

export const routes = [
  parentA,
  childA,
  childB,
  grandChild,
  createRoute({
    name: 'parentB',
    path: '/parentB',
  }).addView(component),
  createRoute({
    name: 'parentC',
    path: '/',
  }).addView(component),
] as const
