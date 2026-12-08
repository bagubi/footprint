// src/api/product.ts
import request from "@/utils/request";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

export interface ProductItem {
  id: number;
  name: string;
  category: string;
  description: string;
  sellingPoints: string[];
  tags: string[];
}

const MOCK: ProductItem[] = [
  {
    id: 1,
    name: "轻薄防晒衣",
    category: "女装",
    description: "",
    sellingPoints: [],
    tags: [],
  },
  {
    id: 2,
    name: "无线蓝牙耳机",
    category: "数码",
    description: "",
    sellingPoints: [],
    tags: [],
  },
  {
    id: 3,
    name: "坚果礼盒",
    category: "食品",
    description: "",
    sellingPoints: [],
    tags: [],
  },
  {
    id: 4,
    name: "折叠收纳箱",
    category: "家居",
    description: "",
    sellingPoints: [],
    tags: [],
  },
  {
    id: 5,
    name: "运动速干T恤",
    category: "女装",
    description: "",
    sellingPoints: [],
    tags: [],
  },
];

export function getProductListApi() {
  if (USE_MOCK) {
    return Promise.resolve(MOCK.map((i) => ({ ...i })));
  }
  return request.get<ProductItem[]>("/products");
}

export function updateProductApi(list: ProductItem[]) {
  if (USE_MOCK) {
    return Promise.resolve(list);
  }
  return request.put<ProductItem[]>("/products", list);
}
