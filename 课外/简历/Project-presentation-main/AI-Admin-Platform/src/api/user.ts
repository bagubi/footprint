import request from "@/utils/request";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

export interface UserItem {
  id: number;
  username: string;
  roleId: number;
  roleName: string;
  status: number;
}

const MOCK_USERS: UserItem[] = [
  { id: 1, username: "admin", roleName: "超级管理员", roleId: 1, status: 1 },
  { id: 2, username: "operator", roleName: "运营专员", roleId: 2, status: 1 },
  { id: 3, username: "intern01", roleName: "实习生", roleId: 3, status: 0 },
];

const ROLE_NAME: Record<number, string> = {
  1: "超级管理员",
  2: "运营专员",
  3: "实习生",
};

export function getUserListApi() {
  if (USE_MOCK) return Promise.resolve(MOCK_USERS.map((u) => ({ ...u })));
  return request.get<UserItem[]>("/users");
}

export function createUserApi(data: {
  username: string;
  password: string;
  roleId: number;
  status: number;
}) {
  if (USE_MOCK) {
    const id = Math.max(0, ...MOCK_USERS.map((u) => u.id)) + 1;
    MOCK_USERS.push({
      id,
      username: data.username,
      roleId: data.roleId,
      roleName: ROLE_NAME[data.roleId] || "自定义角色",
      status: data.status,
    });
    return Promise.resolve({ id });
  }
  return request.post("/users", data);
}

export function updateUserApi(
  id: number,
  data: {
    username: string;
    password?: string;
    roleId: number;
    status: number;
  },
) {
  if (USE_MOCK) {
    const user = MOCK_USERS.find((u) => u.id === id);
    if (user) {
      user.username = data.username;
      user.roleId = data.roleId;
      user.roleName = ROLE_NAME[data.roleId] || user.roleName;
      user.status = data.status;
    }
    return Promise.resolve({ ok: true });
  }
  return request.put(`/users/${id}`, data);
}

export function deleteUserApi(id: number) {
  if (USE_MOCK) {
    const user = MOCK_USERS.find((u) => u.id === id);
    if (user) user.status = 0;
    return Promise.resolve({ ok: true });
  }
  return request.delete(`/users/${id}`);
}
