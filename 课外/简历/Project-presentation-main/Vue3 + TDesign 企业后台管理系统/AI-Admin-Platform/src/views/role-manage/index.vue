<!-- views/role-manage/index.vue -->
<template>
  <div class="page-container">
    <div class="toolbar">
      <t-button theme="primary" @click="openCreate">新增角色</t-button>
    </div>

    <t-table :data="roleList" :columns="columns" row-key="id">
      <template #operation="{ row }">
        <t-space>
          <t-button variant="text" @click="openPermission(row)"
            >配置权限</t-button
          >
          <t-button variant="text" @click="openEdit(row)">编辑</t-button>
        </t-space>
      </template>
    </t-table>

    <t-dialog
      v-model:visible="editVisible"
      :header="editingId ? '编辑角色' : '新增角色'"
      :confirm-btn="{ content: '保存', loading: submitting }"
      @confirm="handleSubmit"
    >
      <t-form ref="formRef" :data="formData" :rules="rules">
        <t-form-item label="角色名称" name="roleName">
          <t-input v-model="formData.roleName" />
        </t-form-item>
        <t-form-item label="编码" name="code">
          <t-input v-model="formData.code" :disabled="Boolean(editingId)" />
        </t-form-item>
        <t-form-item label="级别" name="roleLevel">
          <t-input-number v-model="formData.roleLevel" :min="1" :max="99" />
        </t-form-item>
        <t-form-item label="描述" name="description">
          <t-input v-model="formData.description" />
        </t-form-item>
      </t-form>
    </t-dialog>

    <t-dialog
      v-model:visible="permVisible"
      header="配置权限"
      :confirm-btn="{ content: '保存', loading: binding }"
      @confirm="savePermission"
    >
      <t-tree
        v-model="checkedPermissions"
        :data="permissionTree"
        checkable
        value-mode="all"
        :keys="{ value: 'id', label: 'title' }"
      />
    </t-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { MessagePlugin } from "tdesign-vue-next";
import {
  bindRoleMenusApi,
  createRoleApi,
  getRoleListApi,
  updateRoleApi,
  type RoleItem,
} from "@/api/role";
import { getAllMenusApi, type MenuItem } from "@/api/menu";

const columns = [
  { colKey: "roleName", title: "角色名称" },
  { colKey: "code", title: "编码" },
  { colKey: "description", title: "描述" },
  { colKey: "operation", title: "操作", width: 200 },
];

const roleList = ref<RoleItem[]>([]);
const permissionTree = ref<MenuItem[]>([]);

const editVisible = ref(false);
const permVisible = ref(false);
const editingId = ref<number | null>(null);
const submitting = ref(false);
const binding = ref(false);
const formRef = ref();
const checkedPermissions = ref<number[]>([]);
const currentRole = ref<RoleItem | null>(null);

const formData = reactive({
  roleName: "",
  description: "",
  code: "",
  roleLevel: 99,
});

const rules = {
  roleName: [{ required: true, message: "请输入角色名称", type: "error" }],
  code: [{ required: true, message: "请输入角色编码", type: "error" }],
};

async function loadRoles() {
  roleList.value = await getRoleListApi();
}

async function loadMenus() {
  permissionTree.value = await getAllMenusApi();
}

function openCreate() {
  editingId.value = null;
  formData.roleName = "";
  formData.description = "";
  formData.code = "";
  formData.roleLevel = 99;
  editVisible.value = true;
}

function openEdit(row: RoleItem) {
  editingId.value = row.id;
  formData.roleName = row.roleName;
  formData.description = row.description;
  formData.code = row.code || "";
  formData.roleLevel = row.roleLevel ?? 99;
  editVisible.value = true;
}

async function handleSubmit() {
  const valid = await formRef.value?.validate();
  if (valid !== true) return;
  submitting.value = true;
  try {
    const payload = { ...formData };
    if (editingId.value) await updateRoleApi(editingId.value, payload);
    else await createRoleApi(payload);
    MessagePlugin.success("保存成功");
    editVisible.value = false;
    await loadRoles();
  } catch (e: unknown) {
    MessagePlugin.error(e instanceof Error ? e.message : "保存失败");
  } finally {
    submitting.value = false;
  }
}

function openPermission(row: RoleItem) {
  currentRole.value = row;
  checkedPermissions.value = [...(row.menuIds || [])];
  permVisible.value = true;
}

async function savePermission() {
  if (!currentRole.value) return;
  binding.value = true;
  try {
    await bindRoleMenusApi(currentRole.value.id, checkedPermissions.value);
    MessagePlugin.success("权限已提交");
    permVisible.value = false;
    await loadRoles();
  } catch (e: unknown) {
    MessagePlugin.error(e instanceof Error ? e.message : "保存失败");
  } finally {
    binding.value = false;
  }
}

onMounted(async () => {
  await Promise.all([loadRoles(), loadMenus()]);
});
</script>
<style scoped>
.toolbar {
  margin-bottom: 12px;
}
</style>
