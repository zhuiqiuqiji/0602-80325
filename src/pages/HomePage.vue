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
      <p class="game-subtitle">征服冰瀑，挑战极限！</p>
    </header>

    <main class="game-main">
      <aside class="side-panel left-panel">
        <ScorePanel
          :score="gameScore"
          :time="gameTime"
          :height="gameHeight"
          :combo="gameCombo"
        />
        <ControlsGuide />
      </aside>

      <div class="game-area">
        <div v-if="!gameStarted" class="start-overlay">
          <div class="start-content">
            <div class="start-icon">🏔️</div>
            <h2 class="start-title">准备挑战</h2>
            <p class="start-desc">使用手镐和冰爪，攀登到冰瀑顶端！</p>
            <button class="start-btn" @click="startGame">
              <span class="btn-icon">▶</span>
              开始游戏
            </button>
            <div class="start-tips">
              <p>🎮 Q/E 控制左右手镐</p>
              <p>🥾 A/D 控制左右冰爪</p>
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
          </div>
        </div>
      </div>

      <aside class="side-panel right-panel">
        <div class="info-card">
          <h3 class="card-title">🏔️ 冰瀑信息</h3>
          <div class="info-row">
            <span class="info-label">难度</span>
            <span class="info-value medium">中等</span>
          </div>
          <div class="info-row">
            <span class="info-label">高度</span>
            <span class="info-value">60m</span>
          </div>
          <div class="info-row">
            <span class="info-label">冰点数量</span>
            <span class="info-value">80+</span>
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
        </div>

        <div class="info-card tip-card">
          <h3 class="card-title">💡 小技巧</h3>
          <ul class="tip-list">
            <li>交替使用手脚保持平衡</li>
            <li>瞄准冰点中心获得完美命中</li>
            <li>连续命中获得连击加分</li>
            <li>尽量走直线节省时间</li>
          </ul>
        </div>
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
import { ref, computed } from 'vue';
import IceClimbCanvas from '@/components/game/IceClimbCanvas.vue';
import ScorePanel from '@/components/game/ScorePanel.vue';
import ControlsGuide from '@/components/game/ControlsGuide.vue';
import ResultModal from '@/components/game/ResultModal.vue';

const gameCanvasRef = ref<InstanceType<typeof IceClimbCanvas> | null>(null);
const gameStarted = ref(false);
const gameStatus = ref<string>('idle');
const showResult = ref(false);
const isWin = ref(false);

const gameScore = ref(0);
const gameTime = ref(0);
const gameHeight = ref(0);
const gameCombo = ref(0);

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

function handleGameStateChange(status: string) {
  gameStatus.value = status;
}

function handleResult(result: GameResult) {
  gameResult.value = result;
  isWin.value = gameStatus.value === 'won';
  showResult.value = true;
}

function handleScoreUpdate(state: any) {
  gameScore.value = state.score;
  gameTime.value = state.time;
  gameHeight.value = state.currentHeight;
  gameCombo.value = state.combo;
}

function handleRestart() {
  showResult.value = false;
  restartGame();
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
</script>

<style scoped>
.game-container {
  min-height: 100vh;
  background: linear-gradient(180deg, #0c1929 0%, #164e63 50%, #0e7490 100%);
  position: relative;
  overflow: hidden;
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
  margin-bottom: 1.5rem;
  position: relative;
  z-index: 2;
}

.game-title {
  font-size: 2.5rem;
  font-weight: bold;
  color: #e0f2fe;
  margin: 0;
  text-shadow: 0 4px 20px rgba(56, 189, 248, 0.5),
               0 0 40px rgba(56, 189, 248, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
}

.title-icon {
  font-size: 2rem;
  animation: bounce 2s ease-in-out infinite;
}

.title-icon:last-child {
  animation-delay: 0.5s;
}

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}

.game-subtitle {
  color: #7dd3fc;
  font-size: 1rem;
  margin-top: 0.5rem;
}

.game-main {
  display: flex;
  gap: 1.5rem;
  align-items: flex-start;
  position: relative;
  z-index: 2;
}

.side-panel {
  width: 220px;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.game-area {
  position: relative;
}

.start-overlay {
  position: absolute;
  inset: 0;
  background: rgba(12, 74, 110, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  z-index: 10;
  backdrop-filter: blur(5px);
}

.start-content {
  text-align: center;
  color: white;
  padding: 2rem;
}

.start-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.start-title {
  font-size: 2rem;
  font-weight: bold;
  margin: 0 0 0.5rem 0;
  color: #e0f2fe;
}

.start-desc {
  color: #7dd3fc;
  margin-bottom: 1.5rem;
}

.start-btn {
  padding: 1rem 2.5rem;
  font-size: 1.25rem;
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

.start-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 30px rgba(245, 158, 11, 0.5);
}

.btn-icon {
  font-size: 1rem;
}

.start-tips {
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 1px solid rgba(147, 197, 253, 0.2);
}

.start-tips p {
  margin: 0.5rem 0;
  font-size: 0.875rem;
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
  font-size: 0.875rem;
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
  background: rgba(12, 74, 110, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  z-index: 10;
  backdrop-filter: blur(5px);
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
.restart-btn {
  display: block;
  width: 200px;
  margin: 0.75rem auto;
  padding: 0.875rem 1.5rem;
  font-size: 1rem;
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
  background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(107, 114, 128, 0.3);
}

.restart-btn:hover {
  transform: translateY(-2px);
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
  font-size: 0.8rem;
  color: #bae6fd;
}

.hold-dot {
  width: 16px;
  height: 10px;
  border-radius: 50%;
  box-shadow: 0 0 8px currentColor;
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

@media (max-width: 1100px) {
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
    min-width: 180px;
  }
}

@media (max-width: 640px) {
  .game-title {
    font-size: 1.75rem;
  }

  .side-panel {
    width: 100%;
  }
}
</style>
