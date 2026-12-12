import { BUFFERING, ENDED, PAUSED, PLAYING, type VideoPlayer } from './video-player.ts';

type LocalEvents = {
  onReady(): void;
  onChange(): void;
  onError(): void;
  onPlayBlocked(): void;
};
const LOCAL_RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

/** File identity for matching notes when the same file is selected again. */
export function localVideoKey(file: Pick<File, 'name' | 'size' | 'lastModified'>): string {
  return 'local:' + JSON.stringify([file.name, file.size, file.lastModified]);
}

export function createLocalPlayer(video: HTMLVideoElement, file: File, events: LocalEvents): VideoPlayer {
  const objectUrl = URL.createObjectURL(file);
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const active = () => !listeners.signal.aborted;
  video.addEventListener('loadedmetadata', events.onReady, options);
  for (const event of ['durationchange', 'playing', 'pause', 'waiting', 'seeked', 'ended', 'ratechange']) {
    video.addEventListener(event, events.onChange, options);
  }
  video.addEventListener('error', events.onError, options);
  video.src = objectUrl;

  return {
    destroy() {
      if (!active()) return;
      listeners.abort();
      video.pause();
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(objectUrl);
      video.remove();
    },
    playVideo() {
      void video.play().catch(error => {
        // Seeking or replacing the source can cancel an outstanding play request.
        if (!active() || error?.name === 'AbortError') return;
        if (error?.name === 'NotSupportedError') events.onError();
        else events.onPlayBlocked();
      });
    },
    pauseVideo: () => video.pause(),
    seekTo(seconds) {
      const duration = video.duration;
      if (Number.isFinite(duration)) video.currentTime = Math.min(duration, Math.max(0, seconds));
    },
    getCurrentTime: () => video.currentTime,
    getDuration: () => Number.isFinite(video.duration) ? video.duration : 0,
    getPlayerState() {
      if (video.seeking) return BUFFERING;
      if (video.ended) return ENDED;
      if (video.paused) return PAUSED;
      return video.readyState >= 3 ? PLAYING : BUFFERING;
    },
    getPlaybackRate: () => video.playbackRate,
    getAvailablePlaybackRates: () => [...LOCAL_RATES],
    setPlaybackRate(rate) {
      if (LOCAL_RATES.includes(rate)) video.playbackRate = rate;
    }
  };
}
