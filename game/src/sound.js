const VOICES = {
  chop: [[150, 66, 0.105, 'triangle', 0.16]],
  mine: [[590, 340, 0.13, 'triangle', 0.10], [332, 210, 0.09, 'sine', 0.08, 0.034]],
  pick: [[405, 630, 0.09, 'sine', 0.13]],
  build: [[196, 196, 0.19, 'triangle', 0.12], [294, 294, 0.25, 'sine', 0.12, 0.09], [392, 392, 0.32, 'sine', 0.11, 0.18]],
  eat: [[260, 400, 0.085, 'sine', 0.11], [420, 530, 0.1, 'triangle', 0.08, 0.07]],
  swing: [[122, 55, 0.13, 'triangle', 0.095]],
  hit: [[98, 40, 0.17, 'sawtooth', 0.065], [175, 70, 0.07, 'triangle', 0.1]],
  bite: [[142, 41, 0.21, 'square', 0.06]],
  howl: [[225, 425, 0.61, 'sine', 0.13], [398, 154, 0.87, 'triangle', 0.075, 0.38]],
  dawn: [[294, 294, 0.35, 'sine', 0.1], [440, 440, 0.35, 'sine', 0.12, 0.17]],
  fall: [[196, 150, 0.28, 'triangle', 0.12], [123, 62, 0.72, 'sine', 0.13, 0.19]],
  victory: [[261, 261, 0.33, 'triangle', 0.11], [330, 330, 0.33, 'sine', 0.12, 0.15], [392, 392, 0.38, 'sine', 0.12, 0.3], [523, 523, 0.65, 'sine', 0.11, 0.45]],
};

export function makeSound() {
  let context;
  let bus;
  let muted = false;

  function unlock() {
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      context = new Audio();
      bus = context.createGain();
      bus.gain.value = muted ? 0 : 0.7;
      bus.connect(context.destination);
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  return {
    unlock,
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      if (bus) bus.gain.setTargetAtTime(muted ? 0 : 0.7, context.currentTime, 0.025);
    },
    play(cue) {
      if (muted || context?.state !== 'running') return;
      for (const [pitch, endPitch, length, type, loudness, delay = 0] of VOICES[cue]) {
        const time = context.currentTime + delay;
        const tone = context.createOscillator();
        const volume = context.createGain();
        tone.type = type;
        tone.frequency.setValueAtTime(pitch, time);
        tone.frequency.exponentialRampToValueAtTime(endPitch, time + length);
        volume.gain.setValueAtTime(0.001, time);
        volume.gain.exponentialRampToValueAtTime(loudness, time + Math.min(length * 0.25, 0.11));
        volume.gain.exponentialRampToValueAtTime(0.001, time + length);
        tone.connect(volume);
        volume.connect(bus);
        tone.start(time);
        tone.stop(time + length + 0.01);
      }
    },
  };
}
