// src/api/dashboard.ts
// 数据看板接口层，给 views/dashboard/index.vue 提供三类图表数据
import request from "@/utils/request";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

export interface OrderTrendItem {
  date: string;
  orderCount: number;
  amount: number;
}
export interface CategoryItem {
  categoryName: string;
  amount: number;
}
export interface RefundItem {
  date: string;
  refundRate: number;
}

const DAYS_7 = ["10-23", "10-24", "10-25", "10-26", "10-27", "10-28", "10-29"];
const ORDER_COUNTS_7 = [120, 132, 101, 134, 90, 230, 210];
const AMOUNTS_7 = [8200, 9320, 7010, 9340, 6900, 15300, 14200];
const REFUND_RATES_7 = [2.1, 2.3, 2.0, 2.8, 8.1, 2.5, 2.2];

export function getOrderTrendApi(range: "7d" | "30d" = "7d") {
  if (USE_MOCK) {
    if (range === "30d") {
      const days = Array.from(
        { length: 30 },
        (_, i) => `10-${String((i % 30) + 1).padStart(2, "0")}`,
      );
      const data: OrderTrendItem[] = days.map((date, i) => ({
        date,
        orderCount: ORDER_COUNTS_7[i % 7]! + (i % 5) * 6,
        amount: AMOUNTS_7[i % 7]! + (i % 5) * 400,
      }));
      return Promise.resolve(data);
    }
    const data: OrderTrendItem[] = DAYS_7.map((date, i) => ({
      date,
      orderCount: ORDER_COUNTS_7[i]!,
      amount: AMOUNTS_7[i]!,
    }));
    return Promise.resolve(data);
  }
  return request.get<OrderTrendItem[]>("/dashboard/order-trend", {
    params: { range },
  });
}

export function getCategoryApi() {
  if (USE_MOCK) {
    const data: CategoryItem[] = [
      { categoryName: "女装", amount: 42000 },
      { categoryName: "数码", amount: 31000 },
      { categoryName: "食品", amount: 18000 },
      { categoryName: "家居", amount: 12000 },
    ];
    return Promise.resolve(data);
  }
  return request.get<CategoryItem[]>("/dashboard/category");
}

export function getRefundRateApi() {
  if (USE_MOCK) {
    const data: RefundItem[] = DAYS_7.map((date, i) => ({
      date,
      refundRate: REFUND_RATES_7[i]!,
    }));
    return Promise.resolve(data);
  }
  return request.get<RefundItem[]>("/dashboard/refund-rate");
}
