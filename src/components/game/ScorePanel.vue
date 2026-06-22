<template>
  <div class="score-panel">
    <div class="panel-section main-score">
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
    <div class="panel-section" v-if="stamina !== undefined">
      <div class="label">体力</div>
      <div class="stamina-bar-wrap">
        <div class="stamina-bar">
          <div
            class="stamina-fill"
            :class="staminaClass"
            :style="{ width: staminaPercent + '%' }"
          ></div>
        </div>
        <div class="stamina-text">{{ Math.floor(stamina) }}/{{ maxStamina }}</div>
      </div>
    </div>
    <div class="panel-section" v-if="difficulty">
      <div class="label">难度</div>
      <div class="value difficulty">{{ difficulty }}</div>
    </div>
    <div class="panel-section" v-if="coins !== undefined">
      <div class="label">金币</div>
      <div class="value coins">💰 {{ formatNumber(coins) }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  score: number;
  time: number;
  height: number;
  combo: number;
  stamina?: number;
  maxStamina?: number;
  difficulty?: string;
  coins?: number;
}>();

const staminaPercent = computed(() => {
  if (props.stamina === undefined || props.maxStamina === undefined) return 0;
  return (props.stamina / props.maxStamina) * 100;
});

const staminaClass = computed(() => {
  if (staminaPercent.value < 30) return 'low';
  if (staminaPercent.value < 60) return 'medium';
  return 'high';
});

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
  flex-wrap: wrap;
  gap: 1rem;
  padding: 1rem 1.25rem;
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
  min-width: 55px;
}

.panel-section.main-score {
  min-width: 80px;
}

.label {
  font-size: 0.7rem;
  color: #7dd3fc;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 0.25rem;
}

.value {
  font-size: 1.35rem;
  font-weight: bold;
  font-variant-numeric: tabular-nums;
}

.score {
  color: #fbbf24;
  text-shadow: 0 0 10px rgba(251, 191, 36, 0.5);
  font-size: 1.6rem;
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

.difficulty {
  color: #f472b6;
  font-size: 1.1rem;
}

.coins {
  color: #fbbf24;
  font-size: 1.1rem;
}

@keyframes pulse {
  from { transform: scale(1); }
  to { transform: scale(1.1); }
}

.stamina-bar-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
  width: 70px;
}

.stamina-bar {
  width: 100%;
  height: 8px;
  background: rgba(30, 58, 95, 0.8);
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid rgba(147, 197, 253, 0.2);
}

.stamina-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.2s ease, background-color 0.3s ease;
}

.stamina-fill.high {
  background: linear-gradient(90deg, #22c55e 0%, #84cc16 100%);
}

.stamina-fill.medium {
  background: linear-gradient(90deg, #f59e0b 0%, #f97316 100%);
}

.stamina-fill.low {
  background: linear-gradient(90deg, #ef4444 0%, #dc2626 100%);
  animation: flash 0.5s ease-in-out infinite alternate;
}

@keyframes flash {
  from { opacity: 0.7; }
  to { opacity: 1; }
}

.stamina-text {
  font-size: 0.65rem;
  color: #7dd3fc;
  font-variant-numeric: tabular-nums;
}
</style>
