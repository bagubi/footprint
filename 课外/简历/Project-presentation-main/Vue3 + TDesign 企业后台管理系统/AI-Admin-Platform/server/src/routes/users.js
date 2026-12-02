import { Router } from "express";
import bcrypt from "bcryptjs";
import db from "../db.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();

router.get("/", (req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.username, u.role_id AS roleId, u.status, r.role_name AS roleName
       FROM users u
       JOIN roles r ON r.id = u.role_id
       ORDER BY u.id ASC`,
    )
    .all();
  res.json(rows);
});

router.post("/", requireAdmin, async (req, res) => {
  const { username, password, roleId, status = 1 } = req.body || {};
  if (!username || !password || !roleId) {
    return res.status(400).json({ message: "用户名、密码、角色必填" });
  }
  const exists = db.prepare("SELECT id FROM users WHERE username = ?").get(username);
  if (exists) return res.status(400).json({ message: "用户名已存在" });

  const password_hash = await bcrypt.hash(password, 10);
  const info = db
    .prepare(
      "INSERT INTO users (username, password_hash, role_id, status) VALUES (?, ?, ?, ?)",
    )
    .run(username, password_hash, roleId, status === 0 ? 0 : 1);

  res.json({ id: info.lastInsertRowid });
});

router.put("/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  if (!user) return res.status(404).json({ message: "用户不存在" });

  const { username, password, roleId, status } = req.body || {};
  const nextUsername = username ?? user.username;
  const nextRoleId = roleId ?? user.role_id;
  const nextStatus = status === undefined ? user.status : status === 0 ? 0 : 1;
  let nextHash = user.password_hash;
  if (password) nextHash = await bcrypt.hash(password, 10);

  try {
    db.prepare(
      "UPDATE users SET username = ?, password_hash = ?, role_id = ?, status = ? WHERE id = ?",
    ).run(nextUsername, nextHash, nextRoleId, nextStatus, id);
  } catch {
    return res.status(400).json({ message: "用户名已存在" });
  }
  res.json({ ok: true });
});

router.delete("/:id", requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.userId) {
    return res.status(400).json({ message: "不能删除当前登录用户" });
  }
  const info = db.prepare("UPDATE users SET status = 0 WHERE id = ?").run(id);
  if (!info.changes) return res.status(404).json({ message: "用户不存在" });
  res.json({ ok: true });
});

export default router;
