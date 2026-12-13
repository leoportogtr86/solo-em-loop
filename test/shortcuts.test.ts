import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shortcutFor } from '../src/shortcuts.ts';

const key = (value: string) => ({
  key: value, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, repeat: false
});

test('atalhos mantêm o mapeamento do loop e do treino', () => {
  for (const [stroke, action] of [
    ['a', 'mark-a'], ['A', 'mark-a'], ['b', 'mark-b'], ['ArrowLeft', 'back'],
    ['1', 'rate-slow'], ['2', 'rate-medium'], ['3', 'rate-normal'], [' ', 'toggle-playback']
  ]) {
    assert.equal(shortcutFor(key(stroke), false), action);
  }
});

test('atalhos não interceptam controles nativos, modificadores ou repetição', () => {
  assert.equal(shortcutFor(key(' '), true), null);
  for (const flag of ['ctrlKey', 'metaKey', 'altKey', 'shiftKey', 'repeat']) {
    assert.equal(shortcutFor({ ...key('a'), [flag]: true }, false), null);
  }
});

test('teclas não cadastradas seguem o comportamento padrão do navegador', () => {
  for (const stroke of ['Tab', 'Enter', 'Escape', 'toString', '__proto__']) {
    assert.equal(shortcutFor(key(stroke), false), null);
  }
});
