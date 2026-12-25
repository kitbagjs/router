import { LiteralParam, ParamOptions, ParamGetSetOptions, ParamGetter } from '@/types/paramTypes'
import { StandardSchemaV1 } from '@standard-schema/spec'

export const paramStart = '['
export type ParamStart = typeof paramStart
export const paramEnd = ']'
export type ParamEnd = typeof paramEnd

export type ParamValues = Record<string, unknown>

/**
 * Determines if a given value is not a constructor for String, Boolean, Date, or Number.
 * @param value - The value to check.
 * @returns True if the value is not a constructor function for String, Boolean, Date, or Number.
 */
function isNotConstructor(value: ParamOptions): boolean {
  return value !== String && value !== Boolean && value !== Number && value !== Date
}

/**
 * Type guard to check if a value conforms to the ParamGetter type.
 * @param value - The value to check.
 * @returns True if the value is a function that is not a constructor.
 */
export function isParamGetter(value: ParamOptions): value is ParamGetter {
  return typeof value === 'function' && isNotConstructor(value)
}

/**
 * Type guard to check if a value conforms to the ParamGetSetOptions type.
 * @param value - The value to check.
 * @returns True if the value is an object with both 'get' and 'set' functions defined.
 */
export function isParamGetSetOptions(value: ParamOptions): value is ParamGetSetOptions {
  return typeof value === 'object'
    && 'get' in value
    && typeof value.get === 'function'
    && 'set' in value
    && typeof value.set === 'function'
}

/**
 * Type guard to check if a value conforms to the LiteralParam type.
 * @param value - The value to check.
 * @returns True if the value is a string, number, or boolean.
 */
export function isLiteralParam(value: ParamOptions): value is LiteralParam {
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
}

/**
 * Extracts the parameter name from a string, handling optional parameters denoted by a leading '?'.
 * @template TParam - The string from which to extract the parameter name.
 * @returns The extracted parameter name, or never if the parameter string is empty.
 */
export type ExtractParamName<
  TParam extends PropertyKey
> = TParam extends string
  ? TParam extends `?${infer Param}`
    ? Param extends ''
      ? never
      : Param extends `${infer Name}*`
        ? Name
        : Param
    : TParam extends ''
      ? never
      : TParam extends `${infer Name}*`
        ? Name
        : TParam
  : never

/**
 * Extracts the actual type from a parameter type, handling getters and setters.
 * @template TParamOptions - The parameter type.
 * @returns The extracted type, or 'string' as a fallback.
 */
export type ExtractParamType<TParamOptions extends ParamOptions> = ParamOptions extends TParamOptions
  ? unknown
  : TParamOptions extends ParamGetSetOptions<infer Type>
    ? Type
    : TParamOptions extends DateConstructor
      ? Date
      : TParamOptions extends JSON
        ? unknown
        : TParamOptions extends StandardSchemaV1
          ? StandardSchemaV1.InferOutput<TParamOptions>
          : TParamOptions extends ParamGetter
            ? ReturnType<TParamOptions>
            : TParamOptions extends LiteralParam
              ? TParamOptions
              : string

export type ParamIsOptional<TParam extends string> = TParam extends `?${string}` ? true : false
export type ParamIsGreedy<TParam extends string> = TParam extends `${string}*` ? true : false

export type ParamIsOptionalOrHasDefault<TParamName extends string, TParamOptions extends ParamOptions | undefined> = ParamIsOptional<TParamName> extends true
  ? true
  : TParamOptions extends Required<ParamGetSetOptions>
    ? true
    : false
