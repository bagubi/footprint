import request from "@/utils/request";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

export interface RoleItem {
  id: number;
  roleName: string;
  description: string;
  roleLevel?: number;
  code?: string;
  menuIds: number[];
}

const MOCK_ROLES: RoleItem[] = [
  {
    id: 1,
    roleName: "超级管理员",
    description: "拥有全部权限",
    roleLevel: 1,
    code: "admin",
    menuIds: [1, 2, 3, 4, 5],
  },
  {
    id: 2,
    roleName: "运营专员",
    description: "数据看板与商品管理",
    roleLevel: 2,
    code: "operator",
    menuIds: [1, 5],
  },
  {
    id: 3,
    roleName: "实习生",
    description: "只读权限",
    roleLevel: 3,
    code: "intern",
    menuIds: [1],
  },
];

export function getRoleListApi() {
  if (USE_MOCK) return Promise.resolve(MOCK_ROLES.map((r) => ({ ...r, menuIds: [...r.menuIds] })));
  return request.get<RoleItem[]>("/roles");
}

export function createRoleApi(data: {
  roleName: string;
  description: string;
  code: string;
  roleLevel: number;
}) {
  if (USE_MOCK) {
    const id = Math.max(0, ...MOCK_ROLES.map((r) => r.id)) + 1;
    MOCK_ROLES.push({ id, menuIds: [], ...data });
    return Promise.resolve({ id });
  }
  return request.post("/roles", data);
}

export function updateRoleApi(
  id: number,
  data: {
    roleName: string;
    description: string;
    code: string;
    roleLevel: number;
  },
) {
  if (USE_MOCK) {
    const role = MOCK_ROLES.find((r) => r.id === id);
    if (role) Object.assign(role, data);
    return Promise.resolve({ ok: true });
  }
  return request.put(`/roles/${id}`, data);
}

export function bindRoleMenusApi(roleId: number, menuIds: number[]) {
  if (USE_MOCK) {
    const role = MOCK_ROLES.find((r) => r.id === roleId);
    if (role) role.menuIds = menuIds.map(Number);
    return Promise.resolve({ ok: true });
  }
  return request.post("/roles/bind-menus", { roleId, menuIds });
}
