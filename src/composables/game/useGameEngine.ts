import { ref, computed, onMounted, onUnmounted } from 'vue';
import type { Particle, GameStatus, MapId, DifficultyGrade, GameMode, ScoreResult } from '@/types/game';
import { useIceWall } from './useIceWall';
import { useClimber } from './useClimber';
import { useInput } from './useInput';
import { useScoring } from './useScoring';
import { usePlayerProgress } from './usePlayerProgress';
import { randomRange, distance, clamp } from '@/utils/math';

const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 700;

export function useGameEngine() {
  const canvasRef = ref<HTMLCanvasElement | null>(null);
  const ctx = ref<CanvasRenderingContext2D | null>(null);
  const animationId = ref<number | null>(null);
  const lastTime = ref(0);
  const cameraY = ref(0);
  const particles = ref<Particle[]>([]);
  const status = ref<GameStatus>('idle');
  const gameMode = ref<GameMode>('training');

  const iceWall = useIceWall();
  const { progress, totalStats, recordGame, isMapUnlocked } = usePlayerProgress();
  const { climber, stuckPoints, isStable, swingAxe, stickAxe, releaseAxe, kickFoot, setFootKicked, releaseFoot, updatePhysics, reset: resetClimber } = useClimber(300, 2400);
  const { isKeyJustPressed, consumeJustPressed } = useInput();
  const { state: scoreState, addHoldScore, addHeightScore, missHit, successfulSwing, updateTime, calculateFinalScore, reset: resetScoring, setStatus, applyDifficultyMultiplier } = useScoring();

  const result = ref<ScoreResult | null>(null);
  const scorePopups = ref<{ x: number; y: number; text: string; life: number; color: string }[]>([]);
  const selectedMap = ref<MapId>('rockies');
  const selectedDifficulty = ref<DifficultyGrade>('WI3');
  const timeLimit = ref(0);
  const remainingTime = ref(0);
  const trainingLives = ref(3);
  const maxTrainingLives = ref(3);

  const canStartGame = computed(() => isMapUnlocked(selectedMap.value));

  const modeMultiplier = computed(() => {
    return gameMode.value === 'competition' ? 1.5 : 1.0;
  });

  function initCanvas(canvas: HTMLCanvasElement) {
    canvasRef.value = canvas;
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
    ctx.value = canvas.getContext('2d');
  }

  function setMap(mapId: MapId) {
    if (!isMapUnlocked(mapId)) return false;
    selectedMap.value = mapId;
    iceWall.setMap(mapId);
    return true;
  }

  function setDifficulty(difficulty: DifficultyGrade) {
    selectedDifficulty.value = difficulty;
    iceWall.setDifficulty(difficulty);
  }

  function setMode(mode: GameMode) {
    gameMode.value = mode;
  }

  function startGame() {
    if (status.value === 'playing') return;
    if (!canStartGame.value) return;

    iceWall.setMap(selectedMap.value);
    iceWall.setDifficulty(selectedDifficulty.value);
    iceWall.reset();

    const startY = iceWall.height.value - 150;
    resetClimber(iceWall.width.value / 2, startY);
    resetScoring();
    applyDifficultyMultiplier(iceWall.difficultyConfig.value.scoreMultiplier * modeMultiplier.value);

    cameraY.value = iceWall.height.value - CANVAS_HEIGHT;
    particles.value = [];
    scorePopups.value = [];
    result.value = null;
    status.value = 'playing';
    setStatus('playing');

    if (gameMode.value === 'competition') {
      const baseTime = (iceWall.height.value / 50) * 2;
      const difficultyFactor = 1 - (['WI1','WI2','WI3','WI4','WI5','WI6','WI7'].indexOf(selectedDifficulty.value) * 0.08);
      timeLimit.value = baseTime * difficultyFactor;
      remainingTime.value = timeLimit.value;
    } else {
      timeLimit.value = 0;
      remainingTime.value = 0;
      trainingLives.value = 3;
      maxTrainingLives.value = 3;
    }

    const startHold = iceWall.holds.value.find(h => h.y > iceWall.height.value - 200);
    if (startHold) {
      stickAxe('left', startHold, totalStats.value.penetration);
      stickAxe('right', startHold, totalStats.value.penetration);
      setFootKicked('left', startHold, totalStats.value.grip);
      setFootKicked('right', startHold, totalStats.value.grip);
    }

    lastTime.value = performance.now();
    gameLoop();
  }

  function pauseGame() {
    if (status.value !== 'playing') return;
    status.value = 'paused';
    setStatus('paused');
    if (animationId.value) {
      cancelAnimationFrame(animationId.value);
      animationId.value = null;
    }
  }

  function resumeGame() {
    if (status.value !== 'paused') return;
    status.value = 'playing';
    setStatus('playing');
    lastTime.value = performance.now();
    gameLoop();
  }

  function restartGame() {
    if (animationId.value) {
      cancelAnimationFrame(animationId.value);
      animationId.value = null;
    }
    startGame();
  }

  function gameLoop() {
    if (status.value !== 'playing') return;

    const now = performance.now();
    const dt = Math.min((now - lastTime.value) / 1000, 0.05);
    lastTime.value = now;

    update(dt);
    render();

    animationId.value = requestAnimationFrame(gameLoop);
  }

  function update(dt: number) {
    updateTime(dt);
    iceWall.updateConditions(dt);
    iceWall.meltHolds(dt);
    handleInput();
    updatePhysics(dt);
    updateCamera();
    updateParticles(dt);
    updateScorePopups(dt);

    if (gameMode.value === 'competition') {
      remainingTime.value = Math.max(0, remainingTime.value - dt);
      if (remainingTime.value <= 0) {
        failGame();
        return;
      }
    }

    const height = iceWall.height.value - climber.y;
    addHeightScore(height);

    if (climber.y < 150) {
      winGame();
    }

    if (climber.y > iceWall.height.value + 300) {
      handleFall();
    }

    consumeJustPressed();
  }

  function handleFall() {
    if (gameMode.value === 'training') {
      trainingLives.value--;
      if (trainingLives.value <= 0) {
        failGame();
      } else {
        respawnClimber();
      }
    } else {
      failGame();
    }
  }

  function respawnClimber() {
    const respawnY = Math.max(150, climber.y - 400);
    const startHold = iceWall.holds.value.find(h => h.y > respawnY && h.y < respawnY + 100);
    
    if (startHold) {
      climber.x = startHold.x;
      climber.y = startHold.y + 30;
      climber.vx = 0;
      climber.vy = 0;
      climber.stamina = Math.min(climber.maxStamina, climber.stamina + 30);
      stickAxe('left', startHold, totalStats.value.penetration);
      stickAxe('right', startHold, totalStats.value.penetration);
      setFootKicked('left', startHold, totalStats.value.grip);
      setFootKicked('right', startHold, totalStats.value.grip);
    } else {
      const startY = iceWall.height.value - 150;
      resetClimber(iceWall.width.value / 2, startY);
    }

    addScorePopup(climber.x, climber.y - 50, `剩余 ${trainingLives.value} 条命`, '#fbbf24');
  }

  function handleInput() {
    if (isKeyJustPressed('q')) {
      swingToNearestHold('left', 'axe');
    }
    if (isKeyJustPressed('e')) {
      swingToNearestHold('right', 'axe');
    }
    if (isKeyJustPressed('a')) {
      kickToNearestHold('left', 'foot');
    }
    if (isKeyJustPressed('d')) {
      kickToNearestHold('right', 'foot');
    }
    if (isKeyJustPressed(' ')) {
      if (status.value === 'playing') pauseGame();
      else if (status.value === 'paused') resumeGame();
    }
  }

  function swingToNearestHold(side: 'left' | 'right', type: 'axe') {
    const reach = type === 'axe' ? 80 : 50;
    const originX = climber.x + (side === 'left' ? -20 : 20);
    const originY = climber.y - 30;

    let nearestHold = null;
    let nearestDist = Infinity;

    for (const hold of iceWall.holds.value) {
      if (hold.durability <= 0) continue;
      if (hold.y > climber.y + 60) continue;

      const dist = distance(originX, originY, hold.x, hold.y);
      if (dist < reach + hold.radius && dist < nearestDist) {
        nearestDist = dist;
        nearestHold = hold;
      }
    }

    if (nearestHold) {
      const success = swingAxe(side, nearestHold.x, nearestHold.y, totalStats.value.speed);
      if (success) {
        successfulSwing();
        setTimeout(() => {
          if (status.value !== 'playing') return;
          const stuck = stickAxe(side, nearestHold, totalStats.value.penetration);
          if (stuck) {
            iceWall.damageHold(nearestHold.id, 1 / totalStats.value.durability);
            const isPerfect = nearestDist < nearestHold.radius * 0.4;
            const score = addHoldScore(nearestHold.type, isPerfect);
            createIceParticles(nearestHold.x, nearestHold.y, 12);
            addScorePopup(nearestHold.x, nearestHold.y - 20, `+${score}`, isPerfect ? '#fbbf24' : '#67e8f9');
          } else {
            missHit();
            createIceParticles(nearestHold.x, nearestHold.y, 5);
            addScorePopup(nearestHold.x, nearestHold.y - 20, 'MISS', '#f87171');
          }
        }, 180);
      }
    } else {
      missHit();
      const targetX = originX + (side === 'left' ? -60 : 60);
      const targetY = originY - 40;
      swingAxe(side, targetX, targetY);
    }
  }

  function kickToNearestHold(side: 'left' | 'right', type: 'foot') {
    const reach = 55;
    const originX = climber.x + (side === 'left' ? -15 : 15);
    const originY = climber.y + 30;

    let nearestHold = null;
    let nearestDist = Infinity;

    for (const hold of iceWall.holds.value) {
      if (hold.durability <= 0) continue;
      if (hold.y < climber.y - 40) continue;

      const dist = distance(originX, originY, hold.x, hold.y);
      if (dist < reach + hold.radius && dist < nearestDist) {
        nearestDist = dist;
        nearestHold = hold;
      }
    }

    if (nearestHold) {
      const success = kickFoot(side, nearestHold.x, nearestHold.y, totalStats.value.speed);
      if (success) {
        setTimeout(() => {
          if (status.value !== 'playing') return;
          const kicked = setFootKicked(side, nearestHold, totalStats.value.grip);
          if (kicked) {
            iceWall.damageHold(nearestHold.id, 0.5 / totalStats.value.durability);
            createIceParticles(nearestHold.x, nearestHold.y, 8);
          }
        }, 150);
      }
    } else {
      const targetX = originX + (side === 'left' ? -40 : 40);
      const targetY = originY + 30;
      kickFoot(side, targetX, targetY);
    }
  }

  function updateCamera() {
    const targetCamY = clamp(climber.y - CANVAS_HEIGHT * 0.45, 0, iceWall.height.value - CANVAS_HEIGHT);
    cameraY.value += (targetCamY - cameraY.value) * 0.08;
  }

  function createIceParticles(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      particles.value.push({
        x,
        y,
        vx: randomRange(-4, 4),
        vy: randomRange(-6, -1),
        life: 1,
        maxLife: randomRange(0.4, 1),
        size: randomRange(2, 7),
        color: '#e0f2fe',
      });
    }
  }

  function updateParticles(dt: number) {
    for (let i = particles.value.length - 1; i >= 0; i--) {
      const p = particles.value[i];
      p.vy += 0.3;
      p.x += p.vx;
      p.y += p.vy;
      p.life -= dt / p.maxLife;

      if (p.life <= 0) {
        particles.value.splice(i, 1);
      }
    }
  }

  function addScorePopup(x: number, y: number, text: string, color: string) {
    scorePopups.value.push({ x, y, text, life: 1, color });
  }

  function updateScorePopups(dt: number) {
    for (let i = scorePopups.value.length - 1; i >= 0; i--) {
      const popup = scorePopups.value[i];
      popup.y -= 60 * dt;
      popup.life -= dt * 1.5;

      if (popup.life <= 0) {
        scorePopups.value.splice(i, 1);
      }
    }
  }

  function winGame() {
    if (status.value !== 'playing') return;
    status.value = 'won';
    setStatus('won');
    result.value = calculateFinalScore();
    recordGame(selectedMap.value, result.value.totalScore);
    if (animationId.value) {
      cancelAnimationFrame(animationId.value);
      animationId.value = null;
    }
    render();
  }

  function failGame() {
    if (status.value !== 'playing') return;
    status.value = 'failed';
    setStatus('failed');
    result.value = calculateFinalScore();
    recordGame(selectedMap.value, Math.floor(result.value.totalScore * 0.3));
    if (animationId.value) {
      cancelAnimationFrame(animationId.value);
      animationId.value = null;
    }
  }

  function render() {
    if (!ctx.value || !canvasRef.value) return;

    const c = ctx.value;
    const camY = cameraY.value;
    const map = iceWall.currentMap.value;

    c.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    drawBackground(c, map);
    drawIceWall(c, camY, map);
    drawIceCracks(c, camY);
    drawHolds(c, camY, map);
    drawParticles(c, camY);
    drawClimber(c, camY);
    drawScorePopups(c, camY);
    drawStaminaBar(c);
    drawConditionsHUD(c);
    drawModeHUD(c);
    drawVignette(c, map);
  }

  function drawBackground(c: CanvasRenderingContext2D, map: typeof iceWall.currentMap.value) {
    const gradient = c.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    gradient.addColorStop(0, map.backgroundColor);
    gradient.addColorStop(0.5, map.iceColor);
    gradient.addColorStop(1, map.backgroundColor);
    c.fillStyle = gradient;
    c.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    c.fillStyle = 'rgba(255, 255, 255, 0.03)';
    for (let i = 0; i < 8; i++) {
      const x = (i * 80 + 20) % CANVAS_WIDTH;
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + 30, CANVAS_HEIGHT);
      c.lineTo(x + 50, CANVAS_HEIGHT);
      c.lineTo(x + 20, 0);
      c.closePath();
      c.fill();
    }
  }

  function drawIceWall(c: CanvasRenderingContext2D, camY: number, map: typeof iceWall.currentMap.value) {
    const visibility = iceWall.conditions.value.visibility;

    c.fillStyle = `rgba(255, 255, 255, ${0.08 * visibility})`;
    for (let i = 0; i < 15; i++) {
      const x = (i * 47 + 10) % CANVAS_WIDTH;
      const yOffset = ((i * 63 + camY * 0.2) % (CANVAS_HEIGHT + 200)) - 100;
      c.beginPath();
      c.ellipse(x, yOffset, 25, 60, 0.1, 0, Math.PI * 2);
      c.fill();
    }

    c.strokeStyle = `rgba(255, 255, 255, ${0.1 * visibility})`;
    c.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const x = (i * 130 + 50) % CANVAS_WIDTH;
      const yStart = ((i * 89 + camY * 0.1) % (CANVAS_HEIGHT + 300)) - 150;
      c.beginPath();
      c.moveTo(x, yStart);
      c.quadraticCurveTo(x + 20, yStart + 100, x - 10, yStart + 200);
      c.stroke();
    }
  }

  function drawIceCracks(c: CanvasRenderingContext2D, camY: number) {
    c.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    c.lineWidth = 1;
    for (const crack of iceWall.iceCracks.value) {
      const screenY = crack.y - camY;
      if (screenY < -100 || screenY > CANVAS_HEIGHT + 100) continue;

      c.beginPath();
      c.moveTo(crack.x, screenY);
      const endX = crack.x + Math.cos(crack.angle) * crack.length;
      const endY = screenY + Math.sin(crack.angle) * crack.length;
      c.lineTo(endX, endY);
      c.stroke();
    }
  }

  function drawHolds(c: CanvasRenderingContext2D, camY: number, map: typeof iceWall.currentMap.value) {
    for (const hold of iceWall.holds.value) {
      const screenY = hold.y - camY;
      if (screenY < -80 || screenY > CANVAS_HEIGHT + 80) continue;

      if (hold.durability <= 0) continue;

      const alpha = hold.durability / hold.maxDurability;
      const qualityFactor = hold.iceQuality;

      c.save();
      c.shadowColor = 'rgba(255, 255, 255, 0.4)';
      c.shadowBlur = 8;

      let fillColor = map.holdColors.normal;
      if (hold.type === 'bonus') {
        fillColor = map.holdColors.bonus;
        c.shadowColor = map.holdColors.bonus;
        c.shadowBlur = 15;
      } else if (hold.type === 'fragile') {
        fillColor = map.holdColors.fragile;
      } else if (hold.type === 'overhang') {
        fillColor = '#a78bfa';
      }

      c.globalAlpha = 0.5 + alpha * 0.5 * qualityFactor;
      c.fillStyle = fillColor;

      const verticalScale = hold.isOverhang ? 0.5 : 0.65;
      c.beginPath();
      c.ellipse(hold.x, screenY, hold.radius, hold.radius * verticalScale, 0, 0, Math.PI * 2);
      c.fill();

      c.globalAlpha = 0.5 * alpha;
      c.fillStyle = 'rgba(255, 255, 255, 0.6)';
      c.beginPath();
      c.ellipse(hold.x - hold.radius * 0.35, screenY - hold.radius * 0.2, hold.radius * 0.35, hold.radius * 0.18, -0.4, 0, Math.PI * 2);
      c.fill();

      if (hold.type === 'bonus') {
        c.globalAlpha = alpha;
        c.fillStyle = '#fff';
        c.font = 'bold 14px sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('★', hold.x, screenY);
      }

      c.restore();
    }
  }

  function drawParticles(c: CanvasRenderingContext2D, camY: number) {
    for (const p of particles.value) {
      const screenY = p.y - camY;
      c.fillStyle = p.color;
      c.globalAlpha = p.life;
      c.beginPath();
      c.arc(p.x, screenY, p.size, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  function drawClimber(c: CanvasRenderingContext2D, camY: number) {
    const screenY = climber.y - camY;

    c.save();
    c.translate(climber.x, screenY);
    c.rotate(climber.bodyAngle);

    drawRope(c);
    drawBody(c);
    drawHead(c);
    drawAxe(c, 'left');
    drawAxe(c, 'right');
    drawFoot(c, 'left');
    drawFoot(c, 'right');

    c.restore();
  }

  function drawRope(c: CanvasRenderingContext2D) {
    c.strokeStyle = '#fbbf24';
    c.lineWidth = 3;
    c.lineCap = 'round';

    let attachedPoints: { x: number; y: number }[] = [];

    if (climber.leftAxe.isStuck && climber.leftAxe.targetHold) {
      attachedPoints.push({ x: climber.leftAxe.targetHold.x - climber.x, y: climber.leftAxe.targetHold.y - climber.y });
    }
    if (climber.rightAxe.isStuck && climber.rightAxe.targetHold) {
      attachedPoints.push({ x: climber.rightAxe.targetHold.x - climber.x, y: climber.rightAxe.targetHold.y - climber.y });
    }

    if (attachedPoints.length > 0) {
      for (const point of attachedPoints) {
        c.beginPath();
        c.moveTo(0, -climber.height * 0.3);
        const midX = (point.x + 0) / 2;
        const midY = (point.y + -climber.height * 0.3) / 2 + 12;
        c.quadraticCurveTo(midX, midY, point.x, point.y);
        c.stroke();
      }
    }
  }

  function drawBody(c: CanvasRenderingContext2D) {
    c.fillStyle = '#1e40af';
    c.strokeStyle = '#1e3a8a';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(0, 0, climber.width / 2, climber.height / 2, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#3b82f6';
    c.fillRect(-climber.width / 2 + 3, -5, climber.width - 6, 10);
  }

  function drawHead(c: CanvasRenderingContext2D) {
    c.fillStyle = '#fcd34d';
    c.beginPath();
    c.arc(0, -climber.height * 0.45, 12, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#f97316';
    c.beginPath();
    c.ellipse(0, -climber.height * 0.42, 14, 6, 0, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#60a5fa';
    c.beginPath();
    c.arc(0, -climber.height * 0.48, 10, Math.PI, Math.PI * 2);
    c.fill();
  }

  function drawAxe(c: CanvasRenderingContext2D, side: 'left' | 'right') {
    const axe = side === 'left' ? climber.leftAxe : climber.rightAxe;
    const localX = axe.x - climber.x;
    const localY = axe.y - climber.y;

    const shoulderX = side === 'left' ? -climber.width * 0.4 : climber.width * 0.4;
    const shoulderY = -climber.height * 0.3;

    c.strokeStyle = '#f97316';
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(shoulderX, shoulderY);
    c.lineTo(localX, localY);
    c.stroke();

    c.save();
    c.translate(localX, localY);
    c.rotate(axe.angle);

    c.fillStyle = '#4b5563';
    c.fillRect(-3, -22, 6, 28);

    c.fillStyle = '#9ca3af';
    c.beginPath();
    c.moveTo(0, -22);
    c.lineTo(-9, -32);
    c.lineTo(4, -28);
    c.closePath();
    c.fill();

    c.fillStyle = '#e5e7eb';
    c.beginPath();
    c.moveTo(0, -22);
    c.lineTo(7, -30);
    c.lineTo(11, -20);
    c.closePath();
    c.fill();

    c.restore();
  }

  function drawFoot(c: CanvasRenderingContext2D, side: 'left' | 'right') {
    const foot = side === 'left' ? climber.leftFoot : climber.rightFoot;
    const localX = foot.x - climber.x;
    const localY = foot.y - climber.y;

    const hipX = side === 'left' ? -climber.width * 0.3 : climber.width * 0.3;
    const hipY = climber.height * 0.3;

    c.strokeStyle = '#1e40af';
    c.lineWidth = 9;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(hipX, hipY);
    c.lineTo(localX, localY);
    c.stroke();

    c.save();
    c.translate(localX, localY);
    c.rotate(foot.angle + Math.PI / 2);

    c.fillStyle = '#374151';
    c.fillRect(-9, -5, 18, 22);

    c.fillStyle = '#6b7280';
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(-7 + i * 5, 17);
      c.lineTo(-5 + i * 5, 25);
      c.lineTo(-3 + i * 5, 17);
      c.closePath();
      c.fill();
    }

    c.restore();
  }

  function drawScorePopups(c: CanvasRenderingContext2D, camY: number) {
    c.font = 'bold 22px sans-serif';
    c.textAlign = 'center';
    for (const popup of scorePopups.value) {
      const screenY = popup.y - camY;
      c.globalAlpha = popup.life;
      c.fillStyle = popup.color;
      c.strokeStyle = 'rgba(0, 0, 0, 0.6)';
      c.lineWidth = 4;
      c.strokeText(popup.text, popup.x, screenY);
      c.fillText(popup.text, popup.x, screenY);
    }
    c.globalAlpha = 1;
  }

  function drawStaminaBar(c: CanvasRenderingContext2D) {
    const barWidth = 120;
    const barHeight = 8;
    const x = 20;
    const y = 20;

    c.fillStyle = 'rgba(0, 0, 0, 0.5)';
    c.fillRect(x - 2, y - 2, barWidth + 4, barHeight + 4);

    c.fillStyle = '#374151';
    c.fillRect(x, y, barWidth, barHeight);

    const staminaPercent = climber.stamina / climber.maxStamina;
    let staminaColor = '#22c55e';
    if (staminaPercent < 0.3) staminaColor = '#ef4444';
    else if (staminaPercent < 0.6) staminaColor = '#f59e0b';

    c.fillStyle = staminaColor;
    c.fillRect(x, y, barWidth * staminaPercent, barHeight);

    c.fillStyle = 'rgba(255, 255, 255, 0.8)';
    c.font = 'bold 11px sans-serif';
    c.textAlign = 'left';
    c.fillText('体力', x, y - 4);
  }

  function drawConditionsHUD(c: CanvasRenderingContext2D) {
    const x = CANVAS_WIDTH - 90;
    const y = 20;

    const cond = iceWall.conditions.value;

    c.fillStyle = 'rgba(0, 0, 0, 0.5)';
    c.fillRect(x - 8, y - 4, 80, 50);

    c.fillStyle = '#e0f2fe';
    c.font = '10px sans-serif';
    c.textAlign = 'left';

    c.fillText(`🌡️ ${cond.temperature.toFixed(0)}°C`, x, y + 10);
    c.fillText(`☀️ ${(cond.sunIntensity * 100).toFixed(0)}%`, x, y + 25);
    c.fillText(`冰质 ${(cond.iceQualityModifier * 100).toFixed(0)}%`, x, y + 40);
  }

  function drawModeHUD(c: CanvasRenderingContext2D) {
    const x = CANVAS_WIDTH / 2;
    const y = 20;

    if (gameMode.value === 'competition' && remainingTime.value > 0) {
      const mins = Math.floor(remainingTime.value / 60);
      const secs = Math.floor(remainingTime.value % 60);
      const timeStr = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

      const isUrgent = remainingTime.value < 30;

      c.fillStyle = isUrgent ? 'rgba(239, 68, 68, 0.8)' : 'rgba(251, 191, 36, 0.8)';
      c.font = 'bold 18px sans-serif';
      c.textAlign = 'center';
      c.fillText(`⏱️ ${timeStr}`, x, y + 12);

      if (isUrgent) {
        c.fillStyle = 'rgba(239, 68, 68, 0.6)';
        c.font = '10px sans-serif';
        c.fillText('比赛模式', x, y + 28);
      }
    } else if (gameMode.value === 'training') {
      const hearts = '❤️'.repeat(trainingLives.value);
      c.fillStyle = 'rgba(52, 211, 153, 0.8)';
      c.font = 'bold 12px sans-serif';
      c.textAlign = 'center';
      c.fillText(`🎯 训练模式 ${hearts}`, x, y + 12);
    }
  }

  function drawVignette(c: CanvasRenderingContext2D, map: typeof iceWall.currentMap.value) {
    const gradient = c.createRadialGradient(
      CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_HEIGHT * 0.35,
      CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_HEIGHT * 0.85
    );
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.4)');
    c.fillStyle = gradient;
    c.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  function cleanup() {
    if (animationId.value) {
      cancelAnimationFrame(animationId.value);
      animationId.value = null;
    }
  }

  onUnmounted(() => {
    cleanup();
  });

  return {
    canvasRef,
    status,
    gameMode,
    scoreState,
    result,
    cameraY,
    climber,
    selectedMap,
    selectedDifficulty,
    progress,
    iceWall,
    canStartGame,
    timeLimit,
    remainingTime,
    trainingLives,
    maxTrainingLives,
    modeMultiplier,
    initCanvas,
    setMap,
    setDifficulty,
    setMode,
    startGame,
    pauseGame,
    resumeGame,
    restartGame,
    render,
    cleanup,
  };
}
