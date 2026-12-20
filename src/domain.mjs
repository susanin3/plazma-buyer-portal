/** All monetary calculations use integer kopecks. Unknown prices stay null. */
export function summarize(items) {
  const priced = items.filter((item) => item.lineTotalKopecks !== null);
  return {
    pricedCount: priced.length,
    pendingCount: items.length - priced.length,
    totalKopecks: priced.reduce(
      (total, item) => total + item.lineTotalKopecks,
      0,
    ),
  };
}

export function itemsForStage(items, stage) {
  return items.map((item) =>
    stage === "received"
      ? {
          ...item,
          supplierName: null,
          supplierSku: null,
          unitPriceKopecks: null,
          lineTotalKopecks: null,
          shippingEta: null,
          status: "pending",
        }
      : {
          ...item,
          status:
            item.status === "pending" &&
            !["received", "selecting"].includes(stage)
              ? "excluded"
              : item.status,
        },
  );
}

export const formatMoney = (kopecks) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(kopecks / 100);
