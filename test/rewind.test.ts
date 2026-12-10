import test from 'node:test';
import assert from 'node:assert/strict';
import { rewindDeadline, inspectRewind } from '../src/rewind.ts';

const range = { a: 10, b: 11 };
test('aceita a volta mesmo quando já avançou dentro de um trecho curto', () => {
  assert.equal(inspectRewind(rewindDeadline(100), range, 800, 10.8, true), 'settled');
});
test('não considera um player parado ou carregando como reprodução retomada', () => {
  assert.equal(inspectRewind(rewindDeadline(100), range, 800, 10, false), 'wait');
});
test('não considera o tempo em B como sinal de retorno', () => {
  assert.equal(inspectRewind(rewindDeadline(100), range, 800, 11, true), 'wait');
});
test('expira a tentativa que ficou parada em B em vez de insistir em novas buscas', () => {
  assert.equal(inspectRewind(rewindDeadline(100), range, 12100, 11, false), 'timeout');
});
