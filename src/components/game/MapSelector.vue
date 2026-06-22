<template>
  <div class="map-selector">
    <h3 class="selector-title">🗺️ 选择冰壁</h3>
    <div class="map-list">
      <button
        v-for="map in maps"
        :key="map.id"
        class="map-item"
        :class="{ active: modelValue === map.id, locked: !isUnlocked(map.id) }"
        @click="selectMap(map.id)"
      >
        <div class="map-emoji">{{ map.emoji }}</div>
        <div class="map-info">
          <div class="map-name">{{ map.name }}</div>
          <div class="map-meta">
            <span class="map-grade">{{ map.baseDifficulty }}</span>
            <span class="map-height">{{ Math.floor(map.height / 50) }}m</span>
          </div>
        </div>
        <div v-if="!isUnlocked(map.id)" class="lock-icon">🔒</div>
        <div v-else-if="bestScores[map.id] > 0" class="best-score">
          最佳: {{ bestScores[map.id].toLocaleString() }}
        </div>
      </button>
    </div>
    <div class="unlock-hint" v-if="showUnlockHint">
      💡 落基山脉 2000 分解锁阿尔卑斯，阿尔卑斯 3000 分解锁冰岛
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { MapId, IceMap } from '@/types/game';
import { ICE_MAPS } from '@/data/gameData';

const props = defineProps<{
  modelValue: MapId;
  unlockedMaps: MapId[];
  bestScores: Record<MapId, number>;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: MapId): void;
}>();

const maps = ICE_MAPS;

function isUnlocked(mapId: MapId): boolean {
  return props.unlockedMaps.includes(mapId);
}

function selectMap(mapId: MapId) {
  if (isUnlocked(mapId)) {
    emit('update:modelValue', mapId);
  }
}

const showUnlockHint = computed(() => {
  return !isUnlocked('alps') || !isUnlocked('iceland');
});
</script>

<style scoped>
.map-selector {
  padding: 1rem 1.25rem;
  background: linear-gradient(135deg, rgba(12, 74, 110, 0.9) 0%, rgba(3, 105, 161, 0.9) 100%);
  border-radius: 12px;
  border: 1px solid rgba(147, 197, 253, 0.3);
  backdrop-filter: blur(10px);
}

.selector-title {
  font-size: 0.9rem;
  font-weight: bold;
  color: #e0f2fe;
  margin: 0 0 0.75rem 0;
}

.map-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.map-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  background: rgba(30, 58, 95, 0.6);
  border: 2px solid rgba(147, 197, 253, 0.2);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: left;
  position: relative;
}

.map-item:hover:not(.locked) {
  background: rgba(3, 105, 161, 0.6);
  border-color: rgba(147, 197, 253, 0.4);
  transform: translateX(3px);
}

.map-item.active {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.25) 0%, rgba(217, 119, 6, 0.25) 100%);
  border-color: #fbbf24;
  box-shadow: 0 0 12px rgba(251, 191, 36, 0.25);
}

.map-item.locked {
  opacity: 0.5;
  cursor: not-allowed;
}

.map-emoji {
  font-size: 1.75rem;
  flex-shrink: 0;
}

.map-info {
  flex: 1;
}

.map-name {
  font-size: 0.85rem;
  font-weight: bold;
  color: #e0f2fe;
  margin-bottom: 0.15rem;
}

.map-meta {
  display: flex;
  gap: 0.5rem;
  font-size: 0.7rem;
}

.map-grade {
  color: #fbbf24;
  font-weight: 600;
}

.map-height {
  color: #7dd3fc;
}

.lock-icon {
  font-size: 1.25rem;
  flex-shrink: 0;
}

.best-score {
  font-size: 0.7rem;
  color: #34d399;
  font-weight: 600;
  flex-shrink: 0;
}

.unlock-hint {
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid rgba(147, 197, 253, 0.15);
  font-size: 0.7rem;
  color: #7dd3fc;
  text-align: center;
}
</style>
