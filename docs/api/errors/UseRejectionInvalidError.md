# Errors: UseRejectionInvalidError

Thrown when the current route does not match what `useRejection` expects.

## Extends

- `Error`

## Constructors

### Constructor

```ts
new UseRejectionInvalidError(expected, actual): UseRejectionInvalidError;
```

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `expected` | `string` | The expected name or kind. |
| `actual` | `string` | The current name or kind. |

#### Returns

`UseRejectionInvalidError`

#### Overrides

`Error.constructor`

## Methods

### isError()

```ts
static isError(error): error is Error;
```

Indicates whether the argument provided is a built-in Error instance or not.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `error` | `unknown` |

#### Returns

`error is Error`

#### Inherited from

`Error.isError`

## Properties

| Property | Type | Inherited from |
| ------ | ------ | ------ |
| <a id="cause"></a> `cause?` | `unknown` | `Error.cause` |
| <a id="message"></a> `message` | `string` | `Error.message` |
| <a id="name"></a> `name` | `string` | `Error.name` |
| <a id="stack"></a> `stack?` | `string` | `Error.stack` |
