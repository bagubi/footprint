# AI-Admin-Platform

企业级智能后台管理系统 —— 基于 Vue 3 + TypeScript + TDesign + Pinia + ECharts

## 项目亮点

- 🤖 **AI 智能填充**：用户输入关键词，大模型自动生成完整表单数据，录入效率提升 90%
- 🔐 **动态权限控制**：基于角色（RBAC）动态生成菜单，路由守卫拦截未授权访问
- 📊 **数据可视化**：集成 ECharts，实现订单趋势图、分类统计等多维度数据看板
- 🚀 **企业级架构**：Axios 统一封装、Pinia 状态管理、组合式 API 封装

## 技术栈

| 技术       | 说明                       |
| :--------- | :------------------------- |
| Vue 3      | 渐进式 JavaScript 框架     |
| TypeScript | 类型安全的 JavaScript 超集 |
| TDesign    | 腾讯企业级 UI 组件库       |
| Pinia      | Vue 官方状态管理库         |
| Vue Router | Vue 官方路由管理器         |
| ECharts    | 数据可视化图表库           |
| Axios      | HTTP 请求库                |

## 项目结构

src/
├── api/                              # API 接口管理
│   ├── auth.ts                       # 登录、获取用户信息、获取菜单
│   ├── dashboard.ts                  # 看板数据（订单趋势 7d/30d、分类、退款率）
│   └── product.ts                    # 商品列表与保存（批量描述用）
│
├── assets/                           # 静态资源
│   └── styles/
│       └── index.css                 # 全局样式（body margin 归零）
│
├── components/                       # 公共组件
│   └── ChartWrapper.vue              # ECharts 通用封装（ResizeObserver + dispose）
│
├── composables/                      # 组合式函数
│   ├── useAI.ts                      # AI 调用统一封装（call / callJSON + mock + 降级）
│   └── useChart.ts                   # 图表配置工厂（四个 buildXxxOption 纯函数）
│
├── layout/                           # 布局组件
│   ├── index.vue                     # 整体布局（侧边栏 + 顶栏 + router-view）
│   ├── SideMenu.vue                  # 侧边栏菜单（从 permissionStore.menuTree 渲染）
│   └── HeaderBar.vue                 # 顶栏（折叠按钮、用户信息、退出登录）
│
├── router/                           # 路由配置
│   ├── index.ts                      # 静态路由 + 路由实例
│   ├── dynamic.ts                    # 动态路由格式化（mapComponent / formatAsyncRoutes）
│   └── guard.ts                      # 路由守卫（token 校验、动态路由注入、404 兜底）
│
├── stores/                           # Pinia 状态管理
│   ├── user.ts                       # token、用户信息、登录/登出
│   ├── permission.ts                 # 动态路由、菜单树
│   └── ai.ts                         # AI 问答历史、周报草稿
│
├── views/                            # 页面视图
│   ├── login/
│   │   └── index.vue                 # 登录页
│   │
│   ├── dashboard/                    # 数据看板
│   │   ├── index.vue                 # 看板主页面（指标卡片 + 图表区 + AI 区）
│   │   └── components/
│   │       ├── OrderTrendChart.vue   # 订单趋势（双 Y 轴，7d/30d 切换）
│   │       ├── CategoryPieChart.vue  # 分类销售占比（环形饼图）
│   │       ├── RefundRateChart.vue   # 退款率趋势（面积折线）
│   │       └── AovChart.vue          # 客单价趋势（柱状图）
│   │
│   ├── user-manage/
│   │   └── index.vue                 # 用户管理（表格 + 弹窗表单）
│   │
│   ├── role-manage/
│   │   └── index.vue                 # 角色管理（表格 + 权限树配置）
│   │
│   ├── product-manage/
│   │   └── index.vue                 # 商品管理（多选 + AI 批量生成描述 + 降级弹窗）
│   │
│   └── error/
│       └── 404.vue                   # 404 页面
│
├── App.vue                           # 根组件（只放 <router-view />）
├── main.ts                           # 入口（Pinia、Router、TDesign、全局样式）
└── env.d.ts                          # TS 全局类型声明

## 开发环境

- Node.js >= 18
- npm >= 9

## 快速开始

```sh
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产环境
npm run build

# 类型检查
npm run type-check
```
