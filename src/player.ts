export interface YouTubePlayer {
  destroy(): void;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  getPlaybackRate(): number;
  getAvailablePlaybackRates(): number[];
  setPlaybackRate(rate: number): void;
  getIframe(): HTMLIFrameElement;
}
type PlayerEvent = { target: YouTubePlayer; data: number };
type Options = {
  videoId: string;
  playerVars: Record<string, string | number>;
  events: Record<string, (event: PlayerEvent) => void>;
};
type PlayerApi = { Player: new (element: HTMLElement, options: Options) => YouTubePlayer };
declare global { interface Window { YT?: PlayerApi; onYouTubeIframeAPIReady?: () => void } }

let request: Promise<PlayerApi> | undefined;
function loadYouTube(): Promise<PlayerApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (request) return request;
  request = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timeout = window.setTimeout(fail, 12000);
    function fail() {
      clearTimeout(timeout);
      script.remove();
      request = undefined;
      reject(new Error('Não consegui carregar o YouTube. Confira a conexão ou o bloqueador e tente de novo.'));
    }
    window.onYouTubeIframeAPIReady = () => {
      if (!window.YT?.Player) return fail();
      clearTimeout(timeout);
      resolve(window.YT);
    };
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = fail;
    document.head.append(script);
  });
  return request;
}

export async function createPlayer(host: HTMLElement, id: string, signal: AbortSignal, events: Options['events']): Promise<YouTubePlayer | null> {
  const api = await loadYouTube();
  if (signal.aborted) return null;
  return new api.Player(host, {
    videoId: id,
    playerVars: { origin: location.origin, playsinline: 1, controls: 1, autoplay: 0 },
    events
  });
}

export function errorText(code: number): string {
  switch (code) {
    case 100: return 'Esse vídeo foi removido ou é privado.';
    case 101: case 150: return 'O dono do vídeo não permite reprodução fora do YouTube. Tente outro link.';
    case 153: return 'O YouTube não identificou esta página. Abra o app direto no navegador e tente novamente.';
    default: return 'O YouTube não conseguiu reproduzir este vídeo. Tente outro link.';
  }
}
