import { CallbackContextReject } from '@/types/callbackContext'
import { ContextError } from './contextError'

export class ContextRejectionError extends ContextError {
  public response: CallbackContextReject

  public constructor(name: string) {
    super('Uncaught ContextRejectionError')

    this.response = { status: 'REJECT', name }
  }
}
