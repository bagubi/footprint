import { Router } from "express";
import db from "../db.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();

router.get("/", (req, res) => {
  const roles = db
    .prepare(
      "SELECT id, role_name AS roleName, description, role_level AS roleLevel, code FROM roles ORDER BY id ASC",
    )
    .all();
  const binds = db.prepare("SELECT role_id, menu_id FROM role_menu").all();
  const menuIdsByRole = new Map();
  for (const row of binds) {
    const list = menuIdsByRole.get(row.role_id) || [];
    list.push(row.menu_id);
    menuIdsByRole.set(row.role_id, list);
  }
  res.json(
    roles.map((role) => ({
      ...role,
      menuIds: menuIdsByRole.get(role.id) || [],
    })),
  );
});

router.post("/", requireAdmin, (req, res) => {
  const { roleName, description = "", roleLevel = 99, code } = req.body || {};
  if (!roleName || !code) {
    return res.status(400).json({ message: "角色名称和编码必填" });
  }
  try {
    const info = db
      .prepare(
        "INSERT INTO roles (role_name, description, role_level, code) VALUES (?, ?, ?, ?)",
      )
      .run(roleName, description, roleLevel, code);
    res.json({ id: info.lastInsertRowid });
  } catch {
    res.status(400).json({ message: "角色编码已存在" });
  }
});

router.put("/:id", requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const role = db.prepare("SELECT * FROM roles WHERE id = ?").get(id);
  if (!role) return res.status(404).json({ message: "角色不存在" });

  const roleName = req.body.roleName ?? role.role_name;
  const description = req.body.description ?? role.description;
  const roleLevel = req.body.roleLevel ?? role.role_level;
  const code = req.body.code ?? role.code;

  try {
    db.prepare(
      "UPDATE roles SET role_name = ?, description = ?, role_level = ?, code = ? WHERE id = ?",
    ).run(roleName, description, roleLevel, code, id);
    res.json({ ok: true });
  } catch {
    res.status(400).json({ message: "角色编码已存在" });
  }
});

router.post("/bind-menus", requireAdmin, (req, res) => {
  const { roleId, menuIds } = req.body || {};
  if (!roleId || !Array.isArray(menuIds)) {
    return res.status(400).json({ message: "roleId 与 menuIds 必填" });
  }
  const role = db.prepare("SELECT id FROM roles WHERE id = ?").get(roleId);
  if (!role) return res.status(404).json({ message: "角色不存在" });

  const tx = db.transaction(() => {
    db.prepare("DELETE FROM role_menu WHERE role_id = ?").run(roleId);
    const insert = db.prepare(
      "INSERT INTO role_menu (role_id, menu_id) VALUES (?, ?)",
    );
    for (const menuId of menuIds) {
      insert.run(Number(roleId), Number(menuId));
    }
  });
  tx();
  res.json({ ok: true });
});

export default router;
