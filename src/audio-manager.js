export class AudioManager {
  constructor(layers) {
    this.layers = [...layers].sort((a, b) => a.depth - b.depth);
    this.gains = new Map(); // one player per file
    this.depth = 0;
  }

  async preload(onLoad) {
    this.context = new AudioContext(); // stays silent until resumed
    const tracks = new Set(this.layers.map((l) => l.track));
    await Promise.all(
      [...tracks].map(async (track) => {
        await this.load(track);
        onLoad();
      }),
    );
  }

  // Must be called from a click, or the browser blocks sound
  start() {
    this.context.resume();
    this.started = true;
    this.play(this.layerFor(this.depth));
  }

  async load(name) {
    if (this.gains.has(name)) return;
    const gain = this.context.createGain();
    gain.gain.value = 0;
    gain.connect(this.context.destination);
    this.gains.set(name, gain);
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}audio/${name}`);
      const source = this.context.createBufferSource();
      source.buffer = await this.context.decodeAudioData(
        await response.arrayBuffer(),
      );
      source.loop = true;
      source.connect(gain);
      source.start();
    } catch (error) {
      console.warn(`Could not load ${name}`, error);
    }
  }

  layerFor(depth) {
    return this.layers.findLast((l) => l.depth <= depth);
  }

  setDepth(depth) {
    if (depth === this.depth) return;
    this.depth = depth;
    // Wait briefly so rapid zooming doesn't keep switching tracks
    clearTimeout(this.pending);
    this.pending = setTimeout(() => this.play(this.layerFor(depth)), 400);
  }

  play(layer) {
    if (!this.started || layer?.track === this.track) return;
    this.track = layer?.track;
    const now = this.context.currentTime;
    let wait = 0;
    for (const other of this.layers) {
      if (other.track === this.track) continue;
      const seconds = other.fadeOut / 1000;
      if (this.gains.get(other.track).gain.value > 0.01)
        wait = Math.max(wait, seconds);
      this.fade(other.track, 0, now, seconds);
    }
    if (layer)
      this.fade(layer.track, layer.volume, now + wait, layer.fadeIn / 1000);
  }

  fade(name, value, start, seconds) {
    const param = this.gains.get(name).gain;
    const now = this.context.currentTime;
    const from = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(from, now);
    param.setValueAtTime(from, start);
    param.linearRampToValueAtTime(value, start + seconds);
  }
}
