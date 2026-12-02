// server\src\db.js
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "../data");
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, "app.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS roles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role_name TEXT NOT NULL,
    description TEXT DEFAULT '',
    role_level INTEGER NOT NULL DEFAULT 99,
    code TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role_id INTEGER NOT NULL,
    status INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (role_id) REFERENCES roles(id)
  );

  CREATE TABLE IF NOT EXISTS menus (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    parent_id INTEGER NOT NULL DEFAULT 0,
    path TEXT NOT NULL,
    name TEXT NOT NULL,
    component TEXT NOT NULL,
    title TEXT NOT NULL,
    icon TEXT DEFAULT '',
    sort INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS role_menu (
    role_id INTEGER NOT NULL,
    menu_id INTEGER NOT NULL,
    PRIMARY KEY (role_id, menu_id),
    FOREIGN KEY (role_id) REFERENCES roles(id),
    FOREIGN KEY (menu_id) REFERENCES menus(id)
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT DEFAULT '',
    description TEXT DEFAULT '',
    selling_points TEXT DEFAULT '[]',
    tags TEXT DEFAULT '[]'
  );
  CREATE TABLE IF NOT EXISTS ai_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  feature TEXT NOT NULL,          -- 'weekly_report' / 'qa' / 'batch_desc'
  prompt_summary TEXT DEFAULT '', -- prompt 前 100 字
  status TEXT NOT NULL,           -- 'success' / 'error'
  duration_ms INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);
`);

function seed() {
  const roleCount = db.prepare("SELECT COUNT(*) AS n FROM roles").get().n;
  if (roleCount > 0) return;

  const insertRole = db.prepare(
    "INSERT INTO roles (role_name, description, role_level, code) VALUES (?, ?, ?, ?)",
  );
  const adminRoleId = insertRole.run(
    "超级管理员",
    "拥有全部权限",
    1,
    "admin",
  ).lastInsertRowid;
  const operatorRoleId = insertRole.run(
    "运营专员",
    "数据看板与商品管理",
    2,
    "operator",
  ).lastInsertRowid;
  const internRoleId = insertRole.run(
    "实习生",
    "只读权限",
    3,
    "intern",
  ).lastInsertRowid;

  const hash = bcrypt.hashSync("123456", 10);
  const insertUser = db.prepare(
    "INSERT INTO users (username, password_hash, role_id, status) VALUES (?, ?, ?, ?)",
  );
  insertUser.run("admin", hash, adminRoleId, 1);
  insertUser.run("operator", hash, operatorRoleId, 1);
  insertUser.run("intern01", hash, internRoleId, 0);

  const insertMenu = db.prepare(
    "INSERT INTO menus (parent_id, path, name, component, title, icon, sort) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  const menuIds = [
    insertMenu.run(
      0,
      "dashboard",
      "Dashboard",
      "dashboard/index",
      "数据看板",
      "dashboard",
      1,
    ).lastInsertRowid,
    insertMenu.run(
      0,
      "user-manage",
      "UserManage",
      "user-manage/index",
      "用户管理",
      "user",
      2,
    ).lastInsertRowid,
    insertMenu.run(
      0,
      "role-manage",
      "RoleManage",
      "role-manage/index",
      "角色管理",
      "usergroup",
      3,
    ).lastInsertRowid,
    insertMenu.run(
      0,
      "menu-manage",
      "MenuManage",
      "menu-manage/index",
      "菜单管理",
      "root-list",
      4,
    ).lastInsertRowid,
    insertMenu.run(
      0,
      "product-manage",
      "ProductManage",
      "product-manage/index",
      "商品管理",
      "shop",
      5,
    ).lastInsertRowid,
  ];

  const bind = db.prepare(
    "INSERT INTO role_menu (role_id, menu_id) VALUES (?, ?)",
  );
  for (const menuId of menuIds) bind.run(adminRoleId, menuId);
  bind.run(operatorRoleId, menuIds[0]);
  bind.run(operatorRoleId, menuIds[4]);
  bind.run(internRoleId, menuIds[0]);

  const insertProduct = db.prepare(
    "INSERT INTO products (name, category, description, selling_points, tags) VALUES (?, ?, ?, ?, ?)",
  );
  const products = [
    ["轻薄防晒衣", "女装"],
    ["无线蓝牙耳机", "数码"],
    ["坚果礼盒", "食品"],
    ["折叠收纳箱", "家居"],
    ["运动速干T恤", "女装"],
  ];
  for (const [name, category] of products) {
    insertProduct.run(name, category, "", "[]", "[]");
  }
}

seed();

export default db;
