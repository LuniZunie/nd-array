declare class NDArray<T = unknown> implements Iterable<T | undefined> {
    constructor(...dims: number[]);
    constructor(dims: readonly number[]);

    static from<T>(arr: NDArray.NestedArray<T>): NDArray<T>;

    readonly dims: number[];
    readonly rank: number;
    readonly size: number;

    has(...idx: number[]): boolean;
    get(...idx: number[]): T | undefined;
    set(...args: [...number[], T | undefined]): this;
    fill(val: T | undefined): this;
    clone(): NDArray<T>;
    map<U>(cb: (value: T | undefined, index: number) => U): NDArray<U>;
    coords(k: number): number[];
    toFlat(): (T | undefined)[];
    toNested(): NDArray.NestedArray<T | undefined>;
    [Symbol.iterator](): IterableIterator<T | undefined>;
    entries(): IterableIterator<[number[], T | undefined]>;
}

declare namespace NDArray {
    type NestedArray<T> = ReadonlyArray<T | NestedArray<T>>;
}

export = NDArray;
