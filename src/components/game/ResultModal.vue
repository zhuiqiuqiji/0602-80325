<template>
  <Transition name="modal">
    <div v-if="visible" class="modal-overlay" @click="$emit('close')">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2 class="modal-title">{{ isWin ? '🎉 登顶成功！' : '💪 继续加油！' }}</h2>
          <div class="grade-badge" :class="gradeClass">
            {{ result?.grade || '-' }}
          </div>
        </div>

        <div class="score-breakdown">
          <div class="score-item">
            <span class="score-label">🏔️ 高度得分</span>
            <span class="score-value">{{ result?.heightScore || 0 }}</span>
          </div>
          <div class="score-item">
            <span class="score-label">⏱️ 时间奖励</span>
            <span class="score-value">{{ result?.timeScore || 0 }}</span>
          </div>
          <div class="score-item">
            <span class="score-label">🎯 技巧得分</span>
            <span class="score-value">{{ result?.techniqueScore || 0 }}</span>
          </div>
          <div class="score-item">
            <span class="score-label">🔥 连击奖励</span>
            <span class="score-value">{{ result?.comboBonus || 0 }}</span>
          </div>
        </div>

        <div class="total-score">
          <span class="total-label">总得分</span>
          <span class="total-value">{{ result?.totalScore || 0 }}</span>
        </div>

        <div class="stats-row">
          <div class="stat-item">
            <span class="stat-value">{{ formatTime(result?.timeUsed || 0) }}</span>
            <span class="stat-label">用时</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ result?.maxHeight || 0 }}m</span>
            <span class="stat-label">最高高度</span>
          </div>
        </div>

        <div class="modal-actions">
          <button class="btn btn-primary" @click="$emit('restart')">
            🔄 再来一次
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed } from 'vue';

interface ScoreResult {
  timeScore: number;
  techniqueScore: number;
  heightScore: number;
  comboBonus: number;
  totalScore: number;
  grade: string;
  timeUsed: number;
  maxHeight: number;
}

const props = defineProps<{
  visible: boolean;
  result: ScoreResult | null;
  isWin: boolean;
}>();

defineEmits<{
  (e: 'close'): void;
  (e: 'restart'): void;
}>();

const gradeClass = computed(() => {
  const grade = props.result?.grade || 'D';
  return `grade-${grade.toLowerCase()}`;
});

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  backdrop-filter: blur(4px);
}

.modal-content {
  background: linear-gradient(145deg, #0c4a6e 0%, #075985 50%, #0369a1 100%);
  border-radius: 20px;
  padding: 2rem;
  width: 90%;
  max-width: 420px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5),
              0 0 60px rgba(56, 189, 248, 0.2),
              inset 0 1px 0 rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(147, 197, 253, 0.3);
}

.modal-header {
  text-align: center;
  margin-bottom: 1.5rem;
}

.modal-title {
  font-size: 1.75rem;
  font-weight: bold;
  color: #e0f2fe;
  margin: 0 0 1rem 0;
}

.grade-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 80px;
  height: 80px;
  border-radius: 50%;
  font-size: 2.5rem;
  font-weight: bold;
  box-shadow: 0 0 30px currentColor;
}

.grade-s {
  background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);
  color: #78350f;
}

.grade-a {
  background: linear-gradient(135deg, #34d399 0%, #10b981 100%);
  color: #064e3b;
}

.grade-b {
  background: linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%);
  color: #1e3a8a;
}

.grade-c {
  background: linear-gradient(135deg, #a78bfa 0%, #8b5cf6 100%);
  color: #4c1d95;
}

.grade-d {
  background: linear-gradient(135deg, #f87171 0%, #ef4444 100%);
  color: #7f1d1d;
}

.score-breakdown {
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 12px;
}

.score-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0;
  color: #bae6fd;
  font-size: 0.9rem;
}

.score-item + .score-item {
  border-top: 1px solid rgba(147, 197, 253, 0.1);
}

.score-value {
  font-weight: bold;
  color: #fbbf24;
}

.total-score {
  text-align: center;
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: linear-gradient(135deg, rgba(251, 191, 36, 0.2) 0%, rgba(245, 158, 11, 0.2) 100%);
  border-radius: 12px;
  border: 1px solid rgba(251, 191, 36, 0.3);
}

.total-label {
  display: block;
  font-size: 0.875rem;
  color: #fde68a;
  margin-bottom: 0.25rem;
}

.total-value {
  font-size: 2.5rem;
  font-weight: bold;
  color: #fbbf24;
  text-shadow: 0 0 20px rgba(251, 191, 36, 0.5);
}

.stats-row {
  display: flex;
  justify-content: space-around;
  margin-bottom: 1.5rem;
}

.stat-item {
  text-align: center;
}

.stat-value {
  display: block;
  font-size: 1.25rem;
  font-weight: bold;
  color: #e0f2fe;
}

.stat-label {
  font-size: 0.75rem;
  color: #7dd3fc;
}

.modal-actions {
  display: flex;
  justify-content: center;
}

.btn {
  padding: 0.875rem 2rem;
  font-size: 1rem;
  font-weight: bold;
  border-radius: 12px;
  border: none;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-primary {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(245, 158, 11, 0.4);
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(245, 158, 11, 0.5);
}

.btn-primary:active {
  transform: translateY(0);
}

.modal-enter-active,
.modal-leave-active {
  transition: all 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .modal-content,
.modal-leave-to .modal-content {
  transform: scale(0.9);
}
</style>
