# useRoute

Returns the current route. See ['RouterRoute'](/api/types/RouterRoute) for more information.

```ts
import { useRoute } from '@kitbag/router'

const route = useRoute()
```

This composable can also be used to narrow the type of the route by passing in the name of the expected route. It works the same way as the [`isRoute`](/api/type-guards/isRoute.html) type guard. `useRoute` throws [`UseRouteInvalidError`](/api/errors/UseRouteInvalidError.html) if the name doesn't match or a rejection is active. For rejections, use [`useRejection`](/composables/useRejection) instead.

```ts
const route = useRoute('profile')
```

## Exact

The route will be a union of all possible routes as long as the name matches any of the matches in the current route. This includes any parent routes. To match a specific route, you can use the `exact` option.

```ts
const route = useRoute('profile', { exact: true })
```

Read more about [route narrowing](/advanced-concepts/route-narrowing.md).
