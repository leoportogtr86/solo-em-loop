import { step, timeCode, validSegment, videoId, type Mode, type Phase, type SavedSegment } from './domain.ts';
import { readSegments, writeSegments } from './library.ts';
import { createPlayer, errorText, type YouTubePlayer } from './player.ts';
import { element, renderSegments } from './view.ts';
import { beginRewind, inspectRewind, type Rewind } from './rewind.ts';

const form = element<HTMLFormElement>('video-form');
const url = element<HTMLInputElement>('url');
const screen = element('screen');
const initialScreen = screen.firstElementChild!.cloneNode(true);
const external = element<HTMLAnchorElement>('external');
const aInput = element<HTMLInputElement>('point-a');
const bInput = element<HTMLInputElement>('point-b');
const markA = element<HTMLButtonElement>('mark-a');
const markB = element<HTMLButtonElement>('mark-b');
const rate = element<HTMLSelectElement>('rate');
const rest = element<HTMLSelectElement>('rest');
const run = element<HTMLButtonElement>('run');
const save = element<HTMLButtonElement>('save-btn');
const nameInput = element<HTMLInputElement>('name');
const noteInput = element<HTMLInputElement>('note');
const back = element<HTMLButtonElement>('back');
const rewind = element<HTMLButtonElement>('rewind');

const PLAYING = 1;
const ENDED = 0;
const PAUSED = 2;
const BUFFERING = 3;
let player: YouTubePlayer | null = null;
let request: AbortController | null = null;
let currentVideo = '';
let availableRates = [1];
let ready = false;
let duration = 0;
let mode: Mode = 'loop';
let phase: Phase = { kind: 'idle' };
let ignoreEndUntil = 0;
let pendingRewind: Rewind | null = null;
let startupTimeout = 0;
let rows: SavedSegment[] = [];

function say(text: string) { element('status').textContent = text; }
function points() {
  return {
    a: aInput.value ? aInput.valueAsNumber : null,
    b: bInput.value ? bInput.valueAsNumber : null
  };
}
function segment() {
  const { a, b } = points();
  return validSegment(a, b, duration);
}
function phaseLabel(text: string) {
  const label = element('phase');
  if (label.textContent !== text) label.textContent = text;
  label.dataset.active = String(phase.kind !== 'idle');
}
function refresh() {
  const usable = ready && duration > 0;
  for (const control of [aInput, bInput, markA, markB, back, rewind]) control.disabled = !usable;
  rate.disabled = !usable || availableRates.length < 2;
  const { a, b } = points();
  element('a-label').textContent = a !== null && Number.isFinite(a) ? timeCode(a) : '––:––';
  element('b-label').textContent = b !== null && Number.isFinite(b) ? timeCode(b) : '––:––';
  for (const input of [aInput, bInput]) input.max = String(duration);
  const valid = usable && !!segment();
  run.disabled = !valid;
  save.disabled = !valid;
  run.textContent = phase.kind !== 'idle' ? (mode === 'training' ? 'Parar treino' : 'Parar loop')
    : (mode === 'training' ? 'Iniciar treino' : 'Iniciar loop');
  if (phase.kind === 'idle') {
    if (!usable) phaseLabel('Abra um vídeo para marcar o trecho.');
    else if (a === null || b === null) phaseLabel('Marque o começo e o fim da frase.');
    else if (!valid) phaseLabel('B precisa ficar pelo menos 0,8 s depois de A, dentro do vídeo.');
    else phaseLabel(mode === 'training' ? 'Toca o trecho, pausa e repete.' : 'Repete o trecho sem pausa.');
  }
}
function stop(pauseVideo = false) {
  phase = { kind: 'idle' };
  pendingRewind = null;
  if (pauseVideo) player?.pauseVideo();
  refresh();
}
function changeMode(next: Mode) {
  if (next === mode) return;
  if (phase.kind !== 'idle') stop(true);
  mode = next;
  element('loop-mode').setAttribute('aria-pressed', String(next === 'loop'));
  element('training-mode').setAttribute('aria-pressed', String(next === 'training'));
  element('rest-row').hidden = next !== 'training';
  refresh();
}
function syncRate() {
  if (!player) return;
  const rates = player.getAvailablePlaybackRates();
  const next = rates?.length ? rates : [1];
  if (next.join() !== availableRates.join()) {
    availableRates = next;
    rate.replaceChildren(...next.map(value => new Option(String(value).replace('.', ',') + '×', String(value))));
  }
  const actual = player.getPlaybackRate();
  if (availableRates.includes(actual)) rate.value = String(actual);
}
function chooseRate(value: number) {
  if (availableRates.includes(value)) player?.setPlaybackRate(value);
  else say('Velocidade indisponível para este vídeo. Escolha uma opção da lista.');
}
function restart(at: number, allowNetwork: boolean) {
  if (!player) return;
  ignoreEndUntil = performance.now() + 450;
  const playback = player.getPlayerState();
  player.seekTo(at, allowNetwork);
  if (playback !== PLAYING && playback !== BUFFERING) player.playVideo();
}
function rewindAfterPass(at: number, now: number, source: Rewind['source']) {
  pendingRewind = beginRewind(now, source);
  restart(at, source === 'network');
}
function tick() {
  if (!player || !ready) return;
  const length = player.getDuration();
  if (length > 0 && duration !== length) {
    duration = length;
    updateLibrary();
    syncRate();
    refresh();
  }
  if (phase.kind === 'idle') return;
  const range = segment();
  if (!range) { stop(); return; }
  const now = performance.now();
  const state = player.getPlayerState();
  const position = player.getCurrentTime();
  if (pendingRewind) {
    const result = inspectRewind(pendingRewind, range, now, position, state === PLAYING || state === PAUSED);
    if (result === 'settled') pendingRewind = null;
    else {
      if (result === 'retry') {
        rewindAfterPass(range.a, now, 'network');
        phaseLabel('Carregando trecho do YouTube…');
      } else if (result === 'timeout') {
        stop(true);
        say('O YouTube não conseguiu voltar ao ponto A. Confira a conexão e tente iniciar novamente.');
      }
      return;
    }
  }
  const atEnd = now >= ignoreEndUntil && (state === ENDED || (state === PLAYING && position >= range.b));
  const result = step(phase, now, atEnd, mode, Number(rest.value));
  phase = result.phase;
  if (result.effect === 'pause') player.pauseVideo();
  if (result.effect === 'restart') rewindAfterPass(range.a, now, 'buffer');
  if (phase.kind === 'resting') {
    phaseLabel('Sua vez: ' + Math.ceil((phase.until - now) / 1000) + ' s');
  } else if (result.effect === 'restart' || state === PLAYING) {
    phaseLabel(mode === 'training' ? 'Ouvindo a frase…' : 'Loop ativo');
  } else if (state === BUFFERING) {
    phaseLabel('Carregando trecho do YouTube…');
  } else if (state === PAUSED) {
    phaseLabel('Vídeo pausado. Toque em Play para continuar.');
  } else {
    phaseLabel('Aguardando o player do YouTube…');
  }
}
function updateLibrary() {
  renderSegments(rows, row => ready && !!validSegment(row.a, row.b, duration), row => {
    if (!ready || !validSegment(row.a, row.b, duration)) { say('Dê play no vídeo antes de carregar o trecho.'); return; }
    stop(phase.kind !== 'idle');
    aInput.value = String(row.a);
    bInput.value = String(row.b);
    player?.seekTo(row.a, true);
    if (availableRates.includes(row.rate)) chooseRate(row.rate);
    nameInput.value = row.name;
    noteInput.value = row.note;
    refresh();
    say('Trecho carregado: ' + row.name);
  }, row => {
    const next = rows.filter(value => value.id !== row.id);
    if (!writeSegments(currentVideo, next)) { say('Não foi possível atualizar os trechos neste navegador.'); return; }
    rows = next;
    updateLibrary();
    say('Trecho removido.');
  });
}
async function openVideo(id: string) {
  request?.abort();
  clearTimeout(startupTimeout);
  player?.destroy();
  player = null;
  ready = false;
  duration = 0;
  phase = { kind: 'idle' };
  pendingRewind = null;
  const controller = new AbortController();
  request = controller;
  currentVideo = id;
  availableRates = [1];
  rate.replaceChildren(new Option('1×', '1'));
  aInput.value = bInput.value = nameInput.value = noteInput.value = '';
  rows = readSegments(id);
  updateLibrary();
  external.href = 'https://www.youtube.com/watch?v=' + id;
  external.hidden = false;
  const host = document.createElement('div');
  screen.replaceChildren(host);
  refresh();
  say('Carregando o player do YouTube…');
  try {
    const created = await createPlayer(host, id, controller.signal, {
      onReady: event => {
        if (controller.signal.aborted) return;
        player = event.target;
        clearTimeout(startupTimeout);
        ready = true;
        player.getIframe().title = 'Vídeo do YouTube';
        syncRate();
        tick();
        refresh();
        say('Dê play no vídeo e marque A e B.');
      },
      onStateChange: event => {
        if (!ready || controller.signal.aborted) return;
        if (event.data === PLAYING || event.data === 5) syncRate();
        if (event.data === PLAYING && phase.kind === 'resting') stop();
        tick();
        refresh();
      },
      onPlaybackRateChange: () => { if (!controller.signal.aborted) { syncRate(); refresh(); } },
      onAutoplayBlocked: () => {
        if (controller.signal.aborted) return;
        stop();
        say('O navegador bloqueou a reprodução automática. Toque em Play no vídeo e tente novamente.');
      },
      onError: event => {
        if (controller.signal.aborted) return;
        ready = false;
        clearTimeout(startupTimeout);
        stop();
        updateLibrary();
        say(errorText(event.data));
      }
    });
    if (controller.signal.aborted) return;
    if (!player) player = created;
    if (!ready) startupTimeout = window.setTimeout(() => {
      if (!ready && !controller.signal.aborted) say('O player não respondeu. Tente abrir o vídeo novamente ou usar o link do YouTube.');
    }, 12000);
  } catch (err) {
    if (controller.signal.aborted) return;
    screen.replaceChildren(initialScreen.cloneNode(true));
    say(err instanceof Error ? err.message : 'Não consegui abrir o player.');
  }
}
form.onsubmit = event => {
  event.preventDefault();
  const id = videoId(url.value);
  if (id) void openVideo(id);
  else { say('Cole um link válido de um vídeo do YouTube.'); url.focus(); }
};
element('loop-mode').onclick = () => changeMode('loop');
element('training-mode').onclick = () => changeMode('training');
for (const [button, input] of [[markA, aInput], [markB, bInput]] as const) {
  button.onclick = () => {
    if (!ready || !player) return;
    stop(phase.kind !== 'idle');
    input.value = String(Math.min(duration, Math.round(player.getCurrentTime() * 10) / 10));
    refresh();
  };
  input.oninput = () => stop(phase.kind !== 'idle');
}
rate.onchange = () => chooseRate(Number(rate.value));
back.onclick = () => {
  if (!player || !ready) return;
  stop(phase.kind !== 'idle');
  player.seekTo(Math.max(0, player.getCurrentTime() - 2), true);
};
rewind.onclick = () => {
  if (!player || !ready) return;
  if (phase.kind === 'resting') stop();
  pendingRewind = null;
  ignoreEndUntil = performance.now() + 450;
  player.seekTo(segment()?.a ?? 0, true);
};
run.onclick = () => {
  if (phase.kind !== 'idle') { stop(true); return; }
  const range = segment();
  if (!range || !ready) return;
  phase = { kind: 'listening' };
  restart(range.a, true);
  refresh();
  tick();
};
element<HTMLFormElement>('save').onsubmit = event => {
  event.preventDefault();
  const range = segment();
  const name = nameInput.value.trim();
  if (!ready || !range || !name) { say('Preencha o nome e marque A e B para salvar.'); return; }
  if (rows.length >= 100) { say('Limite de 100 trechos neste vídeo. Remova um antes de salvar outro.'); return; }
  const next = [...rows, { ...range, id: crypto.randomUUID(), name, note: noteInput.value.trim(), rate: Number(rate.value) }];
  if (!writeSegments(currentVideo, next)) { say('O navegador não permitiu salvar o trecho.'); return; }
  rows = next;
  updateLibrary();
  nameInput.value = noteInput.value = '';
  say('Trecho salvo: ' + name);
};
document.addEventListener('keydown', event => {
  if (!player || !ready || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey
    || event.repeat || (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, button, a, summary, [contenteditable]'))) return;
  const key = event.key.toLowerCase();
  const actions: Record<string, () => void> = {
    a: () => markA.click(), b: () => markB.click(), arrowleft: () => back.click(),
    '1': () => chooseRate(.5), '2': () => chooseRate(.75), '3': () => chooseRate(1),
    ' ': () => {
      if (phase.kind !== 'idle') stop(true);
      else if (player?.getPlayerState() === PLAYING) player.pauseVideo();
      else player?.playVideo();
    }
  };
  if (Object.hasOwn(actions, key)) { event.preventDefault(); actions[key](); }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && phase.kind !== 'idle') stop(true);
});
window.setInterval(tick, 100);
refresh();
