import { isRecord } from '@/utilities/guards'

const DEFAULT_STATE = {}

export function getRejectionState(state: unknown): Record<string, unknown> {
  if (isRecord(state)) {
    return state
  }

  return { ...DEFAULT_STATE }
}
