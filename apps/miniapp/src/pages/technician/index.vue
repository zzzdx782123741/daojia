<template>
  <view class="page">
    <text class="eyebrow">技师端</text>
    <text class="title">今日订单</text>
    <view class="card">
      <text>待接单：肩颈舒缓</text>
      <text>操作：接单、出发、到达、开始服务、完成服务、异常上报</text>
    </view>
  </view>
</template>

<style scoped>
.page {
  padding: 32rpx;
}

.eyebrow {
  display: block;
  color: #64748b;
  margin-bottom: 12rpx;
}

.title {
  display: block;
  font-size: 44rpx;
  font-weight: 700;
  margin-bottom: 28rpx;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  padding: 28rpx;
  border-radius: 16rpx;
  background: #ffffff;
}
</style>
