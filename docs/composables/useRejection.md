# useRejection

`useRejection` is the hook version of [`isRejection`](/api/type-guards/isRejection). Instead of returning a boolean, it returns the current reactive [rejection](/advanced-concepts/rejections).

Inside a rejection component, `useRejection()` follows the nearest `RouterView`. A view cached by `KeepAlive` retains its last rejection until it becomes active again.

```ts
import { useRejection } from '@kitbag/router'

const rejection = useRejection()
```

Pass a name to narrow the rejection type. The name must match exactly.

```ts
const rejection = useRejection('NotFound')
```

`useRejection` throws [`UseRejectionInvalidError`](/api/errors/UseRejectionInvalidError) if a regular route is active or the name doesn't match. It checks at setup and whenever the view’s route changes.

Use [`useRoute`](/composables/useRoute) in a route component or [`useRouter().route`](/composables/useRouter) in a component that handles both.
