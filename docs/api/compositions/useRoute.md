# Compositions: useRoute

```ts
const useRoute: RouterAssets<RegisteredRouter>["useRoute"];
```

The hook version of [`isRoute`](/api/type-guards/isRoute). Returns the current route instead of a boolean.
The route is checked at setup and whenever the view’s route changes.

## Param

**routeName**

Optional route name. Parent routes match by default.

## Param

**options**

Set `exact` to `true` to match only the current route.

## Returns

The reactive route, narrowed by name if provided.

## Throws

If a rejection is active or the name does not match.
