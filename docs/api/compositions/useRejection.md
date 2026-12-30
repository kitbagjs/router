# Compositions: useRejection

```ts
const useRejection: RouterAssets<RegisteredRouter>["useRejection"];
```

The hook version of [`isRejection`](/api/type-guards/isRejection). Returns the current rejection instead of a boolean.
The rejection is checked at setup and whenever the view’s route changes.

## Param

**routeName**

Optional rejection name. The name must match exactly.

## Returns

The reactive rejection, narrowed by name if provided.

## Throws

If a regular route is active or the name does not match.
