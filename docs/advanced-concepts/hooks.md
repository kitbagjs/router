# Hooks

Hooks offer a way to register callbacks on router lifecycle events.  

```ts
const route = createRoute({...})
  .onAfterRouteEnter((to, context) => {
    ...
  })
```

## Lifecycle

### Before Hooks

- **onBeforeRouteEnter:** Triggered before a route gets mounted.
- **onBeforeRouteUpdate:** Triggered before a route changes. Specifically when the route changed but that parent or child didn’t.
- **onBeforeRouteLeave:** Triggered before a route is about to be unmounted

### After Hooks

- **onAfterRouteLeave:** Triggered after a route is left.
- **onAfterRouteUpdate:** Triggered after a route changes. Specifically when the route changed but that parent or child didn’t.
- **onAfterRouteEnter:** Triggered after a route is entered.

### On Error

- **onError** Triggered whenever an unexpected error is thrown. Error hooks are run in the order they were registered. The hook is provided both the error and the [error context](/advanced-concepts/hooks#error-context).

### On Rejection

- **onRejection** Triggered whenever a rejection is triggered. Rejection hooks are run in the order they were registered. The hook is provided both the rejection and the [rejection context](/advanced-concepts/hooks#rejection-context).

## Context

The router provides `to` and a `context` argument to your hook callback. The context will always include:

| Property | Description |
| ---- | ---- |
| lifecycle | `'before'` or `'after'`, depending on the hook's lifecycle. |
| from | What was the route prior to the hook's execution |
| push | Convenient way to move the user from wherever they were to a new route. |
| replace | Same as push, but with `options: { replace: true }`. |
| reject | Trigger a [rejection](/advanced-concepts/rejections) for the router to handle |
| signal | An `AbortSignal` that aborts when the router navigates away from the route. |

If the hooks lifecycle is a [before](/advanced-concepts/hooks#before-hooks) hook, you'll also have access to the following property in your context:

| Property | Description |
| ---- | ---- |
| abort | Stops the router from continuing with route change |

### Error Context

If the hook is `onError`, you'll also have access to the following properties in your context:

| Property | Description |
| ---- | ---- |
| to | What was the destination route prior to the error being thrown |
| source | String value indicating where the error occurred. Possible values are `'props'`, `'loader'`, `'hook'`, and `'component'` |

### Rejection Context

`onRejection` runs before navigation guards, even if a guard later cancels the navigation. It also runs when hydrating a rejection rendered on the server.

| Property | Description |
| ---- | ---- |
| `to` | The resolved rejection the router is navigating to. |
| `to.source` | The original route that was rejected, or `null` if no route matched. Rejecting again preserves the original source. |
| `from` | The current committed route or rejection, or `null` before the first navigation commits. |

For example, if a guard rejects a navigation from `home` to `billing` with `Denied`, then `to.name` is `'Denied'`, `to.source?.name` is `'billing'`, and `from?.name` is `'home'`. If you previously read `to` to identify the attempted route, use `to.source` instead.

<aside class="version-note" role="note">

**Version note:** Leave and error hooks lost `update` and gained nullable destinations in [0.26.0](/upgrading/0.26.0#leave-and-error-hook-context).

</aside>

## Levels

Hooks can be registered **globally**, on your **route**, or from within a **component**. This is useful for both providing the most convenient devx, but also can be a useful tool for ensuring proper execution order of your business logic.

### Execution Order

1. Global before hooks
2. Route before hooks
3. Component before hooks
4. Component after hooks
5. Route after hooks
6. Global after hooks

### Global

```ts
router.onAfterRouteEnter((to, context) => {
  ...
})
```

### Route

```ts
const route = createRoute({...})
  .onAfterRouteEnter((to, context) => {
    ...
  })
```

<aside class="version-note" role="note">

**Version note:** Hook options were deprecated in [0.20.8](/upgrading/0.20.8#hook-options) and removed in [0.21.0](/upgrading/0.21.0#hook-registration).

</aside>

### Rejection

```ts
rejection.onRejection((rejection, context) => {
  ...
})
```

### Component

In order to register a hook from within a component, you must use the [composition API](https://vuejs.org/guide/extras/composition-api-faq.html#composition-api-faq).

```ts
import { onBeforeRouteLeave } from '@kitbag/router'

onBeforeRouteLeave((to, context) => {
  ...
})
```

:::warning
You cannot register `onBeforeRouteEnter` or `onAfterRouteEnter` hooks from within a component, since the component must have been mounted to discover the hook.
:::

<aside class="version-note" role="note">

**Version note:** The component `onAfterRouteEnter` export was removed in [0.15.3](/upgrading/0.15.3).

</aside>

## Removing Hooks

Use `remove` from the callback context to remove a hook. You can also pass a `signal` option to remove it when an `AbortController` aborts. An already-aborted signal skips registration. Component hooks still unregister automatically on unmount.

```ts
const controller = new AbortController()

const route = createRoute({...})
  .onAfterRouteEnter((to, { remove }) => {
    console.log(to.href)
    remove()
  }, { signal: controller.signal })

controller.abort()
```

<aside class="version-note" role="note">

**Version note:** Route hook methods return the route for chaining since [0.32.0](/upgrading/0.32.0#route-hook-return-values).

</aside>

## Global Injection

Hooks are run within the context of the Vue app the router is installed. This means you can use vue's `inject` function to access global values.

```ts
import { inject } from 'vue'

router.onAfterRouteEnter(() => {
  const value = inject('global')

  ...
})
```

## Reusable Hooks

Use `createHook` to define a hook once and reuse it with before or after hooks on routes or the router. Hooks can be passed [context](/advanced-concepts/context) to enable them to reference other routes and rejections.

```ts
import { createHook } from '@kitbag/router'

const logNavigation = createHook({
  hook: (to, { from }) => {
    console.log('Navigation', {
      from: from?.href,
      to: to?.href,
    })
  },
})
```

Register the created hook on a route or on the router:

```ts
import { createRoute, createRouter } from '@kitbag/router'

const account = createRoute({...})
  .onBeforeRouteEnter(logNavigation)

const router = createRouter([account])

router.onAfterRouteEnter(logNavigation)
```

### Hook Lifecycles

Use `context.lifecycle` to distinguish before and after hooks and access `abort` when it is `'before'`:

```ts
const unsavedChangesHook = createHook({
  hook: (_to, context) => {
    if (context.lifecycle === 'before' && hasUnsavedChanges()) {
      context.abort()
    }
  },
})
```
