"use strict";

class NDArray {
    #dims;
    #strides;
    #data;

    constructor (...dims) {
        if (dims.length === 1 && Array.isArray(dims[0])) dims = dims[0].slice();
        const n = dims.length, strides = new Array(n);
        if (!n) throw new TypeError("NDArray needs at least one dimension");

        let size = 1;
        for (let i = n - 1; i >= 0; i--) {
            const d = dims[i];
            if (!Number.isInteger(d) || d < 0) throw new RangeError(`Invalid dimension ${i}: ${d}`);
            strides[i] = size;
            size *= d;
        }

        this.#dims = dims;
        this.#strides = strides;
        this.#data = new Array(size).fill(undefined);
    }

    static from (arr) {
        const dims = [ ];
        for (let a = arr; Array.isArray(a); a = a[0]) dims.push(a.length);
        const ret = new NDArray(dims), data = ret.#data, n = dims.length;
        let k = 0;

        const walk = (a, d) => {
            if (!Array.isArray(a) || a.length !== dims[d]) throw new RangeError("Ragged array");
            if (d === n - 1) for (let i = 0, len = a.length; i < len; i++) data[k++] = a[i];
            else for (let i = 0, len = a.length; i < len; i++) walk(a[i], d + 1);
        };

        walk(arr, 0);
        return ret;
    }

    static fromFlat (flat, ...dims) {
        if (!flat || !Number.isInteger(flat.length)) throw new TypeError("Expected an array-like");
        const rev = typeof dims[dims.length - 1] === "boolean" ? dims.pop() : false;
        const ret = new NDArray(...dims), data = ret.#data, len = data.length;
        if (flat.length !== len) throw new RangeError(`Expected ${len} elements, got ${flat.length}`);

        if (rev) {
            const p = ret.#perm();
            for (let k = 0; k < len; k++) data[p[k]] = flat[k];
        } else for (let k = 0; k < len; k++) data[k] = flat[k];

        return ret;
    }

    get dims () { return this.#dims.slice(); }
    get rank () { return this.#dims.length; }
    get size () { return this.#data.length; }

    #off (idx) {
        const dims = this.#dims, strides = this.#strides, n = dims.length;
        if (idx.length !== n) throw new TypeError(`Expected ${n} indices, got ${idx.length}`);
        let o = 0;
        for (let i = 0; i < n; i++) {
            let v = idx[i];
            if (!Number.isInteger(v)) return -1;
            if (v < 0) v += dims[i];
            if (v < 0 || v >= dims[i]) return -1;
            o += v * strides[i];
        }

        return o;
    }

    #perm () {
        const dims = this.#dims, strides = this.#strides, n = dims.length, len = this.#data.length, ret = new Uint32Array(len), idx = new Array(n).fill(0);
        for (let k = 0, o = 0; k < len; k++) {
            ret[k] = o;
            for (let i = 0; i < n; i++) {
                o += strides[i];
                if (++idx[i] < dims[i]) break;
                o -= strides[i] * dims[i];
                idx[i] = 0;
            }
        }

        return ret;
    }

    has (...idx) { return this.#off(idx) >= 0; }

    findIndex (cb) {
        const data = this.#data;
        for (let k = 0, len = data.length; k < len; k++) if (cb(data[k], k)) return k;

        return -1;
    }

    find (cb) {
        const k = this.findIndex(cb);
        return k < 0 ? undefined : this.#data[k];
    }

    findCoords (cb) {
        const k = this.findIndex(cb);
        return k < 0 ? undefined : this.coords(k);
    }

    get (...idx) {
        const o = this.#off(idx);
        return o < 0 ? undefined : this.#data[o];
    }

    set (...idx) {
        const val = idx.pop(), o = this.#off(idx);
        if (o < 0) throw new RangeError(`Index out of bounds: [${idx}]`);
        this.#data[o] = val;
        return this;
    }

    fill (val) {
        this.#data.fill(val);
        return this;
    }

    clone () {
        const ret = new NDArray(this.#dims);
        ret.#data = this.#data.slice();
        return ret;
    }

    map (cb) {
        const ret = new NDArray(this.#dims), src = this.#data, dst = ret.#data;
        for (let k = 0, len = src.length; k < len; k++) dst[k] = cb(src[k], k);
        return ret;
    }

    coords (k) {
        const dims = this.#dims, n = dims.length;
        if (!Number.isInteger(k) || k < 0 || k >= this.#data.length) throw new RangeError(`Flat index out of bounds: ${k}`);
        const ret = new Array(n);
        for (let i = n - 1; i >= 0; i--) {
            const r = k % dims[i];
            ret[i] = r;
            k = (k - r) / dims[i];
        }

        return ret;
    }

    toFlat (rev) {
        const data = this.#data;
        if (!rev) return data.slice();
        const p = this.#perm(), len = p.length, ret = new Array(len);
        for (let k = 0; k < len; k++) ret[k] = data[p[k]];
        return ret;
    }

    toNested () {
        const dims = this.#dims, data = this.#data, n = dims.length;
        let k = 0;

        const build = (d) => {
            const len = dims[d], ret = new Array(len);
            if (d === n - 1) for (let i = 0; i < len; i++) ret[i] = data[k++];
            else for (let i = 0; i < len; i++) ret[i] = build(d + 1);
            return ret;
        };

        return build(0);
    }

    *[Symbol.iterator] () { yield* this.#data; }

    *entries () {
        const dims = this.#dims, data = this.#data, n = dims.length, idx = new Array(n).fill(0);
        for (let k = 0, len = data.length; k < len; k++) {
            yield [ idx.slice(), data[k] ];
            for (let i = n - 1; i >= 0 && ++idx[i] === dims[i]; i--) idx[i] = 0;
        }
    }

    [Symbol.for("nodejs.util.inspect.custom")] (depth, opts, inspect) {
        return `NDArray(${this.#dims.join("x")}) ${inspect(this.toNested(), opts)}`;
    }
}

module.exports = NDArray;
Object.defineProperties(NDArray, {
    __esModule: { value: true },
    default: { value: NDArray, enumerable: true }
});