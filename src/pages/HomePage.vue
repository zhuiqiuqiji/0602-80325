<template>
  <div class="game-container">
    <div class="snowflakes" aria-hidden="true">
      <div v-for="i in 20" :key="i" class="snowflake" :style="getSnowflakeStyle(i)">❄</div>
    </div>

    <header class="game-header">
      <h1 class="game-title">
        <span class="title-icon">🧗</span>
        攀冰挑战
        <span class="title-icon">❄️</span>
      </h1>
      <div class="player-stats">
        <span class="stat-item">
          <span class="stat-icon">💰</span>
          <span class="stat-value">{{ progress.coins.toLocaleString() }}</span>
        </span>
        <span class="stat-item">
          <span class="stat-icon">🏆</span>
          <span class="stat-value">{{ progress.totalScore.toLocaleString() }}</span>
        </span>
        <span class="stat-item">
          <span class="stat-icon">🎮</span>
          <span class="stat-value">{{ progress.gamesPlayed }} 局</span>
        </span>
      </div>
    </header>

    <main class="game-main">
      <aside class="side-panel left-panel">
        <ScorePanel
          :score="gameScore"
          :time="gameTime"
          :height="gameHeight"
          :combo="gameCombo"
          :stamina="gameStamina"
          :max-stamina="gameMaxStamina"
          :difficulty="selectedDifficulty"
          :coins="progress.coins"
        />
        <ModeSelector v-model="selectedMode" />
        <MapSelector
          v-model="selectedMap"
          :unlocked-maps="progress.unlockedMaps"
          :best-scores="progress.bestScores"
        />
        <DifficultySelector v-model="selectedDifficulty" />
        <ControlsGuide />
      </aside>

      <div class="game-area">
        <div v-if="!gameStarted" class="start-overlay">
          <div class="start-content">
            <div class="start-icon">🏔️</div>
            <h2 class="start-title">准备挑战</h2>
            <p class="start-desc">{{ currentMap?.description }}</p>
            <div class="start-info">
              <span class="info-badge">{{ currentMap?.name }}</span>
              <span class="info-badge difficulty">{{ selectedDifficulty }}</span>
              <span class="info-badge mode">{{ selectedMode === 'training' ? '训练模式' : '比赛模式' }}</span>
            </div>
            <button class="start-btn" @click="startGame" :disabled="!canStart">
              <span class="btn-icon">▶</span>
              开始游戏
            </button>
            <div v-if="!canStart" class="lock-hint">
              🔒 该地图尚未解锁
            </div>
            <div class="start-tips">
              <p>🎮 Q/E 控制左右手镐</p>
              <p>🥾 A/D 控制左右冰爪</p>
              <p>⏸️ 空格键暂停游戏</p>
            </div>
          </div>
        </div>

        <IceClimbCanvas
          ref="gameCanvasRef"
          :game-status="gameStatus"
          @game-state-change="handleGameStateChange"
          @result="handleResult"
          @score-update="handleScoreUpdate"
        />

        <div v-if="gameStarted && gameStatus === 'playing'" class="game-controls">
          <button class="control-btn pause-btn" @click="pauseGame">
            ⏸️ 暂停
          </button>
        </div>

        <div v-if="gameStatus === 'paused'" class="pause-overlay">
          <div class="pause-content">
            <h3>⏸️ 游戏暂停</h3>
            <button class="resume-btn" @click="resumeGame">▶️ 继续游戏</button>
            <button class="restart-btn" @click="restartGame">🔄 重新开始</button>
            <button class="menu-btn" @click="backToMenu">🏠 返回菜单</button>
          </div>
        </div>
      </div>

      <aside class="side-panel right-panel">
        <div class="shop-tabs">
          <button
            class="tab-btn"
            :class="{ active: activeTab === 'shop' }"
            @click="activeTab = 'shop'"
          >
            🛒 装备商店
          </button>
          <button
            class="tab-btn"
            :class="{ active: activeTab === 'info' }"
            @click="activeTab = 'info'"
          >
            📋 游戏信息
          </button>
        </div>

        <EquipmentShop
          v-if="activeTab === 'shop'"
          :equipment="progress.equipment"
          :coins="progress.coins"
          :total-stats="totalStats"
          @buy="handleBuyEquipment"
          @equip="handleEquipItem"
        />

        <template v-else>
          <div class="info-card">
            <h3 class="card-title">🏔️ 冰壁信息</h3>
            <div class="info-row">
              <span class="info-label">地图</span>
              <span class="info-value">{{ currentMap?.name }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">难度</span>
              <span class="info-value medium">{{ selectedDifficulty }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">高度</span>
              <span class="info-value">{{ currentMap ? Math.floor(currentMap.height / 50) : 0 }}m</span>
            </div>
            <div class="info-row">
              <span class="info-label">模式</span>
              <span class="info-value">{{ selectedMode === 'training' ? '训练' : '比赛' }}</span>
            </div>
          </div>

          <div class="info-card">
            <h3 class="card-title">💎 冰点类型</h3>
            <div class="hold-type">
              <div class="hold-dot normal"></div>
              <span>普通冰点</span>
            </div>
            <div class="hold-type">
              <div class="hold-dot bonus"></div>
              <span>奖励冰点 (高分)</span>
            </div>
            <div class="hold-type">
              <div class="hold-dot fragile"></div>
              <span>脆弱冰点 (易碎)</span>
            </div>
            <div class="hold-type">
              <div class="hold-dot overhang"></div>
              <span>悬垂冰点 (难)</span>
            </div>
          </div>

          <div class="info-card tip-card">
            <h3 class="card-title">💡 小技巧</h3>
            <ul class="tip-list">
              <li>交替使用手脚保持平衡</li>
              <li>瞄准冰点中心获得完美命中</li>
              <li>连续命中获得连击加分</li>
              <li>尽量走直线节省时间</li>
              <li>注意体力消耗，适时休息</li>
              <li>好装备能大幅提升成绩</li>
            </ul>
          </div>
        </template>
      </aside>
    </main>

    <ResultModal
      :visible="showResult"
      :result="gameResult"
      :is-win="isWin"
      @close="showResult = false"
      @restart="handleRestart"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import IceClimbCanvas from '@/components/game/IceClimbCanvas.vue';
import ScorePanel from '@/components/game/ScorePanel.vue';
import ControlsGuide from '@/components/game/ControlsGuide.vue';
import ResultModal from '@/components/game/ResultModal.vue';
import ModeSelector from '@/components/game/ModeSelector.vue';
import MapSelector from '@/components/game/MapSelector.vue';
import DifficultySelector from '@/components/game/DifficultySelector.vue';
import EquipmentShop from '@/components/game/EquipmentShop.vue';
import { usePlayerProgress } from '@/composables/game/usePlayerProgress';
import { ICE_MAPS } from '@/data/gameData';
import type { MapId, DifficultyGrade, GameMode } from '@/types/game';

const playerProgress = usePlayerProgress();
const progress = playerProgress.progress;
const totalStats = playerProgress.totalStats;

const gameCanvasRef = ref<InstanceType<typeof IceClimbCanvas> | null>(null);
const gameStarted = ref(false);
const gameStatus = ref<string>('idle');
const showResult = ref(false);
const isWin = ref(false);
const activeTab = ref<'shop' | 'info'>('info');

const gameScore = ref(0);
const gameTime = ref(0);
const gameHeight = ref(0);
const gameCombo = ref(0);
const gameStamina = ref(100);
const gameMaxStamina = ref(100);

const selectedMode = ref<GameMode>('training');
const selectedMap = ref<MapId>('rockies');
const selectedDifficulty = ref<DifficultyGrade>('WI3');

const currentMap = computed(() =>
  ICE_MAPS.find(m => m.id === selectedMap.value)
);

const canStart = computed(() =>
  playerProgress.isMapUnlocked(selectedMap.value)
);

interface GameResult {
  timeScore: number;
  techniqueScore: number;
  heightScore: number;
  comboBonus: number;
  totalScore: number;
  grade: string;
  timeUsed: number;
  maxHeight: number;
}

const gameResult = ref<GameResult | null>(null);

function startGame() {
  if (!canStart.value) return;
  gameStarted.value = true;
  gameStatus.value = 'playing';
  showResult.value = false;
}

function pauseGame() {
  gameStatus.value = 'paused';
}

function resumeGame() {
  gameStatus.value = 'resumed';
}

function restartGame() {
  gameStatus.value = 'restart';
  showResult.value = false;
  gameResult.value = null;
}

function backToMenu() {
  gameStarted.value = false;
  gameStatus.value = 'idle';
  showResult.value = false;
  gameResult.value = null;
}

function handleGameStateChange(status: string) {
  gameStatus.value = status;
}

function handleResult(result: GameResult) {
  gameResult.value = result;
  isWin.value = gameStatus.value === 'won';
  showResult.value = true;
  progress.value = { ...progress.value };
}

function handleScoreUpdate(state: any) {
  gameScore.value = state.score;
  gameTime.value = state.time;
  gameHeight.value = state.currentHeight;
  gameCombo.value = state.combo;
  if (state.climber) {
    gameStamina.value = state.climber.stamina;
    gameMaxStamina.value = state.climber.maxStamina;
  }
}

function handleRestart() {
  showResult.value = false;
  restartGame();
}

function handleBuyEquipment(equipmentId: string) {
  playerProgress.buyEquipment(equipmentId);
}

function handleEquipItem(equipmentId: string) {
  playerProgress.equipItem(equipmentId);
}

function getSnowflakeStyle(index: number) {
  const left = (index * 5 + Math.random() * 3) % 100;
  const animationDuration = 10 + (index % 5) * 2;
  const delay = (index % 10) * 0.5;
  const size = 0.5 + (index % 4) * 0.3;
  return {
    left: `${left}%`,
    animationDuration: `${animationDuration}s`,
    animationDelay: `${delay}s`,
    fontSize: `${size}rem`,
    opacity: 0.3 + (index % 3) * 0.2,
  };
}

watch(selectedMap, (newMap) => {
  if (gameCanvasRef.value) {
    (gameCanvasRef.value as any).setMap?.(newMap);
  }
});

watch(selectedDifficulty, (newDiff) => {
  if (gameCanvasRef.value) {
    (gameCanvasRef.value as any).setDifficulty?.(newDiff);
  }
});

watch(selectedMode, (newMode) => {
  if (gameCanvasRef.value) {
    (gameCanvasRef.value as any).setMode?.(newMode);
  }
});
</script>

<style scoped>
.game-container {
  min-height: 100vh;
  background: linear-gradient(180deg, #0c1929 0%, #164e63 50%, #0e7490 100%);
  position: relative;
  overflow-x: hidden;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.snowflakes {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}

.snowflake {
  position: absolute;
  top: -10%;
  color: white;
  animation: snowfall linear infinite;
}

@keyframes snowfall {
  0% {
    transform: translateY(0) rotate(0deg);
  }
  100% {
    transform: translateY(110vh) rotate(360deg);
  }
}

.game-header {
  text-align: center;
  margin-bottom: 1rem;
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 1200px;
}

.game-title {
  font-size: 2rem;
  font-weight: bold;
  color: #e0f2fe;
  margin: 0 0 0.5rem 0;
  text-shadow: 0 4px 20px rgba(56, 189, 248, 0.5),
               0 0 40px rgba(56, 189, 248, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
}

.title-icon {
  font-size: 1.75rem;
  animation: bounce 2s ease-in-out infinite;
}

.title-icon:last-child {
  animation-delay: 0.5s;
}

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}

.player-stats {
  display: flex;
  justify-content: center;
  gap: 1.5rem;
  flex-wrap: wrap;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.35rem 0.85rem;
  background: rgba(12, 74, 110, 0.8);
  border-radius: 20px;
  border: 1px solid rgba(147, 197, 253, 0.3);
  backdrop-filter: blur(5px);
}

.stat-icon {
  font-size: 0.9rem;
}

.stat-value {
  font-size: 0.85rem;
  font-weight: 600;
  color: #fbbf24;
  font-variant-numeric: tabular-nums;
}

.game-main {
  display: flex;
  gap: 1.25rem;
  align-items: flex-start;
  position: relative;
  z-index: 2;
  max-width: 1200px;
  width: 100%;
  justify-content: center;
}

.side-panel {
  width: 240px;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  flex-shrink: 0;
}

.game-area {
  position: relative;
  flex-shrink: 0;
}

.start-overlay {
  position: absolute;
  inset: 0;
  background: rgba(12, 74, 110, 0.92);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  z-index: 10;
  backdrop-filter: blur(8px);
}

.start-content {
  text-align: center;
  color: white;
  padding: 2rem 2.5rem;
  max-width: 450px;
}

.start-icon {
  font-size: 4rem;
  margin-bottom: 0.75rem;
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.start-title {
  font-size: 1.75rem;
  font-weight: bold;
  margin: 0 0 0.5rem 0;
  color: #e0f2fe;
}

.start-desc {
  color: #7dd3fc;
  margin-bottom: 1rem;
  font-size: 0.85rem;
  line-height: 1.5;
}

.start-info {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
}

.info-badge {
  padding: 0.25rem 0.75rem;
  background: rgba(30, 58, 95, 0.8);
  border-radius: 20px;
  font-size: 0.75rem;
  color: #7dd3fc;
  border: 1px solid rgba(147, 197, 253, 0.3);
}

.info-badge.difficulty {
  color: #fbbf24;
  border-color: rgba(251, 191, 36, 0.4);
}

.info-badge.mode {
  color: #34d399;
  border-color: rgba(52, 211, 153, 0.4);
}

.start-btn {
  padding: 0.85rem 2rem;
  font-size: 1.15rem;
  font-weight: bold;
  color: white;
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  border: none;
  border-radius: 12px;
  cursor: pointer;
  box-shadow: 0 4px 20px rgba(245, 158, 11, 0.4);
  transition: all 0.3s ease;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.start-btn:hover:not(:disabled) {
  transform: translateY(-3px);
  box-shadow: 0 8px 30px rgba(245, 158, 11, 0.5);
}

.start-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-icon {
  font-size: 0.9rem;
}

.lock-hint {
  margin-top: 0.75rem;
  font-size: 0.8rem;
  color: #f87171;
}

.start-tips {
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid rgba(147, 197, 253, 0.2);
}

.start-tips p {
  margin: 0.4rem 0;
  font-size: 0.8rem;
  color: #bae6fd;
}

.game-controls {
  position: absolute;
  top: 1rem;
  right: 1rem;
  z-index: 5;
}

.control-btn {
  padding: 0.5rem 1rem;
  font-size: 0.8rem;
  border-radius: 8px;
  border: 1px solid rgba(147, 197, 253, 0.3);
  background: rgba(12, 74, 110, 0.8);
  color: #e0f2fe;
  cursor: pointer;
  transition: all 0.2s ease;
  backdrop-filter: blur(5px);
}

.control-btn:hover {
  background: rgba(3, 105, 161, 0.9);
}

.pause-overlay {
  position: absolute;
  inset: 0;
  background: rgba(12, 74, 110, 0.92);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  z-index: 10;
  backdrop-filter: blur(8px);
}

.pause-content {
  text-align: center;
  color: white;
}

.pause-content h3 {
  font-size: 1.5rem;
  margin: 0 0 1.5rem 0;
  color: #e0f2fe;
}

.resume-btn,
.restart-btn,
.menu-btn {
  display: block;
  width: 180px;
  margin: 0.65rem auto;
  padding: 0.75rem 1.25rem;
  font-size: 0.95rem;
  font-weight: bold;
  border-radius: 10px;
  border: none;
  cursor: pointer;
  transition: all 0.2s ease;
}

.resume-btn {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(16, 185, 129, 0.4);
}

.resume-btn:hover {
  transform: translateY(-2px);
}

.restart-btn {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(245, 158, 11, 0.4);
}

.restart-btn:hover {
  transform: translateY(-2px);
}

.menu-btn {
  background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(107, 114, 128, 0.3);
}

.menu-btn:hover {
  transform: translateY(-2px);
}

.shop-tabs {
  display: flex;
  gap: 0.25rem;
  margin-bottom: 0.5rem;
}

.tab-btn {
  flex: 1;
  padding: 0.5rem 0.75rem;
  font-size: 0.75rem;
  background: rgba(30, 58, 95, 0.6);
  border: 1px solid rgba(147, 197, 253, 0.2);
  border-radius: 8px;
  color: #7dd3fc;
  cursor: pointer;
  transition: all 0.2s ease;
  font-weight: 500;
}

.tab-btn:hover {
  background: rgba(3, 105, 161, 0.6);
  color: #e0f2fe;
}

.tab-btn.active {
  background: rgba(245, 158, 11, 0.25);
  border-color: #fbbf24;
  color: #fbbf24;
}

.info-card {
  padding: 1rem 1.25rem;
  background: linear-gradient(135deg, rgba(12, 74, 110, 0.9) 0%, rgba(3, 105, 161, 0.9) 100%);
  border-radius: 12px;
  border: 1px solid rgba(147, 197, 253, 0.3);
  backdrop-filter: blur(10px);
}

.card-title {
  font-size: 0.9rem;
  font-weight: bold;
  color: #e0f2fe;
  margin: 0 0 0.75rem 0;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.375rem 0;
  font-size: 0.8rem;
}

.info-label {
  color: #7dd3fc;
}

.info-value {
  color: #e0f2fe;
  font-weight: 600;
}

.info-value.medium {
  color: #fbbf24;
}

.hold-type {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0;
  font-size: 0.75rem;
  color: #bae6fd;
}

.hold-dot {
  width: 16px;
  height: 10px;
  border-radius: 50%;
  box-shadow: 0 0 8px currentColor;
  flex-shrink: 0;
}

.hold-dot.normal {
  background: rgba(255, 255, 255, 0.8);
  color: rgba(255, 255, 255, 0.5);
}

.hold-dot.bonus {
  background: #fbbf24;
  color: #fbbf24;
}

.hold-dot.fragile {
  background: #f87171;
  color: #f87171;
}

.hold-dot.overhang {
  background: #a78bfa;
  color: #a78bfa;
}

.tip-list {
  margin: 0;
  padding-left: 1.25rem;
  font-size: 0.75rem;
  color: #bae6fd;
  line-height: 1.6;
}

.tip-list li {
  margin: 0.25rem 0;
}

.tip-card {
  background: linear-gradient(135deg, rgba(30, 64, 175, 0.8) 0%, rgba(37, 99, 235, 0.8) 100%);
}

@media (max-width: 1150px) {
  .game-main {
    flex-direction: column;
    align-items: center;
  }

  .side-panel {
    width: 100%;
    max-width: 600px;
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: center;
  }

  .left-panel {
    order: 2;
  }

  .right-panel {
    order: 3;
  }

  .game-area {
    order: 1;
  }

  .info-card {
    flex: 1;
    min-width: 200px;
  }
}

@media (max-width: 640px) {
  .game-title {
    font-size: 1.5rem;
  }

  .side-panel {
    width: 100%;
  }

  .start-content {
    padding: 1.5rem;
  }

  .start-title {
    font-size: 1.5rem;
  }
}
</style>
