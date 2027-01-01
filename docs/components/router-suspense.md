# RouterSuspense

::: warning Deprecated
Use Vue's [Suspense](https://vuejs.org/guide/built-ins/suspense) for loading and
[onErrorCaptured](https://vuejs.org/api/composition-api-lifecycle#onerrorcaptured) for errors.
`RouterSuspense` is still available for existing apps.
:::

## Migrating to Vue

Put `Suspense` inside the `RouterView` slot so the route component is its direct child. To handle
errors from a props getter or an awaited loader, call `onErrorCaptured` in a parent component.
Return `false` only for errors you handle. Other errors can then reach an ancestor or the app's error handler.

Choose the smallest part of the page that needs to be replaced. If a chart can't load, show a
fallback for the chart. If saving a form fails, handle the failure in the submit handler so the
user can keep editing. For inline loader errors, use [useLoader](/composables/useLoader) without awaiting it.

Vue doesn't clear your error state when the router navigates. If you rely on automatic recovery,
keep using `RouterSuspense` until you have a reset strategy. Watching the URL alone misses
same-URL refreshes, and clearing the error before navigation succeeds also clears it on an abort.

## Existing usage

`RouterSuspense` provides loading and error states for async content and automatically detects errors
from [props getters](/core-concepts/component-props) and awaited
[useLoader](/composables/useLoader#awaiting-data) calls. To catch errors unrelated to routing, use the
`catch` prop.

```vue
<template>
  <RouterSuspense>
    <RouterView />

    <template #fallback>
      <p>Loading…</p>
    </template>

    <template #error="{ error }">
      <p>Unable to load this page: {{ error }}</p>
    </template>
  </RouterSuspense>
</template>
```

## Props

| Prop | Required | Type | Default | Description |
| --- | --- | --- | --- | --- |
| loaders | false | `boolean` | `true` | Includes awaited `useLoader` errors |
| props | false | `boolean` | `true` | Includes route props getter errors |
| catch | false | `boolean` or `(error: unknown) => boolean` | `false` | Includes all component errors when true, or only errors matching the predicate |

```vue
<script setup lang="ts">
import { ExpectedError } from './errors'

const catchError = (error: unknown) => error instanceof ExpectedError
</script>

<template>
  <RouterSuspense :catch="catchError">
    <RouterView />
  </RouterSuspense>
</template>
```

## Recovery

Call `router.refresh()` to restart the current route and render the content again, including when the
URL has not changed.

```vue
<script setup lang="ts">
import { useRouter } from '@kitbag/router'

const router = useRouter()
</script>

<template>
  <RouterSuspense>
    <RouterView />

    <template #error>
      <p>Unable to load this page.</p>
      <button @click="router.refresh()">Try again</button>
    </template>
  </RouterSuspense>
</template>
```
