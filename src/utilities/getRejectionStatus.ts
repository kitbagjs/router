import { Rejection } from '@/types/rejection'

export function getRejectionStatus(rejection: Rejection, defaultStatus: number): number {
  if (rejection.status == null) {
    return defaultStatus
  }

  return rejection.status
}
