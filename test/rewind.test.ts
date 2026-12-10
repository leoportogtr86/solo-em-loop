import test from 'node:test';
import assert from 'node:assert/strict';
import { beginRewind, inspectRewind } from '../src/rewind.ts';

const range = { a: 10, b: 11 };
test('volta a A usando o buffer sem precisar liberar nova busca', () => {
  const rewind = beginRewind(100);
  assert.equal(rewind.source, 'buffer');
  assert.equal(inspectRewind(rewind, range, 200, 10.1, true), 'settled');
});
test('se o player fica em B, aguarda antes de permitir uma nova busca', () => {
  const rewind = beginRewind(100);
  assert.equal(inspectRewind(rewind, range, 849, 11, true), 'wait');
  assert.equal(inspectRewind(rewind, range, 850, 11, true), 'retry');
});
test('tempo perto de A enquanto o player carrega não confirma retomada', () => {
  assert.equal(inspectRewind(beginRewind(100), range, 200, 10.1, false), 'wait');
});
test('a busca pela rede se encerra se o player não voltar, sem novas tentativas', () => {
  const rewind = beginRewind(850, 'network');
  assert.equal(inspectRewind(rewind, range, 1000, 10, true), 'settled');
  assert.equal(inspectRewind(rewind, range, 12850, 11, true), 'timeout');
});
