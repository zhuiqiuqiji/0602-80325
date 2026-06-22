import { ref, computed, watch } from 'vue';
import type { PlayerProgress, Equipment, MapId } from '@/types/game';
import { EQUIPMENT_LIST, ICE_MAPS } from '@/data/gameData';

const STORAGE_KEY = 'ice_climb_progress';

function loadProgress(): PlayerProgress {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.warn('Failed to load progress');
  }

  return {
    coins: 100,
    totalScore: 0,
    gamesPlayed: 0,
    unlockedMaps: ['rockies'],
    equipment: [...EQUIPMENT_LIST],
    bestScores: { rockies: 0, alps: 0, iceland: 0 },
    currentAxe: 'axe_basic',
    currentCrampons: 'crampons_basic',
    currentRope: 'rope_basic',
    currentHelmet: 'helmet_basic',
  };
}

function saveProgress(progress: PlayerProgress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (e) {
    console.warn('Failed to save progress');
  }
}

export function usePlayerProgress() {
  const progress = ref<PlayerProgress>(loadProgress());

  const equippedAxe = computed(() =>
    progress.value.equipment.find(e => e.id === progress.value.currentAxe && e.type === 'axe')
  );

  const equippedCrampons = computed(() =>
    progress.value.equipment.find(e => e.id === progress.value.currentCrampons && e.type === 'crampons')
  );

  const equippedRope = computed(() =>
    progress.value.equipment.find(e => e.id === progress.value.currentRope && e.type === 'rope')
  );

  const equippedHelmet = computed(() =>
    progress.value.equipment.find(e => e.id === progress.value.currentHelmet && e.type === 'helmet')
  );

  const totalStats = computed(() => {
    const stats = {
      penetration: 1,
      grip: 1,
      durability: 1,
      safety: 1,
      speed: 1,
    };

    const items = [equippedAxe.value, equippedCrampons.value, equippedRope.value, equippedHelmet.value];

    for (const item of items) {
      if (item?.stats) {
        if (item.stats.penetration) stats.penetration *= item.stats.penetration;
        if (item.stats.grip) stats.grip *= item.stats.grip;
        if (item.stats.durability) stats.durability *= item.stats.durability;
        if (item.stats.safety) stats.safety *= item.stats.safety;
        if (item.stats.speed) stats.speed *= item.stats.speed;
      }
    }

    return stats;
  });

  function buyEquipment(equipmentId: string): boolean {
    const equipment = progress.value.equipment.find(e => e.id === equipmentId);
    if (!equipment || equipment.owned || progress.value.coins < equipment.price) {
      return false;
    }

    progress.value.coins -= equipment.price;
    equipment.owned = true;
    saveProgress(progress.value);
    return true;
  }

  function equipItem(equipmentId: string): boolean {
    const equipment = progress.value.equipment.find(e => e.id === equipmentId);
    if (!equipment || !equipment.owned) return false;

    progress.value.equipment.forEach(e => {
      if (e.type === equipment.type) {
        e.equipped = false;
      }
    });

    equipment.equipped = true;

    switch (equipment.type) {
      case 'axe':
        progress.value.currentAxe = equipmentId;
        break;
      case 'crampons':
        progress.value.currentCrampons = equipmentId;
        break;
      case 'rope':
        progress.value.currentRope = equipmentId;
        break;
      case 'helmet':
        progress.value.currentHelmet = equipmentId;
        break;
    }

    saveProgress(progress.value);
    return true;
  }

  function addCoins(amount: number) {
    progress.value.coins += amount;
    saveProgress(progress.value);
  }

  function addScore(amount: number) {
    progress.value.totalScore += amount;
    saveProgress(progress.value);
  }

  function recordGame(mapId: MapId, score: number) {
    progress.value.gamesPlayed++;

    if (score > progress.value.bestScores[mapId]) {
      progress.value.bestScores[mapId] = score;
    }

    if (mapId === 'rockies' && progress.value.bestScores.rockies >= 2000) {
      if (!progress.value.unlockedMaps.includes('alps')) {
        progress.value.unlockedMaps.push('alps');
      }
    }
    if (mapId === 'alps' && progress.value.bestScores.alps >= 3000) {
      if (!progress.value.unlockedMaps.includes('iceland')) {
        progress.value.unlockedMaps.push('iceland');
      }
    }

    addCoins(Math.floor(score / 10));
    addScore(score);
    saveProgress(progress.value);
  }

  function isMapUnlocked(mapId: MapId): boolean {
    return progress.value.unlockedMaps.includes(mapId);
  }

  function getEquipmentByType(type: Equipment['type']): Equipment[] {
    return progress.value.equipment.filter(e => e.type === type);
  }

  function resetProgress() {
    progress.value = loadProgress();
    saveProgress(progress.value);
  }

  watch(progress, (newVal) => {
    saveProgress(newVal);
  }, { deep: true });

  return {
    progress,
    equippedAxe,
    equippedCrampons,
    equippedRope,
    equippedHelmet,
    totalStats,
    buyEquipment,
    equipItem,
    addCoins,
    addScore,
    recordGame,
    isMapUnlocked,
    getEquipmentByType,
    resetProgress,
  };
}
