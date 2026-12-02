// src\utils\menu.js
export function toMenuNode(row) {
  return {
    id: row.id,
    parentId: row.parent_id,
    path: row.path,
    name: row.name,
    component: row.component,
    title: row.title,
    icon: row.icon,
    sort: row.sort,
    meta: { title: row.title, icon: row.icon },
    children: [],
  };
}

export function buildMenuTree(rows) {
  const nodes = rows.map(toMenuNode);
  const map = new Map(nodes.map((n) => [n.id, n]));
  const roots = [];
  for (const node of nodes) {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId).children.push(node);
    } else {
      roots.push(node);
    }
  }
  const prune = (list) => {
    list.sort((a, b) => a.sort - b.sort);
    for (const item of list) {
      if (item.children.length) prune(item.children);
      else delete item.children;
    }
  };
  prune(roots);
  return roots;
}

export function toRouteMenus(rows) {
  return buildMenuTree(rows).map(stripExtra);
}

function stripExtra(node) {
  const item = {
    path: node.path,
    name: node.name,
    component: node.component,
    meta: node.meta,
  };
  if (node.children?.length) item.children = node.children.map(stripExtra);
  return item;
}
