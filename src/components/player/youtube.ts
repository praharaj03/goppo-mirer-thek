export interface MediaPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (time: number, allow: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  getVolume?: () => number;
  isMuted?: () => boolean;
  unMute?: () => void;
  setVolume: (volume: number) => void;
  setPlaybackRate: (rate: number) => void;
  destroy: () => void;
  getIframe: () => HTMLElement;
}
declare global {
  interface Window {
    YT?: { Player: new (element: HTMLElement, options: Record<string, unknown>) => MediaPlayer };
    onYouTubeIframeAPIReady?: () => void;
  }
}
let apiPromise: Promise<void> | undefined;
export function loadAPI() {
  return (apiPromise ??= new Promise<void>((resolve, reject) => {
    if (window.YT?.Player) {
      resolve();
      return;
    }
    window.onYouTubeIframeAPIReady = resolve;
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      apiPromise = undefined;
      reject(new Error("YouTube couldn’t load. Open the original video to keep listening."));
    };
    document.head.appendChild(script);
  }));
}

export function youtubePlayer(node:HTMLElement,current:string,resume:{position:number;playing:boolean}|null,events:object){
  if(!window.YT)throw Error("YouTube could not load.");
        return new window.YT.Player(node, {
          videoId: current,
          host: "https://www.youtube-nocookie.com",
          width: "100%",
          height: "100%",
          playerVars: {
            autoplay: resume?.playing === false ? 0 : 1,
            playsinline: 1,
            origin: window.location.origin,
            controls: 1,
            ...(resume ? { start: Math.floor(resume.position) } : {}),
            rel: 0,
          },
          events,
        });

}
