import test from 'node:test';
import assert from 'node:assert/strict';
import { step, timeCode, validSegment, videoId } from '../src/domain.ts';

const id = 'M7lc1UVf-VE';
test('aceita links de vídeo, Shorts, youtu.be, embed e dados extras', () => {
  for (const link of [
    'https://www.youtube.com/watch?v=' + id + '&t=50',
    ' https://youtu.be/' + id + '?si=exemplo ',
    'm.youtube.com/shorts/' + id,
    'https://www.youtube-nocookie.com/embed/' + id
  ]) assert.equal(videoId(link), id);
});
test('rejeita links externos, domínios falsos, protocolos estranhos e URL sem vídeo', () => {
  for (const link of [
    'https://www.youtube.com.evil.test/watch?v=' + id,
    'javascript://youtube.com/watch?v=' + id,
    'https://evil.test@youtube.com/watch?v=' + id,
    'https://www.youtube.com/playlist?list=' + id,
    'https://youtu.be/curto',
    ''
  ]) assert.equal(videoId(link), null);
});
test('valida a ordem, duração e limites do trecho', () => {
  assert.deepEqual(validSegment(84.1, 84.9, 90), { a: 84.1, b: 84.9 });
  for (const args of [[null, 9, 20], [9, 3, 20], [9, 9.6, 20], [-1, 4, 20], [0, 21, 20], [NaN, 9, 20]] as const) {
    const [a,b,duration] = args;
    assert.equal(validSegment(a, b, duration), null);
  }
});
test('formata o tempo sem produzir 60 segundos', () => {
  assert.equal(timeCode(59.99), '01:00.0');
  assert.equal(timeCode(84.1), '01:24.1');
  assert.equal(timeCode(0), '00:00.0');
});
test('loop repete apenas depois de chegar a B', () => {
  assert.equal(step({ kind:'listening' }, 1800, false, 'loop', 7).effect, undefined);
  assert.equal(step({ kind:'listening' }, 1800, true, 'loop', 7).effect, 'restart');
});
test('treino alterna ouvir, pausar, esperar e repetir', () => {
  const stopped = step({ kind:'listening' }, 1800, true, 'training', 7);
  assert.deepEqual(stopped, { phase: { kind:'resting', until: 8800 }, effect:'pause' });
  assert.equal(step(stopped.phase, 8799, false, 'training', 7).effect, undefined);
  assert.deepEqual(step(stopped.phase, 8800, false, 'training', 7), { phase:{ kind:'listening' }, effect:'restart' });
});
test('treino parado não reinicia sozinho, mesmo após passar o tempo de pausa', () => {
  assert.deepEqual(step({ kind:'idle' }, 9000, true, 'training', 7), { phase:{ kind:'idle' } });
});
