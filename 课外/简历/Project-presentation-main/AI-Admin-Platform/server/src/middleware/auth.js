// src\middleware\auth.js
import jwt from "jsonwebtoken";
import db from "../db.js";

export function authMiddleware(req, res, next) {
  // 放行 CORS 预检请求，不做 token 校验
  if (req.method === "OPTIONS") {
    return next();
  }

  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) {
    return res.status(401).json({ message: "未登录" });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = db
      .prepare(
        `SELECT u.id, u.username, u.status, u.role_id, r.role_level, r.code AS role_code, r.role_name
         FROM users u
         JOIN roles r ON r.id = u.role_id
         WHERE u.id = ?`,
      )
      .get(payload.userId);

    if (!user || user.status === 0) {
      return res.status(401).json({ message: "账号不可用" });
    }

    req.user = {
      userId: user.id,
      username: user.username,
      roleId: user.role_id,
      roleLevel: user.role_level,
      roleCode: user.role_code,
      roleName: user.role_name,
    };
    next();
  } catch {
    return res.status(401).json({ message: "登录已过期" });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.roleLevel !== 1) {
    return res.status(403).json({ message: "无权操作" });
  }
  next();
}
