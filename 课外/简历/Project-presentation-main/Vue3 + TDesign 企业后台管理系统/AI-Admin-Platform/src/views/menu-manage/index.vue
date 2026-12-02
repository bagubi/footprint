<!-- views/menu-manage/index.vue -->
<template>
  <div class="page-container">
    <div class="toolbar">
      <t-button theme="primary" @click="openCreate(0)">新增菜单</t-button>
    </div>

    <t-table
      row-key="id"
      :data="menuList"
      :columns="columns"
      :tree="{ childrenKey: 'children', indent: 24, defaultExpandAll: true }"
    >
      <template #operation="{ row }">
        <t-space>
          <t-button variant="text" @click="openCreate(row.id)"
            >新增子级</t-button
          >
          <t-button variant="text" @click="openEdit(row)">编辑</t-button>
          <t-popconfirm
            content="确认删除该菜单？"
            @confirm="handleDelete(row.id)"
          >
            <t-button variant="text" theme="danger">删除</t-button>
          </t-popconfirm>
        </t-space>
      </template>
    </t-table>

    <t-dialog
      v-model:visible="dialogVisible"
      :header="editingId ? '编辑菜单' : '新增菜单'"
      :confirm-btn="{ content: '保存', loading: submitting }"
      @confirm="handleSubmit"
    >
      <t-form ref="formRef" :data="formData" :rules="rules" label-width="100px">
        <t-form-item label="上级菜单">
          <t-select
            v-model="formData.parentId"
            :options="parentOptions"
            clearable
            placeholder="无（顶级）"
          />
        </t-form-item>
        <t-form-item label="标题" name="title">
          <t-input v-model="formData.title" />
        </t-form-item>
        <t-form-item label="路由 path" name="path">
          <t-input v-model="formData.path" placeholder="如 dashboard" />
        </t-form-item>
        <t-form-item label="路由 name" name="name">
          <t-input v-model="formData.name" placeholder="如 Dashboard" />
        </t-form-item>
        <t-form-item label="组件" name="component">
          <t-input
            v-model="formData.component"
            placeholder="如 dashboard/index"
          />
        </t-form-item>
        <t-form-item label="图标">
          <t-input v-model="formData.icon" />
        </t-form-item>
        <t-form-item label="排序">
          <t-input-number v-model="formData.sort" :min="0" />
        </t-form-item>
      </t-form>
    </t-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { MessagePlugin } from "tdesign-vue-next";
import {
  createMenuApi,
  deleteMenuApi,
  getAllMenusApi,
  updateMenuApi,
  type MenuItem,
} from "@/api/menu";

const columns = [
  { colKey: "title", title: "菜单名称" },
  { colKey: "path", title: "path" },
  { colKey: "name", title: "name" },
  { colKey: "component", title: "组件" },
  { colKey: "icon", title: "图标", width: 100 },
  { colKey: "sort", title: "排序", width: 80 },
  { colKey: "operation", title: "操作", width: 240 },
];

const menuList = ref<MenuItem[]>([]);
const dialogVisible = ref(false);
const editingId = ref<number | null>(null);
const submitting = ref(false);
const formRef = ref();
const formData = reactive({
  parentId: 0 as number,
  path: "",
  name: "",
  component: "",
  title: "",
  icon: "",
  sort: 0,
});

const rules = {
  title: [{ required: true, message: "请输入标题", type: "error" }],
  path: [{ required: true, message: "请输入 path", type: "error" }],
  name: [{ required: true, message: "请输入 name", type: "error" }],
  component: [{ required: true, message: "请输入组件路径", type: "error" }],
};

function flatten(
  list: MenuItem[],
  prefix = "",
): { label: string; value: number }[] {
  const result: { label: string; value: number }[] = [
    { label: "无（顶级）", value: 0 },
  ];
  const walk = (items: MenuItem[], p: string) => {
    for (const item of items) {
      const label = p ? `${p} / ${item.title}` : item.title;
      result.push({ label, value: item.id });
      if (item.children?.length) walk(item.children, label);
    }
  };
  walk(list, prefix);
  return result;
}

const parentOptions = computed(() =>
  flatten(menuList.value).filter((opt) => opt.value !== editingId.value),
);

async function loadMenus() {
  menuList.value = await getAllMenusApi();
}

function openCreate(parentId: number) {
  editingId.value = null;
  formData.parentId = parentId;
  formData.path = "";
  formData.name = "";
  formData.component = "";
  formData.title = "";
  formData.icon = "";
  formData.sort = 0;
  dialogVisible.value = true;
}

function openEdit(row: MenuItem) {
  editingId.value = row.id;
  formData.parentId = row.parentId ?? 0;
  formData.path = row.path;
  formData.name = row.name;
  formData.component = row.component;
  formData.title = row.title;
  formData.icon = row.icon;
  formData.sort = row.sort;
  dialogVisible.value = true;
}

async function handleSubmit() {
  const valid = await formRef.value?.validate();
  if (valid !== true) return;
  submitting.value = true;
  try {
    const payload = {
      parentId: formData.parentId || 0,
      path: formData.path,
      name: formData.name,
      component: formData.component,
      title: formData.title,
      icon: formData.icon,
      sort: formData.sort,
    };
    if (editingId.value) await updateMenuApi(editingId.value, payload);
    else await createMenuApi(payload);
    MessagePlugin.success("保存成功");
    dialogVisible.value = false;
    await loadMenus();
  } catch (e: unknown) {
    MessagePlugin.error(e instanceof Error ? e.message : "保存失败");
  } finally {
    submitting.value = false;
  }
}

async function handleDelete(id: number) {
  try {
    await deleteMenuApi(id);
    MessagePlugin.success("已删除");
    await loadMenus();
  } catch (e: unknown) {
    MessagePlugin.error(e instanceof Error ? e.message : "删除失败");
  }
}

onMounted(loadMenus);
</script>
<style scoped>
.toolbar {
  margin-bottom: 12px;
}
</style>
