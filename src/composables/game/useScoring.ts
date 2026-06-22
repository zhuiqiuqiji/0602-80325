import { ref, computed } from 'vue';
import type { GameState, ScoreResult } from '@/types/game';
import { reactive } from 'vue';

const PERFECT_HIT_BONUS = 100;
const NORMAL_HIT_SCORE = 50;
const FRAGILE_HIT_SCORE = 80;
const BONUS_HIT_SCORE = 150;
const COMBO_MULTIPLIER = 0.1;
const HEIGHT_SCORE_PER_METER = 10;

export function useScoring() {
  const state = reactive<GameState>({
    status: 'idle',
    score: 0,
    time: 0,
    maxHeight: 0,
    currentHeight: 0,
    combo: 0,
    totalHoldsUsed: 0,
    totalSwings: 0,
    perfectHits: 0,
  });

  const difficultyMultiplier = ref(1);

  const comboMultiplier = computed(() => 1 + state.combo * COMBO_MULTIPLIER);

  function addHoldScore(type: string, isPerfect: boolean = false) {
    let baseScore = NORMAL_HIT_SCORE;

    if (type === 'fragile') baseScore = FRAGILE_HIT_SCORE;
    if (type === 'bonus') baseScore = BONUS_HIT_SCORE;

    if (isPerfect) {
      baseScore += PERFECT_HIT_BONUS;
      state.perfectHits++;
    }

    const finalScore = Math.floor(baseScore * comboMultiplier.value * difficultyMultiplier.value);
    state.score += finalScore;
    state.totalHoldsUsed++;
    state.combo++;

    return finalScore;
  }

  function addHeightScore(height: number) {
    const heightMeters = Math.floor(height / 50);
    if (heightMeters > state.maxHeight) {
      const diff = heightMeters - state.maxHeight;
      state.score += diff * HEIGHT_SCORE_PER_METER;
      state.maxHeight = heightMeters;
    }
    state.currentHeight = heightMeters;
  }

  function missHit() {
    state.combo = 0;
    state.totalSwings++;
  }

  function successfulSwing() {
    state.totalSwings++;
  }

  function updateTime(dt: number) {
    state.time += dt;
  }

  function calculateFinalScore(): ScoreResult {
    const timeBonus = Math.max(0, 3000 - state.time * 10);
    const techniqueScore = state.totalSwings > 0
      ? Math.floor((state.perfectHits / state.totalSwings) * 500)
      : 0;
    const heightScore = state.maxHeight * HEIGHT_SCORE_PER_METER;
    const comboBonus = state.combo * 20;
    const totalScore = state.score + Math.floor(timeBonus) + techniqueScore + comboBonus - heightScore;

    let grade = 'D';
    if (totalScore >= 5000) grade = 'S';
    else if (totalScore >= 4000) grade = 'A';
    else if (totalScore >= 3000) grade = 'B';
    else if (totalScore >= 1500) grade = 'C';

    return {
      timeScore: Math.floor(timeBonus),
      techniqueScore,
      heightScore,
      comboBonus,
      totalScore,
      grade,
      timeUsed: state.time,
      maxHeight: state.maxHeight,
    };
  }

  function reset() {
    state.status = 'idle';
    state.score = 0;
    state.time = 0;
    state.maxHeight = 0;
    state.currentHeight = 0;
    state.combo = 0;
    state.totalHoldsUsed = 0;
    state.totalSwings = 0;
    state.perfectHits = 0;
    difficultyMultiplier.value = 1;
  }

  function setStatus(status: GameState['status']) {
    state.status = status;
  }

  function applyDifficultyMultiplier(multiplier: number) {
    difficultyMultiplier.value = multiplier;
  }

  return {
    state,
    comboMultiplier,
    difficultyMultiplier,
    addHoldScore,
    addHeightScore,
    missHit,
    successfulSwing,
    updateTime,
    calculateFinalScore,
    reset,
    setStatus,
    applyDifficultyMultiplier,
  };
}
