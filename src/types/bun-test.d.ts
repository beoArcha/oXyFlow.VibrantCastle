/**
 * Ambient type definitions for Bun's native test runner (bun:test).
 * Provides strongly-typed matchers (including Jest/Bun extended matchers),
 * test lifecycle hooks, and mock utilities.
 */

declare module "bun:test" {
  export interface BunMatcher<T = unknown> {
    toBe(expected: unknown, message?: string): void;
    toEqual(expected: unknown, message?: string): void;
    toStrictEqual(expected: unknown, message?: string): void;
    toBeDefined(message?: string): void;
    toBeUndefined(message?: string): void;
    toBeNull(message?: string): void;
    toBeTruthy(message?: string): void;
    toBeFalsy(message?: string): void;
    toBeNaN(message?: string): void;
    toBeArray(message?: string): void;
    toBeBoolean(message?: string): void;
    toBeNumber(message?: string): void;
    toBeString(message?: string): void;
    toBeFunction(message?: string): void;
    toBeEmpty(message?: string): void;
    toBeNil(message?: string): void;
    toBeGreaterThan(expected: number | bigint, message?: string): void;
    toBeGreaterThanOrEqual(expected: number | bigint, message?: string): void;
    toBeLessThan(expected: number | bigint, message?: string): void;
    toBeLessThanOrEqual(expected: number | bigint, message?: string): void;
    toBeCloseTo(expected: number, precision?: number, message?: string): void;
    toBeInstanceOf(expected: abstract new (...args: never[]) => unknown, message?: string): void;
    toContain(expected: unknown, message?: string): void;
    toContainEqual(expected: unknown, message?: string): void;
    toHaveLength(expected: number, message?: string): void;
    toHaveProperty(keyPath: string | readonly string[], value?: unknown, message?: string): void;
    toMatch(expected: string | RegExp, message?: string): void;
    toMatchObject(expected: object, message?: string): void;
    toThrow(expected?: string | RegExp | Error | (new (...args: never[]) => unknown)): void;
    toThrowError(expected?: string | RegExp | Error | (new (...args: never[]) => unknown)): void;
    toHaveBeenCalled(): void;
    toHaveBeenCalledTimes(expected: number): void;
    toHaveBeenCalledWith(...expected: unknown[]): void;
    toHaveBeenLastCalledWith(...expected: unknown[]): void;
    toHaveBeenNthCalledWith(n: number, ...expected: unknown[]): void;
    toHaveReturned(): void;
    toHaveReturnedTimes(expected: number): void;
    toHaveReturnedWith(expected: unknown): void;
    toHaveLastReturnedWith(expected: unknown): void;
    toHaveNthReturnedWith(n: number, expected: unknown): void;
    not: BunMatcher<T>;
    resolves: BunMatcher<T>;
    rejects: BunMatcher<T>;
  }

  export type Mock<T extends (...args: never[]) => unknown = (...args: unknown[]) => unknown> = T & {
    mock: {
      calls: Parameters<T>[];
      results: { type: "return" | "throw"; value: unknown }[];
      instances: unknown[];
    };
    mockClear(): void;
    mockReset(): void;
    mockRestore(): void;
    mockImplementation(fn: (...args: Parameters<T>) => ReturnType<T>): Mock<T>;
    mockImplementationOnce(fn: (...args: Parameters<T>) => ReturnType<T>): Mock<T>;
    mockReturnValue(val: ReturnType<T>): Mock<T>;
    mockReturnValueOnce(val: ReturnType<T>): Mock<T>;
    mockResolvedValue(val: Awaited<ReturnType<T>>): Mock<T>;
    mockResolvedValueOnce(val: Awaited<ReturnType<T>>): Mock<T>;
    mockRejectedValue(val: unknown): Mock<T>;
    mockRejectedValueOnce(val: unknown): Mock<T>;
  };

  export function describe(name: string, fn: () => void): void;
  export namespace describe {
    export function only(name: string, fn: () => void): void;
    export function skip(name: string, fn: () => void): void;
    export function todo(name: string): void;
    export function each<T extends readonly [unknown, ...unknown[]]>(
      table: readonly T[]
    ): (name: string, fn: (...args: T) => void | Promise<void>) => void;
    export function each<T>(table: readonly T[]): (name: string, fn: (arg: T) => void | Promise<void>) => void;
  }

  export function it(name: string, fn: () => void | Promise<void>, timeout?: number): void;
  export namespace it {
    export function only(name: string, fn: () => void | Promise<void>): void;
    export function skip(name: string, fn: () => void | Promise<void>): void;
    export function todo(name: string): void;
    export function each<T extends readonly [unknown, ...unknown[]]>(
      table: readonly T[]
    ): (name: string, fn: (...args: T) => void | Promise<void>) => void;
    export function each<T>(table: readonly T[]): (name: string, fn: (arg: T) => void | Promise<void>) => void;
  }

  export const test: typeof it;

  export function expect<T = unknown>(actual: T): BunMatcher<T>;

  export function beforeAll(fn: () => void | Promise<void>): void;
  export function beforeEach(fn: () => void | Promise<void>): void;
  export function afterAll(fn: () => void | Promise<void>): void;
  export function afterEach(fn: () => void | Promise<void>): void;

  export function spyOn<T extends object, K extends keyof T>(
    obj: T,
    method: K
  ): T[K] extends (...args: never[]) => unknown ? Mock<T[K]> : Mock<(...args: unknown[]) => unknown>;

  export function mock<T extends (...args: never[]) => unknown>(fn: T): Mock<T>;
  export function mock(fn?: undefined): Mock<(...args: unknown[]) => unknown>;
  export namespace mock {
    export function module(specifier: string, factory: () => unknown): void;
    export function restore(): void;
  }
}

// Ambient global test flag for React 19 act() environment
// eslint-disable-next-line no-var
declare var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
