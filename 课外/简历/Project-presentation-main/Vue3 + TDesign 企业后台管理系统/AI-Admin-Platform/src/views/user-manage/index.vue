<!-- views/user-manage/index.vue -->
<template>
  <div class="page-container">
    <div class="toolbar">
      <t-button theme="primary" @click="openCreate">新增用户</t-button>
    </div>

    <t-table
      :data="userList"
      :columns="columns"
      :pagination="pagination"
      row-key="id"
      @page-change="onPageChange"
    >
      <template #role="{ row }">
        <t-tag>{{ row.roleName }}</t-tag>
      </template>
      <template #status="{ row }">
        <t-tag :theme="row.status === 1 ? 'success' : 'default'">
          {{ row.status === 1 ? "启用" : "禁用" }}
        </t-tag>
      </template>
      <template #operation="{ row }">
        <t-space>
          <t-button variant="text" @click="openEdit(row)">编辑</t-button>
          <t-popconfirm content="确认删除？（软删除）" @confirm="handleDelete(row.id)">
            <t-button variant="text" theme="danger">删除</t-button>
          </t-popconfirm>
        </t-space>
      </template>
    </t-table>

    <t-dialog
      v-model:visible="dialogVisible"
      :header="editingId ? '编辑用户' : '新增用户'"
      :confirm-btn="{ content: '保存', loading: submitting }"
      @confirm="handleSubmit"
    >
      <t-form ref="formRef" :data="formData" :rules="rules">
        <t-form-item label="用户名" name="username">
          <t-input v-model="formData.username" />
        </t-form-item>
        <t-form-item :label="editingId ? '新密码' : '密码'" name="password">
          <t-input
            v-model="formData.password"
            type="password"
            :placeholder="editingId ? '留空则不修改' : '请输入密码'"
          />
        </t-form-item>
        <t-form-item label="角色" name="roleId">
          <t-select v-model="formData.roleId" :options="roleOptions" />
        </t-form-item>
        <t-form-item label="状态" name="status">
          <t-switch v-model="formData.status" :custom-value="[1, 0]" />
        </t-form-item>
      </t-form>
    </t-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { MessagePlugin } from "tdesign-vue-next";
import {
  createUserApi,
  deleteUserApi,
  getUserListApi,
  updateUserApi,
  type UserItem,
} from "@/api/user";
import { getRoleListApi } from "@/api/role";

const columns = [
  { colKey: "username", title: "用户名" },
  { colKey: "role", title: "角色" },
  { colKey: "status", title: "状态" },
  { colKey: "operation", title: "操作", width: 160 },
];

const userList = ref<UserItem[]>([]);
const pagination = reactive({ current: 1, pageSize: 10, total: 0 });
const roleOptions = ref<{ label: string; value: number }[]>([]);

const dialogVisible = ref(false);
const editingId = ref<number | null>(null);
const submitting = ref(false);
const formRef = ref();
const formData = reactive({
  username: "",
  password: "",
  roleId: undefined as number | undefined,
  status: 1,
});

const rules = {
  username: [{ required: true, message: "请输入用户名", type: "error" }],
  password: [
    {
      validator: (val: string) => {
        if (editingId.value) return true;
        return Boolean(val);
      },
      message: "请输入密码",
      type: "error",
    },
  ],
  roleId: [{ required: true, message: "请选择角色", type: "error" }],
};

function onPageChange(pageInfo: { current: number; pageSize: number }) {
  pagination.current = pageInfo.current;
  pagination.pageSize = pageInfo.pageSize;
}

async function loadUsers() {
  userList.value = await getUserListApi();
  pagination.total = userList.value.length;
}

async function loadRoles() {
  const roles = await getRoleListApi();
  roleOptions.value = roles.map((r) => ({ label: r.roleName, value: r.id }));
}

function resetForm() {
  formData.username = "";
  formData.password = "";
  formData.roleId = undefined;
  formData.status = 1;
}

function openCreate() {
  editingId.value = null;
  resetForm();
  dialogVisible.value = true;
}

function openEdit(row: UserItem) {
  editingId.value = row.id;
  formData.username = row.username;
  formData.password = "";
  formData.roleId = row.roleId;
  formData.status = row.status;
  dialogVisible.value = true;
}

async function handleSubmit() {
  const valid = await formRef.value?.validate();
  if (valid !== true) return;
  if (formData.roleId == null) return;
  submitting.value = true;
  try {
    if (editingId.value) {
      await updateUserApi(editingId.value, {
        username: formData.username,
        password: formData.password || undefined,
        roleId: formData.roleId,
        status: formData.status,
      });
    } else {
      await createUserApi({
        username: formData.username,
        password: formData.password,
        roleId: formData.roleId,
        status: formData.status,
      });
    }
    MessagePlugin.success("保存成功");
    dialogVisible.value = false;
    await loadUsers();
  } catch (e: unknown) {
    MessagePlugin.error(e instanceof Error ? e.message : "保存失败");
  } finally {
    submitting.value = false;
  }
}

async function handleDelete(id: number) {
  try {
    await deleteUserApi(id);
    MessagePlugin.success("已禁用该用户");
    await loadUsers();
  } catch (e: unknown) {
    MessagePlugin.error(e instanceof Error ? e.message : "删除失败");
  }
}

onMounted(async () => {
  await Promise.all([loadUsers(), loadRoles()]);
});
</script>
<style scoped>
.toolbar {
  margin-bottom: 12px;
}
</style>
