import { ref, computed } from 'vue';
import type { IceHold, IceWallConfig, HoldType } from '@/types/game';
import { randomRange, randomInt, distance } from '@/utils/math';

const defaultConfig: IceWallConfig = {
  width: 600,
  height: 3000,
  holdCount: 80,
  minHoldRadius: 15,
  maxHoldRadius: 30,
};

export function useIceWall(config: Partial<IceWallConfig> = {}) {
  const wallConfig = { ...defaultConfig, ...config };
  const holds = ref<IceHold[]>([]);
  const iceCracks = ref<{ x: number; y: number; length: number; angle: number }[]>([]);

  const width = computed(() => wallConfig.width);
  const height = computed(() => wallConfig.height);

  function generateHolds() {
    const newHolds: IceHold[] = [];
    let id = 0;

    const startY = wallConfig.height - 100;
    const endY = 100;
    const totalHeight = startY - endY;

    const rows = Math.ceil(wallConfig.holdCount / 4);
    const rowHeight = totalHeight / rows;

    for (let row = 0; row < rows; row++) {
      const yBase = startY - row * rowHeight;
      const holdsInRow = randomInt(3, 5);

      for (let i = 0; i < holdsInRow; i++) {
        const x = randomRange(80, wallConfig.width - 80);
        const y = yBase + randomRange(-rowHeight * 0.3, rowHeight * 0.3);
        const radius = randomRange(wallConfig.minHoldRadius, wallConfig.maxHoldRadius);

        const typeRoll = Math.random();
        let type: HoldType = 'normal';
        if (typeRoll < 0.1) {
          type = 'bonus';
        } else if (typeRoll < 0.25) {
          type = 'fragile';
        }

        const durability = type === 'fragile' ? randomInt(1, 2) : randomInt(3, 5);

        newHolds.push({
          id: id++,
          x,
          y,
          radius,
          type,
          durability,
          maxDurability: durability,
          used: false,
        });
      }
    }

    const startHold: IceHold = {
      id: id++,
      x: wallConfig.width / 2,
      y: startY + 30,
      radius: 40,
      type: 'normal',
      durability: 999,
      maxDurability: 999,
      used: true,
    };
    newHolds.push(startHold);

    const topHold: IceHold = {
      id: id++,
      x: wallConfig.width / 2,
      y: endY,
      radius: 50,
      type: 'bonus',
      durability: 999,
      maxDurability: 999,
      used: false,
    };
    newHolds.push(topHold);

    holds.value = newHolds.filter((h) => {
      if (h.id === startHold.id || h.id === topHold.id) return true;
      return newHolds.every((other) => {
        if (other.id === h.id) return true;
        const dist = distance(h.x, h.y, other.x, other.y);
        return dist > h.radius + other.radius + 20;
      });
    });
  }

  function generateIceCracks() {
    const cracks: { x: number; y: number; length: number; angle: number }[] = [];
    const crackCount = 30;

    for (let i = 0; i < crackCount; i++) {
      cracks.push({
        x: randomRange(0, wallConfig.width),
        y: randomRange(0, wallConfig.height),
        length: randomRange(30, 100),
        angle: randomRange(-Math.PI / 4, Math.PI / 4),
      });
    }

    iceCracks.value = cracks;
  }

  function findHoldAt(x: number, y: number, radius: number = 10): IceHold | null {
    for (const hold of holds.value) {
      if (hold.durability <= 0) continue;
      const dist = distance(x, y, hold.x, hold.y);
      if (dist < hold.radius + radius) {
        return hold;
      }
    }
    return null;
  }

  function damageHold(holdId: number, amount: number = 1): boolean {
    const hold = holds.value.find((h) => h.id === holdId);
    if (!hold) return false;
    hold.durability = Math.max(0, hold.durability - amount);
    hold.used = true;
    return hold.durability > 0;
  }

  function reset() {
    generateHolds();
    generateIceCracks();
  }

  function getHoldByIndex(index: number): IceHold | undefined {
    return holds.value[index];
  }

  return {
    holds,
    iceCracks,
    width,
    height,
    generateHolds,
    generateIceCracks,
    findHoldAt,
    damageHold,
    reset,
    getHoldByIndex,
  };
}
