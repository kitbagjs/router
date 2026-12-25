import { Component } from 'vue'
import { genericRejection } from '@/components/rejection'
import { toView, View } from '@/services/addView'

export function getRejectionView(name: string, component?: Component): View {
  const view = component ?? genericRejection(name)

  return toView(view)
}
