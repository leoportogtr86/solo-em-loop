type KeyStroke = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'repeat'>;

const bindings = {
  a: 'mark-a',
  b: 'mark-b',
  arrowleft: 'back',
  '1': 'rate-slow',
  '2': 'rate-medium',
  '3': 'rate-normal',
  ' ': 'toggle-playback'
} as const;

const nativeControls = 'input, textarea, select, button, a, summary, video, [contenteditable]';

export type Shortcut = typeof bindings[keyof typeof bindings];

export function shortcutFor(event: KeyStroke, inNativeControl: boolean): Shortcut | null {
  if (inNativeControl || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.repeat) {
    return null;
  }

  const key = event.key.toLowerCase();
  return Object.hasOwn(bindings, key) ? bindings[key as keyof typeof bindings] : null;
}

export function handleShortcut(event: KeyboardEvent, actions: Record<Shortcut, () => void>) {
  // Preserve regular typing and the native behavior of interactive elements.
  const inNativeControl = event.target instanceof HTMLElement && !!event.target.closest(nativeControls);
  const shortcut = shortcutFor(event, inNativeControl);
  if (!shortcut) return;

  event.preventDefault();
  actions[shortcut]();
}
