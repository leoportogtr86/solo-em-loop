import assert from 'node:assert/strict';
import test from 'node:test';
import { createLocalPlayer, localVideoKey } from '../src/local-player.ts';
import { BUFFERING, ENDED, PAUSED, PLAYING } from '../src/video-player.ts';

const events = { onReady() {}, onChange() {}, onError() {}, onPlayBlocked() {} };

function stubVideo() {
  return Object.assign(new EventTarget(), {
    src: '', currentTime: 0, duration: 15, paused: true, seeking: false,
    ended: false, readyState: 4, playbackRate: 1, removed: false,
    async play() { this.paused = false; },
    pause() { this.paused = true; },
    removeAttribute() { this.src = ''; },
    load() {},
    remove() { this.removed = true; }
  });
}

test('identifica o mesmo arquivo e separa as chaves do YouTube', () => {
  const file = new File(['123'], 'solo.mp4', { lastModified: 1234 });
  const reopened = new File(['123'], 'solo.mp4', { lastModified: 1234 });
  assert.equal(localVideoKey(file), localVideoKey(reopened));
  assert.match(localVideoKey(file), /^local:/);
  assert.notEqual(localVideoKey(file), localVideoKey(new File(['1234'], file.name, { lastModified: 1234 })));
});

test('lê estados nativos e limita posição e velocidade', () => {
  const video = stubVideo();
  const player = createLocalPlayer(video as unknown as HTMLVideoElement, new File(['x'], 'solo.mp4'), events);
  try {
    assert.equal(player.getPlayerState(), PAUSED);
    player.playVideo();
    assert.equal(player.getPlayerState(), PLAYING);
    video.seeking = true;
    assert.equal(player.getPlayerState(), BUFFERING);
    video.seeking = false;
    video.ended = true;
    assert.equal(player.getPlayerState(), ENDED);
    player.seekTo(99, true);
    assert.equal(video.currentTime, 15);
    player.seekTo(-1, true);
    assert.equal(video.currentTime, 0);
    player.setPlaybackRate(0.5);
    player.setPlaybackRate(-2);
    assert.equal(video.playbackRate, 0.5);
  } finally { player.destroy(); }
});

test('ao trocar de fonte, libera o arquivo e ignora eventos do vídeo antigo', () => {
  const video = stubVideo();
  let ready = 0;
  const player = createLocalPlayer(video as unknown as HTMLVideoElement, new File(['x'], 'solo.mp4'), {
    ...events, onReady() { ready += 1; }
  });
  const objectUrl = video.src;
  video.dispatchEvent(new Event('loadedmetadata'));
  assert.equal(ready, 1);
  player.destroy();
  player.destroy();
  video.dispatchEvent(new Event('loadedmetadata'));
  assert.equal(ready, 1);
  assert.equal(video.src, '');
  assert.equal(video.removed, true);
  return assert.rejects(fetch(objectUrl));
});
