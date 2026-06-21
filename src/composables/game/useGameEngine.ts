import { ref, onMounted, onUnmounted, reactive } from 'vue';
import type { Particle, GameStatus } from '@/types/game';
import { useIceWall } from './useIceWall';
import { useClimber } from './useClimber';
import { useInput } from './useInput';
import { useScoring } from './useScoring';
import { randomRange, distance, clamp } from '@/utils/math';

const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 700;
const WALL_WIDTH = 600;
const WALL_HEIGHT = 3000;

export function useGameEngine() {
  const canvasRef = ref<HTMLCanvasElement | null>(null);
  const ctx = ref<CanvasRenderingContext2D | null>(null);
  const animationId = ref<number | null>(null);
  const lastTime = ref(0);
  const cameraY = ref(0);
  const particles = ref<Particle[]>([]);
  const status = ref<GameStatus>('idle');

  const iceWall = useIceWall({ width: WALL_WIDTH, height: WALL_HEIGHT, holdCount: 80 });
  const { climber, stuckPoints, isStable, swingAxe, stickAxe, releaseAxe, kickFoot, setFootKicked, releaseFoot, updatePhysics, reset: resetClimber } = useClimber(WALL_WIDTH / 2, WALL_HEIGHT - 150);
  const { isKeyJustPressed, consumeJustPressed } = useInput();
  const { state: scoreState, addHoldScore, addHeightScore, missHit, successfulSwing, updateTime, calculateFinalScore, reset: resetScoring, setStatus } = useScoring();

  const result = ref<ReturnType<typeof calculateFinalScore> | null>(null);
  const scorePopups = ref<{ x: number; y: number; text: string; life: number; color: string }[]>([]);

  function initCanvas(canvas: HTMLCanvasElement) {
    canvasRef.value = canvas;
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
    ctx.value = canvas.getContext('2d');
    iceWall.reset();
  }

  function startGame() {
    if (status.value === 'playing') return;

    iceWall.reset();
    resetClimber(WALL_WIDTH / 2, WALL_HEIGHT - 150);
    resetScoring();
    cameraY.value = WALL_HEIGHT - CANVAS_HEIGHT;
    particles.value = [];
    scorePopups.value = [];
    result.value = null;
    status.value = 'playing';
    setStatus('playing');

    const startHold = iceWall.holds.value.find(h => h.y > WALL_HEIGHT - 200);
    if (startHold) {
      stickAxe('left', startHold);
      stickAxe('right', startHold);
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
    handleInput();
    updatePhysics(dt);
    updateCamera();
    updateParticles(dt);
    updateScorePopups(dt);

    const height = WALL_HEIGHT - climber.y;
    addHeightScore(height);

    if (climber.y < 100) {
      winGame();
    }

    if (climber.y > WALL_HEIGHT + 200) {
      failGame();
    }

    consumeJustPressed();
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
  }

  function swingToNearestHold(side: 'left' | 'right', type: 'axe') {
    const reach = type === 'axe' ? 80 : 50;
    const originX = climber.x + (side === 'left' ? -20 : 20);
    const originY = climber.y - 30;

    let nearestHold = null;
    let nearestDist = Infinity;

    for (const hold of iceWall.holds.value) {
      if (hold.durability <= 0) continue;
      if (hold.y > climber.y + 50) continue;

      const dist = distance(originX, originY, hold.x, hold.y);
      if (dist < reach + hold.radius && dist < nearestDist) {
        nearestDist = dist;
        nearestHold = hold;
      }
    }

    if (nearestHold) {
      const success = swingAxe(side, nearestHold.x, nearestHold.y);
      if (success) {
        successfulSwing();
        setTimeout(() => {
          stickAxe(side, nearestHold);
          iceWall.damageHold(nearestHold.id, 1);
          const isPerfect = nearestDist < nearestHold.radius * 0.5;
          const score = addHoldScore(nearestHold.type, isPerfect);
          createIceParticles(nearestHold.x, nearestHold.y, 10);
          addScorePopup(nearestHold.x, nearestHold.y - 20, `+${score}`, isPerfect ? '#fbbf24' : '#67e8f9');
        }, 150);
      }
    } else {
      missHit();
      const targetX = originX + (side === 'left' ? -60 : 60);
      const targetY = originY - 40;
      swingAxe(side, targetX, targetY);
    }
  }

  function kickToNearestHold(side: 'left' | 'right', type: 'foot') {
    const reach = 50;
    const originX = climber.x + (side === 'left' ? -15 : 15);
    const originY = climber.y + 30;

    let nearestHold = null;
    let nearestDist = Infinity;

    for (const hold of iceWall.holds.value) {
      if (hold.durability <= 0) continue;
      if (hold.y < climber.y - 30) continue;

      const dist = distance(originX, originY, hold.x, hold.y);
      if (dist < reach + hold.radius && dist < nearestDist) {
        nearestDist = dist;
        nearestHold = hold;
      }
    }

    if (nearestHold) {
      const success = kickFoot(side, nearestHold.x, nearestHold.y);
      if (success) {
        setTimeout(() => {
          setFootKicked(side, nearestHold);
          iceWall.damageHold(nearestHold.id, 1);
          createIceParticles(nearestHold.x, nearestHold.y, 8);
        }, 120);
      }
    } else {
      const targetX = originX + (side === 'left' ? -40 : 40);
      const targetY = originY + 30;
      kickFoot(side, targetX, targetY);
    }
  }

  function updateCamera() {
    const targetCamY = clamp(climber.y - CANVAS_HEIGHT * 0.5, 0, WALL_HEIGHT - CANVAS_HEIGHT);
    cameraY.value += (targetCamY - cameraY.value) * 0.08;
  }

  function createIceParticles(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      particles.value.push({
        x,
        y,
        vx: randomRange(-3, 3),
        vy: randomRange(-5, -1),
        life: 1,
        maxLife: randomRange(0.5, 1),
        size: randomRange(2, 6),
        color: '#e0f2fe',
      });
    }
  }

  function updateParticles(dt: number) {
    for (let i = particles.value.length - 1; i >= 0; i--) {
      const p = particles.value[i];
      p.vy += 0.2;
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
      popup.y -= 50 * dt;
      popup.life -= dt * 2;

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
    if (animationId.value) {
      cancelAnimationFrame(animationId.value);
      animationId.value = null;
    }
  }

  function render() {
    if (!ctx.value || !canvasRef.value) return;

    const c = ctx.value;
    const camY = cameraY.value;

    c.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    drawIceWall(c, camY);
    drawHolds(c, camY);
    drawParticles(c, camY);
    drawClimber(c, camY);
    drawScorePopups(c, camY);
    drawVignette(c);
  }

  function drawIceWall(c: CanvasRenderingContext2D, camY: number) {
    const gradient = c.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    gradient.addColorStop(0, '#0c4a6e');
    gradient.addColorStop(0.3, '#0369a1');
    gradient.addColorStop(0.6, '#0ea5e9');
    gradient.addColorStop(1, '#38bdf8');
    c.fillStyle = gradient;
    c.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    c.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    c.lineWidth = 1;
    for (let i = 0; i < 20; i++) {
      const x = (i * 37) % CANVAS_WIDTH;
      const yStart = ((i * 53 + camY * 0.3) % CANVAS_HEIGHT);
      c.beginPath();
      c.moveTo(x, yStart);
      c.lineTo(x + 10, yStart + 80);
      c.stroke();
    }

    c.fillStyle = 'rgba(255, 255, 255, 0.1)';
    for (let i = 0; i < 10; i++) {
      const x = (i * 67) % CANVAS_WIDTH;
      const y = ((i * 89 + camY * 0.5) % (CANVAS_HEIGHT + 100)) - 50;
      c.beginPath();
      c.ellipse(x, y, 30, 15, 0, 0, Math.PI * 2);
      c.fill();
    }
  }

  function drawHolds(c: CanvasRenderingContext2D, camY: number) {
    for (const hold of iceWall.holds.value) {
      const screenY = hold.y - camY;
      if (screenY < -50 || screenY > CANVAS_HEIGHT + 50) continue;

      if (hold.durability <= 0) continue;

      const alpha = hold.durability / hold.maxDurability;

      c.save();
      c.shadowColor = 'rgba(255, 255, 255, 0.5)';
      c.shadowBlur = 10;

      if (hold.type === 'bonus') {
        c.fillStyle = `rgba(251, 191, 36, ${0.7 + alpha * 0.3})`;
        c.shadowColor = '#fbbf24';
      } else if (hold.type === 'fragile') {
        c.fillStyle = `rgba(248, 113, 113, ${0.5 + alpha * 0.3})`;
      } else {
        c.fillStyle = `rgba(255, 255, 255, ${0.6 + alpha * 0.3})`;
      }

      c.beginPath();
      c.ellipse(hold.x, screenY, hold.radius, hold.radius * 0.6, 0, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = 'rgba(255, 255, 255, 0.4)';
      c.beginPath();
      c.ellipse(hold.x - hold.radius * 0.3, screenY - hold.radius * 0.2, hold.radius * 0.4, hold.radius * 0.25, -0.3, 0, Math.PI * 2);
      c.fill();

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

    drawRope(c, camY);

    c.fillStyle = '#1e40af';
    c.strokeStyle = '#1e3a8a';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(0, 0, climber.width / 2, climber.height / 2, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#fcd34d';
    c.beginPath();
    c.arc(0, -climber.height * 0.45, 12, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#f97316';
    c.beginPath();
    c.ellipse(0, -climber.height * 0.42, 14, 6, 0, 0, Math.PI * 2);
    c.fill();

    drawAxe(c, 'left', camY);
    drawAxe(c, 'right', camY);

    drawFoot(c, 'left', camY);
    drawFoot(c, 'right', camY);

    c.restore();
  }

  function drawRope(c: CanvasRenderingContext2D, camY: number) {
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
        const midY = (point.y + -climber.height * 0.3) / 2 + 10;
        c.quadraticCurveTo(midX, midY, point.x, point.y);
        c.stroke();
      }
    }
  }

  function drawAxe(c: CanvasRenderingContext2D, side: 'left' | 'right', camY: number) {
    const axe = side === 'left' ? climber.leftAxe : climber.rightAxe;
    const localX = axe.x - climber.x;
    const localY = axe.y - climber.y;

    const shoulderX = side === 'left' ? -climber.width * 0.4 : climber.width * 0.4;
    const shoulderY = -climber.height * 0.3;

    c.strokeStyle = '#f97316';
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(shoulderX, shoulderY);
    c.lineTo(localX, localY);
    c.stroke();

    c.save();
    c.translate(localX, localY);
    c.rotate(axe.angle);

    c.fillStyle = '#6b7280';
    c.fillRect(-3, -25, 6, 30);

    c.fillStyle = '#9ca3af';
    c.beginPath();
    c.moveTo(0, -25);
    c.lineTo(-10, -35);
    c.lineTo(5, -30);
    c.closePath();
    c.fill();

    c.fillStyle = '#e5e7eb';
    c.beginPath();
    c.moveTo(0, -25);
    c.lineTo(8, -32);
    c.lineTo(12, -22);
    c.closePath();
    c.fill();

    c.restore();
  }

  function drawFoot(c: CanvasRenderingContext2D, side: 'left' | 'right', camY: number) {
    const foot = side === 'left' ? climber.leftFoot : climber.rightFoot;
    const localX = foot.x - climber.x;
    const localY = foot.y - climber.y;

    const hipX = side === 'left' ? -climber.width * 0.3 : climber.width * 0.3;
    const hipY = climber.height * 0.3;

    c.strokeStyle = '#1e40af';
    c.lineWidth = 8;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(hipX, hipY);
    c.lineTo(localX, localY);
    c.stroke();

    c.save();
    c.translate(localX, localY);
    c.rotate(foot.angle + Math.PI / 2);

    c.fillStyle = '#374151';
    c.fillRect(-8, -5, 16, 20);

    c.fillStyle = '#6b7280';
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(-6 + i * 6, 15);
      c.lineTo(-4 + i * 6, 22);
      c.lineTo(-2 + i * 6, 15);
      c.closePath();
      c.fill();
    }

    c.restore();
  }

  function drawScorePopups(c: CanvasRenderingContext2D, camY: number) {
    c.font = 'bold 20px sans-serif';
    c.textAlign = 'center';
    for (const popup of scorePopups.value) {
      const screenY = popup.y - camY;
      c.globalAlpha = popup.life;
      c.fillStyle = popup.color;
      c.strokeStyle = 'rgba(0, 0, 0, 0.5)';
      c.lineWidth = 3;
      c.strokeText(popup.text, popup.x, screenY);
      c.fillText(popup.text, popup.x, screenY);
    }
    c.globalAlpha = 1;
  }

  function drawVignette(c: CanvasRenderingContext2D) {
    const gradient = c.createRadialGradient(
      CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_HEIGHT * 0.3,
      CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_HEIGHT * 0.8
    );
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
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
    scoreState,
    result,
    cameraY,
    climber,
    initCanvas,
    startGame,
    pauseGame,
    resumeGame,
    restartGame,
    render,
  };
}
