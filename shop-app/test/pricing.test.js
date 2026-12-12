import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateSubtotal,
  calculateTotal,
  applyDiscount,
  formatPrice,
} from "../src/pricing.js";

const items = [{ name: "Notebook", priceCents: 500, quantity: 2 }];

test("subtotal adds up price times quantity", () => {
  assert.equal(calculateSubtotal(items), 1000);
});

test("total includes 10 percent tax once", () => {
  assert.equal(calculateTotal(items, 0.1), 1100);
});

test("total includes 18 percent tax once", () => {
  assert.equal(calculateTotal(items, 0.18), 1180);
});

test("discount takes a percent off", () => {
  assert.equal(applyDiscount(1000, 20), 800);
});

test("formatPrice shows dollars and cents", () => {
  assert.equal(formatPrice(1100), "$11.00");
});
