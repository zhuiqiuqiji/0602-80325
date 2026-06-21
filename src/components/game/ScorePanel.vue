<template>
  <div class="score-panel">
    <div class="panel-section">
      <div class="label">得分</div>
      <div class="value score">{{ formatNumber(score) }}</div>
    </div>
    <div class="panel-section">
      <div class="label">时间</div>
      <div class="value time">{{ formatTime(time) }}</div>
    </div>
    <div class="panel-section">
      <div class="label">高度</div>
      <div class="value height">{{ height }}m</div>
    </div>
    <div class="panel-section" v-if="combo > 1">
      <div class="label">连击</div>
      <div class="value combo">x{{ combo }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  score: number;
  time: number;
  height: number;
  combo: number;
}>();

function formatNumber(num: number): string {
  return num.toLocaleString();
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
}
</script>

<style scoped>
.score-panel {
  display: flex;
  gap: 1.5rem;
  padding: 1rem 1.5rem;
  background: linear-gradient(135deg, rgba(12, 74, 110, 0.9) 0%, rgba(3, 105, 161, 0.9) 100%);
  border-radius: 12px;
  border: 1px solid rgba(147, 197, 253, 0.3);
  backdrop-filter: blur(10px);
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
}

.panel-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 60px;
}

.label {
  font-size: 0.75rem;
  color: #7dd3fc;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 0.25rem;
}

.value {
  font-size: 1.5rem;
  font-weight: bold;
  font-variant-numeric: tabular-nums;
}

.score {
  color: #fbbf24;
  text-shadow: 0 0 10px rgba(251, 191, 36, 0.5);
}

.time {
  color: #e0f2fe;
}

.height {
  color: #67e8f9;
}

.combo {
  color: #fb923c;
  animation: pulse 0.5s ease-in-out infinite alternate;
}

@keyframes pulse {
  from { transform: scale(1); }
  to { transform: scale(1.1); }
}
</style>
