import { Router } from "express";
import db from "../db.js";

const router = Router();

function mapProduct(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    sellingPoints: JSON.parse(row.selling_points || "[]"),
    tags: JSON.parse(row.tags || "[]"),
  };
}

router.get("/", (_req, res) => {
  const rows = db.prepare("SELECT * FROM products ORDER BY id ASC").all();
  res.json(rows.map(mapProduct));
});

router.put("/", (req, res) => {
  const list = Array.isArray(req.body) ? req.body : [];
  const update = db.prepare(
    "UPDATE products SET name = ?, category = ?, description = ?, selling_points = ?, tags = ? WHERE id = ?",
  );
  const tx = db.transaction((items) => {
    for (const item of items) {
      update.run(
        item.name,
        item.category,
        item.description ?? "",
        JSON.stringify(item.sellingPoints ?? []),
        JSON.stringify(item.tags ?? []),
        item.id,
      );
    }
  });
  tx(list);
  res.json(list);
});

export default router;
