// router/guard.ts
import router from "./index";
import { useUserStore } from "@/stores/user";
import { usePermissionStore } from "@/stores/permission";

const WHITE_LIST = ["/login"];

router.beforeEach(async (to) => {
  const userStore = useUserStore();
  const permissionStore = usePermissionStore();

  // ① 无 token
  if (!userStore.token) {
    if (WHITE_LIST.includes(to.path)) return true;
    return `/login?redirect=${encodeURIComponent(to.fullPath)}`;
  }

  // ② 有 token，访问登录页 → 回首页
  if (to.path === "/login") return "/";

  // ③ 有 token，动态路由未加载
  if (!permissionStore.isRoutesLoaded) {
    try {
      if (!userStore.userInfo) await userStore.fetchUserInfo();

      const routes = await permissionStore.buildRoutes();

      // 动态路由逐个注册，hasRoute 防重复注册
      routes.forEach((route) => {
        if (route.name && !router.hasRoute(route.name)) {
          router.addRoute("Layout", route);
        }
      });

      // 404 兜底放在动态路由之后注册，hasRoute 防重复
      if (!router.hasRoute("NotFound")) {
        router.addRoute({
          path: "/:pathMatch(.*)*",
          name: "NotFound",
          component: () => import("@/views/error/404.vue"),
        });
      }

      // 重新触发当前导航
      return { path: to.path, query: to.query, hash: to.hash, replace: true };
    } catch (e) {
      console.error("[guard] 加载动态路由失败", e);
      userStore.logout();
      permissionStore.reset();
      return `/login?redirect=${encodeURIComponent(to.fullPath)}`;
    }
  }

  // ④ 放行
  return true;
});

export default router;
