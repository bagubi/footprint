import request from "@/utils/request";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

export interface MenuItem {
  id: number;
  parentId: number;
  path: string;
  name: string;
  component: string;
  title: string;
  icon: string;
  sort: number;
  children?: MenuItem[];
}

export interface RouteMenuItem {
  path: string;
  name: string;
  component: string;
  meta: { title: string; icon?: string };
  children?: RouteMenuItem[];
}

let mockId = 5;
const MOCK_MENUS: MenuItem[] = [
  {
    id: 1,
    parentId: 0,
    path: "dashboard",
    name: "Dashboard",
    component: "dashboard/index",
    title: "数据看板",
    icon: "dashboard",
    sort: 1,
  },
  {
    id: 2,
    parentId: 0,
    path: "user-manage",
    name: "UserManage",
    component: "user-manage/index",
    title: "用户管理",
    icon: "user",
    sort: 2,
  },
  {
    id: 3,
    parentId: 0,
    path: "role-manage",
    name: "RoleManage",
    component: "role-manage/index",
    title: "角色管理",
    icon: "usergroup",
    sort: 3,
  },
  {
    id: 4,
    parentId: 0,
    path: "menu-manage",
    name: "MenuManage",
    component: "menu-manage/index",
    title: "菜单管理",
    icon: "root-list",
    sort: 4,
  },
  {
    id: 5,
    parentId: 0,
    path: "product-manage",
    name: "ProductManage",
    component: "product-manage/index",
    title: "商品管理",
    icon: "shop",
    sort: 5,
  },
];

function treeOf(list: MenuItem[]): MenuItem[] {
  const nodes = list.map((m) => ({ ...m, children: [] as MenuItem[] }));
  const map = new Map(nodes.map((n) => [n.id, n]));
  const roots: MenuItem[] = [];
  for (const node of nodes) {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children!.push(node);
    } else {
      roots.push(node);
    }
  }
  const prune = (items: MenuItem[]) => {
    items.sort((a, b) => a.sort - b.sort);
    for (const item of items) {
      if (item.children?.length) prune(item.children);
      else delete item.children;
    }
  };
  prune(roots);
  return roots;
}

// 把 MenuItem 树转成和后端 /auth/menus 对齐的 RouteMenuItem 结构
function toRouteMenu(list: MenuItem[]): RouteMenuItem[] {
  return list.map((m) => ({
    path: m.path,
    name: m.name,
    component: m.component,
    meta: { title: m.title, icon: m.icon },
    children: m.children ? toRouteMenu(m.children) : undefined,
  }));
}

const ROLE_MENU_IDS: Record<string, number[]> = {
  admin: [1, 2, 3, 4, 5],
  operator: [1, 5], // dashboard + product-manage
};

export function getMenuListApi(): Promise<RouteMenuItem[]> {
  if (USE_MOCK) {
    const role = localStorage.getItem("mock_role") || "admin";
    const allowed = ROLE_MENU_IDS[role] ?? ROLE_MENU_IDS.admin ?? [];
    const filtered = MOCK_MENUS.filter((m) => allowed.includes(m.id));
    return Promise.resolve(toRouteMenu(treeOf(filtered)));
  }
  return request.get<RouteMenuItem[]>("/auth/menus");
}

export function createMenuApi(data: Omit<MenuItem, "id" | "children">) {
  if (USE_MOCK) {
    mockId += 1;
    MOCK_MENUS.push({ id: mockId, ...data });
    return Promise.resolve({ id: mockId });
  }
  return request.post("/menus", data);
}

export function updateMenuApi(
  id: number,
  data: Omit<MenuItem, "id" | "children">,
) {
  if (USE_MOCK) {
    const menu = MOCK_MENUS.find((m) => m.id === id);
    if (menu) Object.assign(menu, data);
    return Promise.resolve({ ok: true });
  }
  return request.put(`/menus/${id}`, data);
}

export function deleteMenuApi(id: number) {
  if (USE_MOCK) {
    const idx = MOCK_MENUS.findIndex((m) => m.id === id);
    if (idx >= 0) MOCK_MENUS.splice(idx, 1);
    return Promise.resolve({ ok: true });
  }
  return request.delete(`/menus/${id}`);
}
export function getAllMenusApi(): Promise<MenuItem[]> {
  if (USE_MOCK) {
    return Promise.resolve(treeOf(MOCK_MENUS));
  }
  return request.get<MenuItem[]>("/menus");
}
