<template>
  <div class="not-found">
    <div style="font-size: 96px">☕</div>
    <div style="color: purple; font-size: 32px">我是 404 组件，请休息</div>
    <t-button theme="primary" @click="goHome">尝试返回数据看板</t-button>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from "vue-router";

const router = useRouter();

function goHome() {
  router.push("/dashboard");
}
</script>

<style scoped>
.not-found {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
  gap: 16px;
}
</style>
