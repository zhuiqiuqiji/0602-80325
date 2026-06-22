<template>
  <div class="mode-selector">
    <h3 class="selector-title">🎮 游戏模式</h3>
    <div class="mode-buttons">
      <button
        class="mode-btn"
        :class="{ active: modelValue === 'training' }"
        @click="selectMode('training')"
      >
        <div class="mode-icon">🎯</div>
        <div class="mode-name">训练模式</div>
        <div class="mode-desc">轻松练习，提升技巧</div>
      </button>
      <button
        class="mode-btn"
        :class="{ active: modelValue === 'competition' }"
        @click="selectMode('competition')"
      >
        <div class="mode-icon">🏆</div>
        <div class="mode-name">比赛模式</div>
        <div class="mode-desc">限时挑战，争夺高分</div>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { GameMode } from '@/types/game';

const props = defineProps<{
  modelValue: GameMode;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: GameMode): void;
}>();

function selectMode(mode: GameMode) {
  emit('update:modelValue', mode);
}
</script>

<style scoped>
.mode-selector {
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

.mode-buttons {
  display: flex;
  gap: 0.75rem;
}

.mode-btn {
  flex: 1;
  padding: 0.75rem 0.5rem;
  background: rgba(30, 58, 95, 0.6);
  border: 2px solid rgba(147, 197, 253, 0.2);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: center;
}

.mode-btn:hover {
  background: rgba(3, 105, 161, 0.6);
  border-color: rgba(147, 197, 253, 0.4);
  transform: translateY(-2px);
}

.mode-btn.active {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.3) 0%, rgba(217, 119, 6, 0.3) 100%);
  border-color: #fbbf24;
  box-shadow: 0 0 15px rgba(251, 191, 36, 0.3);
}

.mode-icon {
  font-size: 1.5rem;
  margin-bottom: 0.25rem;
}

.mode-name {
  font-size: 0.8rem;
  font-weight: bold;
  color: #e0f2fe;
  margin-bottom: 0.15rem;
}

.mode-desc {
  font-size: 0.65rem;
  color: #7dd3fc;
  line-height: 1.3;
}
</style>
