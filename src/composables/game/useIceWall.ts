import { ref, computed } from 'vue';
import type { IceHold, IceWallConfig, MapId, DifficultyGrade, IceConditions } from '@/types/game';
import { ICE_MAPS, DIFFICULTY_CONFIGS } from '@/data/gameData';
import { randomRange, randomInt, distance } from '@/utils/math';

export function useIceWall() {
  const holds = ref<IceHold[]>([]);
  const iceCracks = ref<{ x: number; y: number; length: number; angle: number }[]>([]);
  const currentMapId = ref<MapId>('rockies');
  const currentDifficulty = ref<DifficultyGrade>('WI3');
  const conditions = ref<IceConditions>({
    temperature: -5,
    sunIntensity: 0.5,
    timeOfDay: 0.5,
    iceQualityModifier: 1,
    meltRate: 0,
    visibility: 1,
  });

  const currentMap = computed(() => ICE_MAPS.find(m => m.id === currentMapId.value) || ICE_MAPS[0]);
  const difficultyConfig = computed(() => DIFFICULTY_CONFIGS.find(d => d.grade === currentDifficulty.value) || DIFFICULTY_CONFIGS[2]);

  const width = computed(() => currentMap.value.width);
  const height = computed(() => currentMap.value.height);

  function setMap(mapId: MapId) {
    currentMapId.value = mapId;
  }

  function setDifficulty(difficulty: DifficultyGrade) {
    currentDifficulty.value = difficulty;
  }

  function updateConditions(dt: number) {
    conditions.value.timeOfDay = (conditions.value.timeOfDay + dt * 0.0005) % 1;

    const dayFactor = Math.sin(conditions.value.timeOfDay * Math.PI);
    conditions.value.sunIntensity = dayFactor * currentMap.value.sunExposure;

    const tempRange = currentMap.value.temperatureRange;
    conditions.value.temperature = tempRange.min + (tempRange.max - tempRange.min) * dayFactor;

    const tempFactor = (conditions.value.temperature - tempRange.min) / (tempRange.max - tempRange.min);
    conditions.value.iceQualityModifier = 1 - tempFactor * 0.3;

    conditions.value.meltRate = conditions.value.sunIntensity * 0.02;

    conditions.value.visibility = 0.8 + dayFactor * 0.2;
  }

  function generateHolds() {
    const newHolds: IceHold[] = [];
    let id = 0;

    const map = currentMap.value;
    const diff = difficultyConfig.value;

    const baseHoldCount = Math.floor(map.holdDensity * diff.holdCountMultiplier * (map.height / 50));
    const startY = map.height - 100;
    const endY = 100;
    const totalHeight = startY - endY;

    const rows = Math.ceil(baseHoldCount / 3);
    const rowHeight = totalHeight / rows;

    for (let row = 0; row < rows; row++) {
      const yBase = startY - row * rowHeight;
      const holdsInRow = randomInt(2, 4);
      const rowDifficultyFactor = row / rows;

      for (let i = 0; i < holdsInRow; i++) {
        const x = randomRange(60, map.width - 60);
        const y = yBase + randomRange(-rowHeight * 0.4, rowHeight * 0.4);
        const baseRadius = randomRange(15, 30) * diff.holdSizeMultiplier;
        const radius = Math.max(10, baseRadius * (1 - rowDifficultyFactor * 0.3));

        const typeRoll = Math.random();
        let type: IceHold['type'] = 'normal';
        if (typeRoll < 0.08) {
          type = 'bonus';
        } else if (typeRoll < diff.fragileHoldChance + 0.08) {
          type = 'fragile';
        } else if (typeRoll < diff.fragileHoldChance + diff.overhangChance + 0.08) {
          type = 'overhang';
        }

        const iceQuality = (map.iceQualityBase * diff.iceQualityMultiplier) * randomRange(0.7, 1.2);
        const durability = type === 'fragile'
          ? randomInt(1, 2)
          : type === 'bonus'
          ? randomInt(5, 8)
          : randomInt(3, 5);

        const isOverhang = type === 'overhang' || Math.random() < diff.overhangChance * 0.5;

        newHolds.push({
          id: id++,
          x,
          y,
          radius,
          type,
          durability,
          maxDurability: durability,
          used: false,
          iceQuality: Math.min(1, Math.max(0.2, iceQuality)),
          crackDepth: randomRange(2, 8),
          isOverhang,
        });
      }
    }

    const startHold: IceHold = {
      id: id++,
      x: map.width / 2,
      y: startY + 30,
      radius: 50,
      type: 'normal',
      durability: 999,
      maxDurability: 999,
      used: true,
      iceQuality: 1,
      crackDepth: 10,
      isOverhang: false,
    };
    newHolds.push(startHold);

    const topHold: IceHold = {
      id: id++,
      x: map.width / 2,
      y: endY,
      radius: 60,
      type: 'bonus',
      durability: 999,
      maxDurability: 999,
      used: false,
      iceQuality: 1,
      crackDepth: 12,
      isOverhang: false,
    };
    newHolds.push(topHold);

    holds.value = newHolds.filter((h, index, arr) => {
      if (h.id === startHold.id || h.id === topHold.id) return true;
      return arr.every((other, otherIndex) => {
        if (otherIndex === index) return true;
        const dist = distance(h.x, h.y, other.x, other.y);
        return dist > h.radius + other.radius + 15;
      });
    });
  }

  function generateIceCracks() {
    const cracks: { x: number; y: number; length: number; angle: number }[] = [];
    const crackCount = 40;
    const map = currentMap.value;

    for (let i = 0; i < crackCount; i++) {
      cracks.push({
        x: randomRange(0, map.width),
        y: randomRange(0, map.height),
        length: randomRange(20, 120),
        angle: randomRange(-Math.PI / 3, Math.PI / 3),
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

  function meltHolds(dt: number) {
    if (conditions.value.meltRate <= 0) return;

    for (const hold of holds.value) {
      if (hold.durability >= 999) continue;
      const meltAmount = conditions.value.meltRate * dt * (1 - hold.iceQuality);
      hold.durability = Math.max(0, hold.durability - meltAmount);
      hold.radius = Math.max(5, hold.radius - meltAmount * 0.5);
    }
  }

  function reset() {
    generateHolds();
    generateIceCracks();
    conditions.value = {
      temperature: currentMap.value.temperatureRange.min,
      sunIntensity: 0,
      timeOfDay: 0.2,
      iceQualityModifier: 1,
      meltRate: 0,
      visibility: 1,
    };
  }

  function getHoldById(id: number): IceHold | undefined {
    return holds.value.find(h => h.id === id);
  }

  return {
    holds,
    iceCracks,
    conditions,
    currentMap,
    currentMapId,
    currentDifficulty,
    difficultyConfig,
    width,
    height,
    setMap,
    setDifficulty,
    updateConditions,
    generateHolds,
    generateIceCracks,
    findHoldAt,
    damageHold,
    meltHolds,
    reset,
    getHoldById,
  };
}
