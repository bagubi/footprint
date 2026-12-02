import { Router } from "express";
import db from "../db.js";
import { requireAdmin } from "../middleware/auth.js";
import { buildMenuTree } from "../utils/menu.js";

const router = Router();

router.get("/", (req, res) => {
  const rows = db.prepare("SELECT * FROM menus ORDER BY sort ASC, id ASC").all();
  res.json(buildMenuTree(rows));
});

router.post("/", requireAdmin, (req, res) => {
  const {
    parentId = 0,
    path,
    name,
    component,
    title,
    icon = "",
    sort = 0,
  } = req.body || {};
  if (!path || !name || !component || !title) {
    return res.status(400).json({ message: "path / name / component / title 必填" });
  }
  const info = db
    .prepare(
      "INSERT INTO menus (parent_id, path, name, component, title, icon, sort) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .run(parentId, path, name, component, title, icon, sort);
  res.json({ id: info.lastInsertRowid });
});

router.put("/:id", requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const menu = db.prepare("SELECT * FROM menus WHERE id = ?").get(id);
  if (!menu) return res.status(404).json({ message: "菜单不存在" });

  const parentId = req.body.parentId ?? menu.parent_id;
  const path = req.body.path ?? menu.path;
  const name = req.body.name ?? menu.name;
  const component = req.body.component ?? menu.component;
  const title = req.body.title ?? menu.title;
  const icon = req.body.icon ?? menu.icon;
  const sort = req.body.sort ?? menu.sort;

  db.prepare(
    "UPDATE menus SET parent_id = ?, path = ?, name = ?, component = ?, title = ?, icon = ?, sort = ? WHERE id = ?",
  ).run(parentId, path, name, component, title, icon, sort, id);
  res.json({ ok: true });
});

router.delete("/:id", requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const child = db.prepare("SELECT id FROM menus WHERE parent_id = ?").get(id);
  if (child) return res.status(400).json({ message: "请先删除子菜单" });

  const tx = db.transaction(() => {
    db.prepare("DELETE FROM role_menu WHERE menu_id = ?").run(id);
    db.prepare("DELETE FROM menus WHERE id = ?").run(id);
  });
  tx();
  res.json({ ok: true });
});

export default router;
