export function createRain() {
  const context = new AudioContext();
  const source = context.createBufferSource();
  const gain = context.createGain();
  gain.gain.value = 0;
  source.loop = true;
  source.connect(gain).connect(context.destination);
  let closed = false;

  const ready = fetch("/dragon-studio-gentle-rain-07-437321.mp3")
    .then((response) => {
      if (!response.ok) throw new Error(`Rain sound request failed: ${response.status}`);
      return response.arrayBuffer();
    })
    .then((data) => context.decodeAudioData(data))
    .then((buffer) => {
      if (closed) return;
      source.buffer = buffer;
      source.start();
    })
    .catch((error) => {
      if (!closed) throw error;
    });

  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    update(playing: boolean, volume: number) {
      clearTimeout(timer);
      const level = playing ? volume / 100 : 0;
      gain.gain.setTargetAtTime(level, context.currentTime, 0.035);
      if (level > 0) {
        return ready.then(() => {
          if (!closed) return context.resume();
        });
      }
      // Allow the fade to finish before suspending the audio thread.
      timer = setTimeout(() => void context.suspend(), 220);
    },
    close() {
      closed = true;
      clearTimeout(timer);
      gain.gain.setTargetAtTime(0, context.currentTime, 0.015);
      try {
        source.stop();
      } catch {
        // The source has not started yet because the MP3 is still decoding.
      }
      setTimeout(() => void context.close(), 90);
    },
  };
}
