import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { summarize, itemsForStage } from "../src/domain.mjs";

const order = JSON.parse(
  readFileSync(new URL("../src/order.json", import.meta.url)),
);

test("Исходные данные: 9 оценённых, одна неизвестная позиция, итог 131 786 ₽", () => {
  assert.deepEqual(summarize(order.items), {
    pricedCount: 9,
    pendingCount: 1,
    totalKopecks: 13178600,
  });
  for (const item of order.items.filter((item) => item.status === "matched")) {
    assert.equal(item.quantity * item.unitPriceKopecks, item.lineTotalKopecks);
  }
});

test("Полученная заявка не содержит предложений и цен, исходные данные не меняются", () => {
  const received = itemsForStage(order.items, "received");
  assert.deepEqual(summarize(received), {
    pricedCount: 0,
    pendingCount: 10,
    totalKopecks: 0,
  });
  assert.ok(
    received.every(
      (item) => item.supplierName === null && item.unitPriceKopecks === null,
    ),
  );
  assert.equal(order.items[0].lineTotalKopecks, 1630400);
});

test("В готовом предложении десятая позиция исключена и не получает фиктивной цены", () => {
  for (const stage of ["approval", "preparing", "shipped"]) {
    const items = itemsForStage(order.items, stage);
    assert.equal(items[9].status, "excluded");
    assert.equal(items[9].unitPriceKopecks, null);
    assert.equal(items[9].lineTotalKopecks, null);
    assert.equal(summarize(items).totalKopecks, order.totalKopecks);
  }
});
