<template>
  <main class="admin-shell">
    <header>
      <p>佛山单城 MVP</p>
      <h1>到家按摩运营后台</h1>
    </header>

    <section class="grid">
      <article v-for="panel in panels" :key="panel.title">
        <span>{{ panel.count }}</span>
        <h2>{{ panel.title }}</h2>
        <p>{{ panel.description }}</p>
      </article>
    </section>
  </main>
</template>

<script setup lang="ts">
const panels = [
  { title: '商家审核', count: 5, description: '营业执照、服务资质、线下履约责任' },
  { title: '技师审核', count: 24, description: '实名资料、健康证明、服务项目备案' },
  { title: '订单运营', count: 128, description: '预约、支付、派单、履约和异常处理' },
  { title: '结算台账', count: 42, description: '平台、城市运营、履约方和风险池拆分' },
];
</script>

<style scoped>
.admin-shell {
  min-height: 100vh;
  padding: 40px;
  background: #f7f8fa;
  color: #172033;
  font-family: Inter, "PingFang SC", sans-serif;
}

header p {
  margin: 0 0 8px;
  color: #64748b;
}

h1 {
  margin: 0 0 28px;
  font-size: 28px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
}

article {
  min-height: 144px;
  padding: 20px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #ffffff;
}

article span {
  display: inline-block;
  margin-bottom: 16px;
  font-size: 28px;
  font-weight: 700;
}

article h2 {
  margin: 0 0 8px;
  font-size: 18px;
}

article p {
  margin: 0;
  color: #64748b;
  line-height: 1.6;
}
</style>
