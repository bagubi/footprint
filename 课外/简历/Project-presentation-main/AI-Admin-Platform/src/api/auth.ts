// src/api/auth.ts  认证接口
import request from "@/utils/request";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

// 登录
export function loginApi(params: { username: string; password: string }) {
  if (USE_MOCK) {
    const role = params.username === "admin" ? "admin" : "operator";
    // 存角色，菜单过滤用
    localStorage.setItem("mock_role", role);
    // 存用户名，顶栏显示用
    localStorage.setItem("mock_username", params.username);
    return Promise.resolve({
      token: "mock-token-" + Date.now(),
      user: {
        name: params.username,
        roles: [role],
      },
    });
  }
  return request.post<{
    token: string;
    user: { name: string; roles: string[] };
  }>("/auth/login", params);
}

// 获取用户信息
export function getUserInfoApi() {
  if (USE_MOCK) {
    return Promise.resolve({
      name: "admin",
      roles: ["admin"],
    });
  }
  return request.get<{ name: string; roles: string[] }>("/auth/userinfo");
}

// 按角色返回菜单，permission.ts 要用的
// export function getMenuApi() {
//   const role = localStorage.getItem("mock_role") || "admin";

//   const allMenus = [
//     {
//       path: "dashboard",
//       name: "Dashboard",
//       component: "dashboard/index",
//       meta: { title: "数据看板", icon: "dashboard" },
//     },
//     {
//       path: "user-manage",
//       name: "UserManage",
//       component: "user-manage/index",
//       meta: { title: "用户管理", icon: "user" },
//     },
//     {
//       path: "role-manage",
//       name: "RoleManage",
//       component: "role-manage/index",
//       meta: { title: "角色管理", icon: "setting" },
//     },
//     {
//       path: "menu-manage",
//       name: "MenuManage",
//       component: "menu-manage/index",
//       meta: { title: "菜单管理", icon: "root-list" },
//     },
//     {
//       path: "product-manage",
//       name: "ProductManage",
//       component: "product-manage/index",
//       meta: { title: "商品管理", icon: "shop" },
//     },
//   ];

//   if (USE_MOCK) {
//     if (role === "operator") {
//       return Promise.resolve(allMenus.filter((m) => m.path === "dashboard"));
//     }
//     return Promise.resolve(allMenus);
//   }
//   return request.get<typeof allMenus>("/auth/menus");
// }
