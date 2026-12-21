export class AudioController {
  private audio: HTMLAudioElement | null = null;
  private playing = false;

  private ensureAudio(): HTMLAudioElement {
    if (!this.audio) {
      const baseUrl = import.meta.env.BASE_URL || '/';
      const src = `${baseUrl.replace(/\/?$/, '/')}media/bg-music.mp3`;
      const el = new Audio(src);
      el.preload = 'none';
      el.loop = true;
      this.audio = el;
    }
    return this.audio;
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  async toggle(): Promise<boolean> {
    if (this.playing) {
      this.pause();
      return false;
    }
    return this.play();
  }

  async play(): Promise<boolean> {
    const audio = this.ensureAudio();
    try {
      await audio.play();
      this.playing = true;
      return true;
    } catch {
      this.playing = false;
      return false;
    }
  }

  pause(): void {
    if (this.audio) {
      this.audio.pause();
    }
    this.playing = false;
  }

  destroy(): void {
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
      this.audio = null;
    }
    this.playing = false;
  }
}
