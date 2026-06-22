import { reactive, computed } from 'vue';
import type { Climber, AxeState, FootState, IceHold } from '@/types/game';
import { clamp, distance, lerp, angleBetween, normalizeAngle } from '@/utils/math';

const GRAVITY = 0.3;
const SWING_SPEED = 0.15;
const KICK_SPEED = 0.12;
const BODY_WIDTH = 30;
const BODY_HEIGHT = 60;
const AXE_REACH = 80;
const FOOT_REACH = 50;

function createAxe(side: 'left' | 'right'): AxeState {
  return {
    x: 0,
    y: 0,
    isStuck: false,
    isSwinging: false,
    angle: side === 'left' ? -Math.PI / 2 : -Math.PI / 2,
    swingProgress: 1,
    targetHold: null,
    velocity: { x: 0, y: 0 },
  };
}

function createFoot(side: 'left' | 'right'): FootState {
  return {
    x: 0,
    y: 0,
    isKicked: false,
    isKicking: false,
    angle: side === 'left' ? Math.PI / 4 : -Math.PI / 4,
    kickProgress: 1,
    targetHold: null,
  };
}

export function useClimber(startX: number, startY: number) {
  const climber = reactive<Climber>({
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    bodyAngle: 0,
    leftAxe: createAxe('left'),
    rightAxe: createAxe('right'),
    leftFoot: createFoot('left'),
    rightFoot: createFoot('right'),
    width: BODY_WIDTH,
    height: BODY_HEIGHT,
  });

  const stuckPoints = computed(() => {
    let count = 0;
    if (climber.leftAxe.isStuck || climber.leftAxe.isSwinging) count++;
    if (climber.rightAxe.isStuck || climber.rightAxe.isSwinging) count++;
    if (climber.leftFoot.isKicked || climber.leftFoot.isKicking) count++;
    if (climber.rightFoot.isKicked || climber.rightFoot.isKicking) count++;
    return count;
  });

  const isStable = computed(() => stuckPoints.value >= 2);

  function updateAxePositions() {
    const armOffsetX = BODY_WIDTH * 0.4;
    const armOffsetY = -BODY_HEIGHT * 0.3;

    updateAxePosition(climber.leftAxe, -armOffsetX, armOffsetY);
    updateAxePosition(climber.rightAxe, armOffsetX, armOffsetY);
  }

  function updateAxePosition(axe: AxeState, shoulderX: number, shoulderY: number) {
    if (axe.isStuck && axe.targetHold && !axe.isSwinging) {
      axe.x = axe.targetHold.x;
      axe.y = axe.targetHold.y;
      return;
    }

    const baseX = climber.x + shoulderX;
    const baseY = climber.y + shoulderY;

    if (axe.swingProgress < 1) {
      axe.swingProgress = Math.min(1, axe.swingProgress + SWING_SPEED);
      const t = axe.swingProgress;
      const arcHeight = -30;

      let startX = baseX;
      let startY = baseY + arcHeight;
      if (axe.isSwinging && axe.targetHold) {
        startX = axe.targetHold.x;
        startY = axe.targetHold.y + arcHeight;
      }

      axe.x = lerp(startX, axe.x, t);
      axe.y = lerp(startY, axe.y, t);
    } else {
      if (axe.isSwinging && !axe.isStuck) {
        axe.isSwinging = false;
      }
      axe.x = baseX + Math.cos(axe.angle) * 40;
      axe.y = baseY + Math.sin(axe.angle) * 40;
    }
  }

  function updateFootPositions() {
    const hipOffsetX = BODY_WIDTH * 0.3;
    const hipOffsetY = BODY_HEIGHT * 0.3;

    updateFootPosition(climber.leftFoot, -hipOffsetX, hipOffsetY);
    updateFootPosition(climber.rightFoot, hipOffsetX, hipOffsetY);
  }

  function updateFootPosition(foot: FootState, hipX: number, hipY: number) {
    if (foot.isKicked && foot.targetHold && !foot.isKicking) {
      foot.x = foot.targetHold.x;
      foot.y = foot.targetHold.y;
      return;
    }

    const baseX = climber.x + hipX;
    const baseY = climber.y + hipY;

    if (foot.kickProgress < 1) {
      foot.kickProgress = Math.min(1, foot.kickProgress + KICK_SPEED);
      const t = foot.kickProgress;

      let startX = baseX;
      let startY = baseY;
      if (foot.isKicking && foot.targetHold) {
        startX = foot.targetHold.x;
        startY = foot.targetHold.y;
      }

      foot.x = lerp(startX, foot.x, t);
      foot.y = lerp(startY, foot.y, t);
    } else {
      if (foot.isKicking && !foot.isKicked) {
        foot.isKicking = false;
      }
      foot.x = baseX + Math.cos(foot.angle) * 25;
      foot.y = baseY + Math.sin(foot.angle) * 25;
    }
  }

  function swingAxe(side: 'left' | 'right', targetX: number, targetY: number): boolean {
    const axe = side === 'left' ? climber.leftAxe : climber.rightAxe;

    if (axe.isStuck) {
      axe.isSwinging = true;
    }

    const shoulderX = climber.x + (side === 'left' ? -BODY_WIDTH * 0.4 : BODY_WIDTH * 0.4);
    const shoulderY = climber.y - BODY_HEIGHT * 0.3;
    const dist = distance(shoulderX, shoulderY, targetX, targetY);

    if (dist > AXE_REACH + 20) {
      return false;
    }

    axe.angle = angleBetween(shoulderX, shoulderY, targetX, targetY);
    axe.swingProgress = 0;
    axe.x = targetX;
    axe.y = targetY;

    return true;
  }

  function stickAxe(side: 'left' | 'right', hold: IceHold) {
    const axe = side === 'left' ? climber.leftAxe : climber.rightAxe;
    releaseAxe(side);
    axe.isStuck = true;
    axe.targetHold = hold;
    axe.swingProgress = 1;
    axe.isSwinging = false;
  }

  function releaseAxe(side: 'left' | 'right'): IceHold | null {
    const axe = side === 'left' ? climber.leftAxe : climber.rightAxe;
    const hold = axe.targetHold;
    axe.isStuck = false;
    axe.targetHold = null;
    return hold;
  }

  function kickFoot(side: 'left' | 'right', targetX: number, targetY: number): boolean {
    const foot = side === 'left' ? climber.leftFoot : climber.rightFoot;

    if (foot.isKicked) {
      foot.isKicking = true;
    }

    const hipX = climber.x + (side === 'left' ? -BODY_WIDTH * 0.3 : BODY_WIDTH * 0.3);
    const hipY = climber.y + BODY_HEIGHT * 0.3;
    const dist = distance(hipX, hipY, targetX, targetY);

    if (dist > FOOT_REACH + 15) {
      return false;
    }

    foot.angle = angleBetween(hipX, hipY, targetX, targetY);
    foot.kickProgress = 0;
    foot.x = targetX;
    foot.y = targetY;

    return true;
  }

  function setFootKicked(side: 'left' | 'right', hold: IceHold) {
    const foot = side === 'left' ? climber.leftFoot : climber.rightFoot;
    releaseFoot(side);
    foot.isKicked = true;
    foot.targetHold = hold;
    foot.kickProgress = 1;
    foot.isKicking = false;
  }

  function releaseFoot(side: 'left' | 'right'): IceHold | null {
    const foot = side === 'left' ? climber.leftFoot : climber.rightFoot;
    const hold = foot.targetHold;
    foot.isKicked = false;
    foot.targetHold = null;
    return hold;
  }

  function updatePhysics(dt: number) {
    if (stuckPoints.value === 0) {
      climber.vy += GRAVITY;
      climber.y += climber.vy;
      climber.x += climber.vx;
      climber.vx *= 0.98;
    } else if (stuckPoints.value === 1) {
      updatePendulumPhysics();
    } else {
      updateStablePhysics();
      climber.vy = 0;
      climber.vx = 0;
    }

    updateBodyAngle();
    updateAxePositions();
    updateFootPositions();
  }

  function updatePendulumPhysics() {
    let pivotX = 0, pivotY = 0;
    let count = 0;

    if (climber.leftAxe.isStuck && climber.leftAxe.targetHold) {
      pivotX += climber.leftAxe.targetHold.x;
      pivotY += climber.leftAxe.targetHold.y;
      count++;
    }
    if (climber.rightAxe.isStuck && climber.rightAxe.targetHold) {
      pivotX += climber.rightAxe.targetHold.x;
      pivotY += climber.rightAxe.targetHold.y;
      count++;
    }
    if (climber.leftFoot.isKicked && climber.leftFoot.targetHold) {
      pivotX += climber.leftFoot.targetHold.x;
      pivotY += climber.leftFoot.targetHold.y;
      count++;
    }
    if (climber.rightFoot.isKicked && climber.rightFoot.targetHold) {
      pivotX += climber.rightFoot.targetHold.x;
      pivotY += climber.rightFoot.targetHold.y;
      count++;
    }

    if (count === 0) return;

    pivotX /= count;
    pivotY /= count;

    const ropeLength = distance(climber.x, climber.y, pivotX, pivotY);
    const angle = angleBetween(pivotX, pivotY, climber.x, climber.y);
    const angularVel = (climber.vx * Math.cos(angle) - climber.vy * Math.sin(angle)) / ropeLength;

    const gravityTorque = (GRAVITY * Math.sin(angle)) / ropeLength;
    const newAngularVel = angularVel + gravityTorque * 0.1;
    const newAngle = angle + newAngularVel;

    climber.x = pivotX + Math.cos(newAngle) * ropeLength;
    climber.y = pivotY + Math.sin(newAngle) * ropeLength;
    climber.vx = -Math.sin(newAngle) * newAngularVel * ropeLength;
    climber.vy = Math.cos(newAngle) * newAngularVel * ropeLength;
  }

  function updateStablePhysics() {
    let totalX = 0, totalY = 0;
    let count = 0;

    if (climber.leftAxe.isStuck && climber.leftAxe.targetHold) {
      totalX += climber.leftAxe.targetHold.x;
      totalY += climber.leftAxe.targetHold.y + 30;
      count++;
    }
    if (climber.rightAxe.isStuck && climber.rightAxe.targetHold) {
      totalX += climber.rightAxe.targetHold.x;
      totalY += climber.rightAxe.targetHold.y + 30;
      count++;
    }
    if (climber.leftFoot.isKicked && climber.leftFoot.targetHold) {
      totalX += climber.leftFoot.targetHold.x;
      totalY += climber.leftFoot.targetHold.y - 20;
      count++;
    }
    if (climber.rightFoot.isKicked && climber.rightFoot.targetHold) {
      totalX += climber.rightFoot.targetHold.x;
      totalY += climber.rightFoot.targetHold.y - 20;
      count++;
    }

    if (count === 0) return;

    const targetX = totalX / count;
    const targetY = totalY / count;

    climber.x = lerp(climber.x, targetX, 0.15);
    climber.y = lerp(climber.y, targetY, 0.15);
  }

  function updateBodyAngle() {
    let angle = 0;
    let count = 0;

    if (climber.leftAxe.isStuck && climber.leftAxe.targetHold) {
      angle += angleBetween(climber.x, climber.y, climber.leftAxe.targetHold.x, climber.leftAxe.targetHold.y);
      count++;
    }
    if (climber.rightAxe.isStuck && climber.rightAxe.targetHold) {
      angle += angleBetween(climber.x, climber.y, climber.rightAxe.targetHold.x, climber.rightAxe.targetHold.y);
      count++;
    }

    if (count > 0) {
      const avgAngle = angle / count;
      climber.bodyAngle = normalizeAngle(avgAngle + Math.PI / 2) * 0.3;
    } else {
      climber.bodyAngle = lerp(climber.bodyAngle, 0, 0.1);
    }
  }

  function nudge(dx: number, dy: number) {
    if (!isStable.value) return;
    climber.vx += dx * 0.5;
    climber.vy += dy * 0.3;
  }

  function reset(x: number, y: number) {
    climber.x = x;
    climber.y = y;
    climber.vx = 0;
    climber.vy = 0;
    climber.bodyAngle = 0;

    Object.assign(climber.leftAxe, createAxe('left'));
    Object.assign(climber.rightAxe, createAxe('right'));
    Object.assign(climber.leftFoot, createFoot('left'));
    Object.assign(climber.rightFoot, createFoot('right'));

    updateAxePositions();
    updateFootPositions();
  }

  updateAxePositions();
  updateFootPositions();

  return {
    climber,
    stuckPoints,
    isStable,
    swingAxe,
    stickAxe,
    releaseAxe,
    kickFoot,
    setFootKicked,
    releaseFoot,
    updatePhysics,
    nudge,
    reset,
  };
}
