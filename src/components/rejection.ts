import { Component, defineComponent, h } from 'vue'

export function genericRejection(name: string): Component {
  return defineComponent(() => {
    return () => h('h1', name)
  }, {
    name,
    props: [],
  })
}
