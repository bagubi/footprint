// src\routes\auth.js
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "../db.js";
import { toRouteMenus } from "../utils/menu.js";

const router = Router();

router.post("/login", async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ message: "请输入用户名和密码" });
  }

  const user = db
    .prepare(
      `SELECT u.id, u.username, u.password_hash, u.status, u.role_id, r.role_level, r.code AS role_code
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.username = ?`,
    )
    .get(username);

  if (!user || user.status === 0) {
    return res.status(401).json({ message: "用户名或密码错误" });
  }

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    return res.status(401).json({ message: "用户名或密码错误" });
  }

  const token = jwt.sign(
    { userId: user.id, roleLevel: user.role_level },
    process.env.JWT_SECRET,
    { expiresIn: "24h" },
  );

  res.json({
    token,
    user: {
      name: user.username,
      roles: [user.role_code],
    },
  });
});

router.get("/userinfo", (req, res) => {
  res.json({
    name: req.user.username,
    roles: [req.user.roleCode],
  });
});

router.get("/menus", (req, res) => {
  const rows = db
    .prepare(
      `SELECT m.*
       FROM menus m
       JOIN role_menu rm ON rm.menu_id = m.id
       WHERE rm.role_id = ?
       ORDER BY m.sort ASC, m.id ASC`,
    )
    .all(req.user.roleId);
  res.json(toRouteMenus(rows));
});

export default router;
