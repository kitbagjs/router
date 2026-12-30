/**
 * Thrown when the current route does not match what `useRoute` expects.
 * @group Errors
 */
export class UseRouteInvalidError extends Error {
  /**
   * @param expected - The expected name or kind.
   * @param actual - The current name or kind.
   */
  public constructor(expected: string, actual: string) {
    super(`useRoute expected "${expected}", received "${actual}"`)
  }
}
