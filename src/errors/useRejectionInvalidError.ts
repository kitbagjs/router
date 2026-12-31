/**
 * Thrown when the current route does not match what `useRejection` expects.
 * @group Errors
 */
export class UseRejectionInvalidError extends Error {
  /**
   * @param expected - The expected name or kind.
   * @param actual - The current name or kind.
   */
  public constructor(expected: string, actual: string) {
    super(`useRejection expected "${expected}", received "${actual}"`)
  }
}
