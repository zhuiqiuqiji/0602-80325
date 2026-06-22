<template>
  <div class="difficulty-selector">
    <h3 class="selector-title">⚡ 选择难度</h3>
    <div class="difficulty-grid">
      <button
        v-for="diff in difficulties"
        :key="diff.grade"
        class="diff-item"
        :class="{ active: modelValue === diff.grade }"
        @click="selectDifficulty(diff.grade)"
      >
        <div class="diff-grade">{{ diff.grade }}</div>
        <div class="diff-name">{{ diff.name }}</div>
      </button>
    </div>
    <div class="diff-detail" v-if="currentDiff">
      <div class="detail-row">
        <span class="detail-label">冰点数量</span>
        <div class="detail-bar">
          <div class="detail-fill" :style="{ width: (currentDiff.holdCountMultiplier * 100 / 1.5) + '%' }"></div>
        </div>
      </div>
      <div class="detail-row">
        <span class="detail-label">冰质强度</span>
        <div class="detail-bar">
          <div class="detail-fill quality" :style="{ width: (currentDiff.iceQualityMultiplier * 100 / 1.2) + '%' }"></div>
        </div>
      </div>
      <div class="detail-row">
        <span class="detail-label">脆弱冰点</span>
        <div class="detail-bar">
          <div class="detail-fill fragile" :style="{ width: (currentDiff.fragileHoldChance * 100 / 0.6) + '%' }"></div>
        </div>
      </div>
      <div class="detail-row">
        <span class="detail-label">分数倍率</span>
        <span class="detail-value multiplier">x{{ currentDiff.scoreMultiplier }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { DifficultyGrade, DifficultyConfig } from '@/types/game';
import { DIFFICULTY_CONFIGS } from '@/data/gameData';

const props = defineProps<{
  modelValue: DifficultyGrade;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: DifficultyGrade): void;
}>();

const difficulties = DIFFICULTY_CONFIGS;

const currentDiff = computed(() =>
  difficulties.find(d => d.grade === props.modelValue)
);

function selectDifficulty(grade: DifficultyGrade) {
  emit('update:modelValue', grade);
}
</script>

<style scoped>
.difficulty-selector {
  padding: 1rem 1.25rem;
  background: linear-gradient(135deg, rgba(12, 74, 110, 0.9) 0%, rgba(3, 105, 161, 0.9) 100%);
  border-radius: 12px;
  border: 1px solid rgba(147, 197, 253, 0.3);
  backdrop-filter: blur(10px);
}

.selector-title {
  font-size: 0.9rem;
  font-weight: bold;
  color: #e0f2fe;
  margin: 0 0 0.75rem 0;
}

.difficulty-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 0.25rem;
  margin-bottom: 0.75rem;
}

.diff-item {
  padding: 0.5rem 0.25rem;
  background: rgba(30, 58, 95, 0.6);
  border: 2px solid rgba(147, 197, 253, 0.2);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: center;
}

.diff-item:hover {
  background: rgba(3, 105, 161, 0.6);
  border-color: rgba(147, 197, 253, 0.4);
  transform: translateY(-2px);
}

.diff-item.active {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.3) 0%, rgba(217, 119, 6, 0.3) 100%);
  border-color: #fbbf24;
  box-shadow: 0 0 10px rgba(251, 191, 36, 0.3);
}

.diff-grade {
  font-size: 0.75rem;
  font-weight: bold;
  color: #e0f2fe;
  margin-bottom: 0.1rem;
}

.diff-name {
  font-size: 0.6rem;
  color: #7dd3fc;
}

.diff-detail {
  padding-top: 0.75rem;
  border-top: 1px solid rgba(147, 197, 253, 0.15);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.detail-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.detail-label {
  font-size: 0.7rem;
  color: #7dd3fc;
  width: 60px;
  flex-shrink: 0;
}

.detail-bar {
  flex: 1;
  height: 6px;
  background: rgba(30, 58, 95, 0.8);
  border-radius: 3px;
  overflow: hidden;
}

.detail-fill {
  height: 100%;
  background: linear-gradient(90deg, #22c55e 0%, #84cc16 100%);
  border-radius: 3px;
  transition: width 0.3s ease;
}

.detail-fill.quality {
  background: linear-gradient(90deg, #06b6d4 0%, #3b82f6 100%);
}

.detail-fill.fragile {
  background: linear-gradient(90deg, #f97316 0%, #ef4444 100%);
}

.detail-value {
  font-size: 0.8rem;
  font-weight: bold;
  color: #e0f2fe;
}

.detail-value.multiplier {
  color: #fbbf24;
}
</style>
