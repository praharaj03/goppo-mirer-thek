// Generate a stereo loop locally, only after the listener opts in.
function rainBuffer(context: AudioContext) {
  const rate = 24000;
  const seconds = 16;
  const buffer = context.createBuffer(2, rate * seconds, rate);
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    // Distant rainfall. Smooth the hiss and add a slower, lower layer.
    let mist = 0,
      wash = 0;
    for (let i = 0; i < samples.length; i++) {
      const noise = Math.random() * 2 - 1;
      mist += 0.55 * (noise - mist);
      wash += 0.08 * (mist - wash);
      samples[i] = 0.13 * mist + 0.48 * wash;
    }
    // Scatter small splashes, wrapping their tails across the loop boundary.
    for (let drop = 0; drop < seconds * 145; drop++) {
      const start = Math.floor(Math.random() * samples.length);
      const length = Math.floor(rate * (0.014 + Math.random() * 0.075));
      const strength = 0.035 + 0.32 * Math.random() ** 4;
      const frequency = (2 * Math.PI * (550 + 3600 * Math.random() ** 2)) / rate;
      for (let i = 0; i < length; i++) {
        const decay = (1 - i / length) ** 4;
        const splash = Math.random() - 0.5 + 0.3 * Math.sin(i * frequency);
        samples[(start + i) % samples.length] += strength * decay * splash;
      }
    }
  }
  return buffer;
}

export function createRain() {
  const context = new AudioContext();
  const source = context.createBufferSource();
  const gain = context.createGain();
  gain.gain.value = 0;
  source.buffer = rainBuffer(context);
  source.loop = true;
  source.connect(gain).connect(context.destination);
  source.start();
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    update(playing: boolean, volume: number) {
      clearTimeout(timer);
      const level = playing ? volume / 100 : 0;
      gain.gain.setTargetAtTime(level, context.currentTime, 0.035);
      if (level > 0) return context.resume();
      // Allow the fade to finish before suspending the audio thread.
      timer = setTimeout(() => void context.suspend(), 220);
    },
    close() {
      clearTimeout(timer);
      gain.gain.setTargetAtTime(0, context.currentTime, 0.015);
      setTimeout(() => void context.close(), 90);
    },
  };
}
