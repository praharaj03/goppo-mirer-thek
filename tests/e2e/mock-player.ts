import type { Page } from "@playwright/test";

export async function mockPlayer(page: Page) {
  await page.route("https://www.youtube.com/iframe_api", route => route.fulfill({
    contentType: "application/javascript",
    body: `
      window.YT = { Player: class {
        constructor(node, options) {
          this.options = options;
          this.time = 120;
          this.state = 1;
          this.iframe = document.createElement('iframe');
          this.iframe.title = "Mock YouTube player";
          this.iframe.src = "about:blank";
          this.iframe.dataset.volume = "65";
          this.iframe.dataset.rate = "1";
          this.iframe.addEventListener("change-speed", event => this.setPlaybackRate(event.detail));
          node.replaceWith(this.iframe);
          setTimeout(() => { options.events.onReady(); this.playVideo(); }, 0);
        }
        playVideo() { this.state = 1; this.options.events.onStateChange({data:1}); }
        pauseVideo() { this.state = 2; this.options.events.onStateChange({data:2}); }
        seekTo(time) { this.time = time; }
        getCurrentTime() { return this.time; }
        getDuration() { return 4000; }
        getPlayerState() { return this.state; }
        getVolume() { return Number(this.iframe.dataset.volume); }
        setVolume(value) { this.iframe.dataset.volume = String(value); }
        isMuted() { return this.iframe.dataset.muted === "true"; }
        unMute() { this.iframe.dataset.muted = "false"; }
        setPlaybackRate(rate) {
          if (Number(this.iframe.dataset.rate) === rate) return;
          this.iframe.dataset.rate = String(rate);
          setTimeout(() => this.options.events.onPlaybackRateChange({ data: rate }), 0);
        }
        destroy() { this.iframe.remove(); }
        getIframe() { return this.iframe; }
      }};
      window.onYouTubeIframeAPIReady();
    `,
  }));
}
