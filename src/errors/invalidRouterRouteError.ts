export class InvalidRouterRouteError extends TypeError {
  public constructor() {
    super('Expected a router route for this router')
  }
}
