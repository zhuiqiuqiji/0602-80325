import { ref, onMounted, onUnmounted } from 'vue';
import type { InputKey } from '@/types/game';

export function useInput() {
  const keys = ref<Set<InputKey>>(new Set());
  const justPressed = ref<Set<InputKey>>(new Set());

  function handleKeyDown(e: KeyboardEvent) {
    const key = e.key.toLowerCase() as InputKey;
    if (!keys.value.has(key)) {
      justPressed.value.add(key);
    }
    keys.value.add(key);
  }

  function handleKeyUp(e: KeyboardEvent) {
    const key = e.key.toLowerCase() as InputKey;
    keys.value.delete(key);
  }

  function isKeyPressed(key: InputKey): boolean {
    return keys.value.has(key);
  }

  function isKeyJustPressed(key: InputKey): boolean {
    return justPressed.value.has(key);
  }

  function consumeJustPressed() {
    justPressed.value.clear();
  }

  onMounted(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
  });

  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
  });

  return {
    keys,
    justPressed,
    isKeyPressed,
    isKeyJustPressed,
    consumeJustPressed,
  };
}
