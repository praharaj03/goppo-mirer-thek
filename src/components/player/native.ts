import type {MediaPlayer} from "./youtube";
export function nativePlayer(element:HTMLMediaElement,audio:boolean,onError:()=>void):MediaPlayer{
        return {
          playVideo: () => {
            void element.play().catch(onError);
          },
          pauseVideo: () => element.pause(),
          seekTo: (time) => {
            if (Math.abs(element.currentTime - time) > 0.1) element.currentTime = time;
          },
          getCurrentTime: () => element.currentTime,
          getDuration: () => (Number.isFinite(element.duration) ? element.duration : 0),
          getPlayerState: () => (element.paused ? 2 : 1),
          setVolume: (value) => {
            if (element.muted && value > 0) element.muted = false;
            element.volume = value / 100;
          },
          setPlaybackRate: (rate) => {
            element.playbackRate = rate;
          },
          getIframe: () => element,
          destroy: () => {
            element.onplay =
              element.onpause =
              element.onended =
              element.onvolumechange =
              element.onloadedmetadata =
              element.onerror =
                null;
            if (audio) return;
            element.pause();
            element.removeAttribute("src");
            element.load();
            element.remove();
          },
        };

}
