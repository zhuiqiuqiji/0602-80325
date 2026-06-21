<template>
  <div class="controls-guide">
    <h3 class="guide-title">操作指南</h3>
    <div class="guide-grid">
      <div class="guide-item">
        <div class="key-group">
          <span class="key">Q</span>
        </div>
        <div class="guide-text">左手镐挥击</div>
      </div>
      <div class="guide-item">
        <div class="key-group">
          <span class="key">E</span>
        </div>
        <div class="guide-text">右手镐挥击</div>
      </div>
      <div class="guide-item">
        <div class="key-group">
          <span class="key">A</span>
        </div>
        <div class="guide-text">左脚冰爪踢冰</div>
      </div>
      <div class="guide-item">
        <div class="key-group">
          <span class="key">D</span>
        </div>
        <div class="guide-text">右脚冰爪踢冰</div>
      </div>
    </div>
    <div class="guide-tip">
      <p>💡 交替使用手镐和冰爪向上攀登</p>
      <p>⚡ 金色冰点得分更高，红色冰点容易碎</p>
    </div>
  </div>
</template>

<script setup lang="ts">
</script>

<style scoped>
.controls-guide {
  padding: 1rem 1.25rem;
  background: linear-gradient(135deg, rgba(12, 74, 110, 0.9) 0%, rgba(3, 105, 161, 0.9) 100%);
  border-radius: 12px;
  border: 1px solid rgba(147, 197, 253, 0.3);
  backdrop-filter: blur(10px);
}

.guide-title {
  font-size: 1rem;
  font-weight: bold;
  color: #e0f2fe;
  margin-bottom: 0.75rem;
  text-align: center;
}

.guide-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.guide-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.key-group {
  display: flex;
  gap: 2px;
}

.key {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 0 6px;
  background: linear-gradient(180deg, #e0f2fe 0%, #bae6fd 100%);
  color: #0c4a6e;
  font-weight: bold;
  font-size: 0.75rem;
  border-radius: 6px;
  box-shadow: 0 2px 0 #0369a1, 0 3px 5px rgba(0, 0, 0, 0.2);
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.5);
}

.guide-text {
  font-size: 0.75rem;
  color: #7dd3fc;
}

.guide-tip {
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid rgba(147, 197, 253, 0.2);
}

.guide-tip p {
  font-size: 0.7rem;
  color: #bae6fd;
  margin: 0.25rem 0;
  line-height: 1.4;
}
</style>
