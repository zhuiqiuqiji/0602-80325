<template>
  <div class="equipment-shop">
    <div class="shop-header">
      <h3 class="selector-title">🛒 装备商店</h3>
      <div class="coins-display">
        <span class="coin-icon">💰</span>
        <span class="coins-amount">{{ coins.toLocaleString() }}</span>
      </div>
    </div>

    <div class="category-tabs">
      <button
        v-for="cat in categories"
        :key="cat.type"
        class="tab-btn"
        :class="{ active: activeCategory === cat.type }"
        @click="activeCategory = cat.type"
      >
        {{ cat.icon }} {{ cat.name }}
      </button>
    </div>

    <div class="equipment-list">
      <div
        v-for="item in filteredEquipment"
        :key="item.id"
        class="equipment-item"
        :class="{ owned: item.owned, equipped: item.equipped }"
      >
        <div class="item-icon">{{ item.emoji }}</div>
        <div class="item-info">
          <div class="item-name">{{ item.name }}</div>
          <div class="item-stats">
            <span v-if="item.stats.penetration" class="stat penetration" title="穿透">⛏️{{ (item.stats.penetration * 100 - 100).toFixed(0) }}%</span>
            <span v-if="item.stats.grip" class="stat grip" title="抓力">🦶{{ (item.stats.grip * 100 - 100).toFixed(0) }}%</span>
            <span v-if="item.stats.durability" class="stat durability" title="耐久">🔨{{ (item.stats.durability * 100 - 100).toFixed(0) }}%</span>
            <span v-if="item.stats.safety" class="stat safety" title="安全">🛡️{{ (item.stats.safety * 100 - 100).toFixed(0) }}%</span>
            <span v-if="item.stats.speed" class="stat speed" title="速度">⚡{{ (item.stats.speed * 100 - 100).toFixed(0) }}%</span>
          </div>
          <div class="item-desc">{{ item.description }}</div>
        </div>
        <div class="item-action">
          <template v-if="item.owned">
            <button
              v-if="item.equipped"
              class="action-btn equipped-btn"
              disabled
            >
              ✓ 已装备
            </button>
            <button
              v-else
              class="action-btn equip-btn"
              @click="$emit('equip', item.id)"
            >
              装备
            </button>
          </template>
          <button
            v-else
            class="action-btn buy-btn"
            :class="{ disabled: coins < item.price }"
            :disabled="coins < item.price"
            @click="$emit('buy', item.id)"
          >
            💰 {{ item.price }}
          </button>
        </div>
      </div>
    </div>

    <div class="total-stats">
      <h4 class="stats-title">📊 当前总属性</h4>
      <div class="stats-grid">
        <div class="total-stat">
          <span class="stat-icon">⛏️</span>
          <span class="stat-label">穿透</span>
          <span class="stat-value">{{ (totalStats.penetration * 100).toFixed(0) }}%</span>
        </div>
        <div class="total-stat">
          <span class="stat-icon">🦶</span>
          <span class="stat-label">抓力</span>
          <span class="stat-value">{{ (totalStats.grip * 100).toFixed(0) }}%</span>
        </div>
        <div class="total-stat">
          <span class="stat-icon">🔨</span>
          <span class="stat-label">耐久</span>
          <span class="stat-value">{{ (totalStats.durability * 100).toFixed(0) }}%</span>
        </div>
        <div class="total-stat">
          <span class="stat-icon">🛡️</span>
          <span class="stat-label">安全</span>
          <span class="stat-value">{{ (totalStats.safety * 100).toFixed(0) }}%</span>
        </div>
        <div class="total-stat">
          <span class="stat-icon">⚡</span>
          <span class="stat-label">速度</span>
          <span class="stat-value">{{ (totalStats.speed * 100).toFixed(0) }}%</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import type { Equipment } from '@/types/game';

const props = defineProps<{
  equipment: Equipment[];
  coins: number;
  totalStats: {
    penetration: number;
    grip: number;
    durability: number;
    safety: number;
    speed: number;
  };
}>();

defineEmits<{
  (e: 'buy', equipmentId: string): void;
  (e: 'equip', equipmentId: string): void;
}>();

const categories: { type: Equipment['type']; name: string; icon: string }[] = [
  { type: 'axe', name: '冰镐', icon: '⛏️' },
  { type: 'crampons', name: '冰爪', icon: '🥾' },
  { type: 'rope', name: '绳索', icon: '🪢' },
  { type: 'helmet', name: '头盔', icon: '⛑️' },
];

const activeCategory = ref<Equipment['type']>('axe');

const filteredEquipment = computed(() =>
  props.equipment.filter(e => e.type === activeCategory.value)
);
</script>

<style scoped>
.equipment-shop {
  padding: 1rem 1.25rem;
  background: linear-gradient(135deg, rgba(12, 74, 110, 0.9) 0%, rgba(3, 105, 161, 0.9) 100%);
  border-radius: 12px;
  border: 1px solid rgba(147, 197, 253, 0.3);
  backdrop-filter: blur(10px);
}

.shop-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}

.selector-title {
  font-size: 0.9rem;
  font-weight: bold;
  color: #e0f2fe;
  margin: 0;
}

.coins-display {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.75rem;
  background: rgba(245, 158, 11, 0.2);
  border-radius: 20px;
  border: 1px solid rgba(245, 158, 11, 0.4);
}

.coin-icon {
  font-size: 0.9rem;
}

.coins-amount {
  font-size: 0.85rem;
  font-weight: bold;
  color: #fbbf24;
}

.category-tabs {
  display: flex;
  gap: 0.25rem;
  margin-bottom: 0.75rem;
  overflow-x: auto;
}

.tab-btn {
  flex: 1;
  padding: 0.4rem 0.5rem;
  font-size: 0.7rem;
  background: rgba(30, 58, 95, 0.6);
  border: 1px solid rgba(147, 197, 253, 0.2);
  border-radius: 6px;
  color: #7dd3fc;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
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

.equipment-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  max-height: 280px;
  overflow-y: auto;
  padding-right: 0.25rem;
}

.equipment-list::-webkit-scrollbar {
  width: 4px;
}

.equipment-list::-webkit-scrollbar-track {
  background: rgba(30, 58, 95, 0.5);
  border-radius: 2px;
}

.equipment-list::-webkit-scrollbar-thumb {
  background: rgba(147, 197, 253, 0.3);
  border-radius: 2px;
}

.equipment-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  background: rgba(30, 58, 95, 0.6);
  border: 2px solid rgba(147, 197, 253, 0.15);
  border-radius: 10px;
  transition: all 0.2s ease;
}

.equipment-item.owned {
  border-color: rgba(52, 211, 153, 0.3);
}

.equipment-item.equipped {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.15) 0%, rgba(217, 119, 6, 0.15) 100%);
  border-color: #fbbf24;
}

.item-icon {
  font-size: 1.75rem;
  flex-shrink: 0;
}

.item-info {
  flex: 1;
  min-width: 0;
}

.item-name {
  font-size: 0.8rem;
  font-weight: bold;
  color: #e0f2fe;
  margin-bottom: 0.2rem;
}

.item-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-bottom: 0.25rem;
}

.stat {
  font-size: 0.65rem;
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.2);
}

.stat.penetration { color: #f97316; }
.stat.grip { color: #22c55e; }
.stat.durability { color: #8b5cf6; }
.stat.safety { color: #3b82f6; }
.stat.speed { color: #eab308; }

.item-desc {
  font-size: 0.65rem;
  color: #7dd3fc;
  line-height: 1.3;
}

.item-action {
  flex-shrink: 0;
}

.action-btn {
  padding: 0.4rem 0.75rem;
  font-size: 0.75rem;
  font-weight: 600;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.buy-btn {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
}

.buy-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.4);
}

.buy-btn.disabled,
.buy-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.equip-btn {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
}

.equip-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4);
}

.equipped-btn {
  background: rgba(16, 185, 129, 0.2);
  color: #34d399;
  cursor: default;
}

.total-stats {
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid rgba(147, 197, 253, 0.15);
}

.stats-title {
  font-size: 0.75rem;
  font-weight: bold;
  color: #e0f2fe;
  margin: 0 0 0.5rem 0;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 0.35rem;
}

.total-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0.35rem 0.2rem;
  background: rgba(30, 58, 95, 0.6);
  border-radius: 6px;
}

.stat-icon {
  font-size: 0.9rem;
  margin-bottom: 0.1rem;
}

.stat-label {
  font-size: 0.55rem;
  color: #7dd3fc;
  margin-bottom: 0.1rem;
}

.stat-value {
  font-size: 0.7rem;
  font-weight: bold;
  color: #fbbf24;
}
</style>
