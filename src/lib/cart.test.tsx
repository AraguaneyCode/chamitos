import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it } from "vitest";

import { CART_KEY, CartProvider, useCart } from "./cart";

const wrapper = ({ children }: { children: ReactNode }) => <CartProvider>{children}</CartProvider>;

beforeEach(() => localStorage.clear());

describe("cart", () => {
  it("add merges same product+size", () => {
    const { result } = renderHook(() => useCart(), { wrapper });
    act(() => result.current.add(1, "1-2A"));
    act(() => result.current.add(1, "1-2A", 2));
    act(() => result.current.add(1, "2-3A"));
    expect(result.current.lines).toEqual([
      { productId: 1, size: "1-2A", qty: 3 },
      { productId: 1, size: "2-3A", qty: 1 },
    ]);
    expect(result.current.count).toBe(4);
    expect(JSON.parse(localStorage.getItem(CART_KEY)!)).toHaveLength(2);
  });

  it("setQty 0 removes, remove removes, clear empties", () => {
    const { result } = renderHook(() => useCart(), { wrapper });
    act(() => result.current.add(1, "A"));
    act(() => result.current.add(2, "B"));
    act(() => result.current.setQty(1, "A", 0));
    expect(result.current.lines).toEqual([{ productId: 2, size: "B", qty: 1 }]);
    act(() => result.current.remove(2, "B"));
    expect(result.current.lines).toEqual([]);
    act(() => result.current.add(3, "C"));
    act(() => result.current.clear());
    expect(result.current.count).toBe(0);
  });

  it("survives malformed localStorage", () => {
    localStorage.setItem(CART_KEY, "{not json");
    const { result } = renderHook(() => useCart(), { wrapper });
    expect(result.current.lines).toEqual([]);
    localStorage.setItem(
      CART_KEY,
      JSON.stringify([{ productId: "x" }, { productId: 4, size: "M", qty: 2 }]),
    );
    const { result: r2 } = renderHook(() => useCart(), { wrapper });
    expect(r2.current.lines).toEqual([{ productId: 4, size: "M", qty: 2 }]);
  });
});
