import { Router } from "express";

const router = Router();

const DAYS_7 = ["10-23", "10-24", "10-25", "10-26", "10-27", "10-28", "10-29"];
const ORDER_COUNTS_7 = [120, 132, 101, 134, 90, 230, 210];
const AMOUNTS_7 = [8200, 9320, 7010, 9340, 6900, 15300, 14200];
const REFUND_RATES_7 = [2.1, 2.3, 2.0, 2.8, 8.1, 2.5, 2.2];

router.get("/order-trend", (req, res) => {
  const range = req.query.range === "30d" ? "30d" : "7d";
  if (range === "30d") {
    const days = Array.from(
      { length: 30 },
      (_, i) => `10-${String((i % 30) + 1).padStart(2, "0")}`,
    );
    return res.json(
      days.map((date, i) => ({
        date,
        orderCount: ORDER_COUNTS_7[i % 7] + (i % 5) * 6,
        amount: AMOUNTS_7[i % 7] + (i % 5) * 400,
      })),
    );
  }
  res.json(
    DAYS_7.map((date, i) => ({
      date,
      orderCount: ORDER_COUNTS_7[i],
      amount: AMOUNTS_7[i],
    })),
  );
});

router.get("/category", (_req, res) => {
  res.json([
    { categoryName: "女装", amount: 42000 },
    { categoryName: "数码", amount: 31000 },
    { categoryName: "食品", amount: 18000 },
    { categoryName: "家居", amount: 12000 },
  ]);
});

router.get("/refund-rate", (_req, res) => {
  res.json(
    DAYS_7.map((date, i) => ({
      date,
      refundRate: REFUND_RATES_7[i],
    })),
  );
});

export default router;
