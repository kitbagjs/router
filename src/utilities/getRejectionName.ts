import { RejectionNameOptions } from '@/types/rejection'

export function getRejectionName(options: RejectionNameOptions): string {
  if ('name' in options) {
    return options.name
  }

  // eslint-disable-next-line @typescript-eslint/no-deprecated -- Support the legacy option.
  return options.type
}
