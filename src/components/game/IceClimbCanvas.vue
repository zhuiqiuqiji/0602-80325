<template>
  <div class="game-canvas-wrapper">
    <canvas ref="canvasRef" class="game-canvas"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, onUnmounted } from 'vue';
import { useGameEngine } from '@/composables/game/useGameEngine';

const props = defineProps<{
  gameStatus: string;
}>();

const emit = defineEmits<{
  (e: 'gameStateChange', state: any): void;
  (e: 'result', result: any): void;
  (e: 'scoreUpdate', score: any): void;
}>();

const canvasRef = ref<HTMLCanvasElement | null>(null);
const {
  initCanvas,
  status,
  scoreState,
  result,
  startGame,
  pauseGame,
  resumeGame,
  restartGame,
  climber,
  setMap,
  setDifficulty,
  setMode,
  cleanup } = useGameEngine();

let unwatch: (() => void) | null = null;

onMounted(() => {
  if (canvasRef.value) {
    initCanvas(canvasRef.value);
  }

  unwatch = watch(scoreState, (state) => {
    emit('scoreUpdate', { ...state, climber: { ...climber } });
  }, { deep: true });
});

onUnmounted(() => {
  if (unwatch) {
    unwatch();
  }
  cleanup();
});

watch(() => props.gameStatus, (newStatus) => {
  if (newStatus === 'playing' && status.value !== 'playing') {
    startGame();
  } else if (newStatus === 'paused') {
    pauseGame();
  } else if (newStatus === 'resumed') {
    resumeGame();
  } else if (newStatus === 'restart') {
    restartGame();
  }
});

watch(status, (newStatus) => {
  emit('gameStateChange', newStatus);
  if (newStatus === 'won' || newStatus === 'failed') {
    emit('result', result.value);
  }
});

defineExpose({
  startGame,
  pauseGame,
  resumeGame,
  restartGame,
  setMap,
  setDifficulty,
  setMode,
});
</script>

<style scoped>
.game-canvas-wrapper {
  position: relative;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 30px rgba(56, 189, 248, 0.2);
  border: 2px solid rgba(147, 197, 253, 0.3);
}

.game-canvas {
  display: block;
  background: linear-gradient(180deg, #0c4a6e 0%, #0369a1 100%);
}
</style>
