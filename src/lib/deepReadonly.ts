/**
 * Compile-time read-only view of a value and everything reachable from it.
 * Functions are kept callable as they are; arrays become readonly arrays.
 * It adds no runtime freezing, so the owner can still update the value in place.
 */
export type DeepReadonly<T> = T extends (...args: never[]) => unknown
  ? T
  : T extends readonly (infer Item)[]
    ? readonly DeepReadonly<Item>[]
    : T extends object
      ? { readonly [Key in keyof T]: DeepReadonly<T[Key]> }
      : T;
