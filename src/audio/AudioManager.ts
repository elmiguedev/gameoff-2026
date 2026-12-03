import Phaser from 'phaser';

export class AudioManager {
  private static readonly CLICK_SOUND = 'click';
  private static backgroundMusic?: Phaser.Sound.BaseSound;
  private static readonly attachedScenes = new WeakSet<Phaser.Scene>();
  private static readonly soundManagers = new Set<Phaser.Sound.BaseSoundManager>();
  private static muted = false;
  private static platformAudioEnabled = true;
  private static readonly muteListeners = new Set<(muted: boolean) => void>();

  static attach(scene: Phaser.Scene): void {
    if (this.attachedScenes.has(scene)) return;

    this.attachedScenes.add(scene);
    this.soundManagers.add(scene.sound);
    const handlePointerDown = (): void => this.play(scene, this.CLICK_SOUND);
    scene.input.on('pointerdown', handlePointerDown);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.input.off('pointerdown', handlePointerDown);
      this.attachedScenes.delete(scene);
    });
  }

  static play(scene: Phaser.Scene, key: string): void {
    if (scene.cache.audio.exists(key)) scene.sound.play(key);
  }

  static playOnGame(game: Phaser.Game, key: string): void {
    this.soundManagers.add(game.sound);
    if (game.cache.audio.exists(key)) game.sound.play(key);
  }

  static toggleMute(scene: Phaser.Scene): void {
    this.setMuted(scene, !this.muted);
  }

  static setMuted(scene: Phaser.Scene, muted: boolean): void {
    this.muted = muted;
    this.soundManagers.add(scene.sound);
    this.syncMuteState();
  }

  static setPlatformAudioEnabled(enabled: boolean): void {
    this.platformAudioEnabled = enabled;
    this.syncMuteState();
  }

  static isMuted(_scene?: Phaser.Scene): boolean {
    return this.muted || !this.platformAudioEnabled;
  }

  static onMuteChange(listener: (muted: boolean) => void): () => void {
    this.muteListeners.add(listener);
    return () => this.muteListeners.delete(listener);
  }

  static startBackgroundMusic(scene: Phaser.Scene): void {
    this.soundManagers.add(scene.sound);
    scene.sound.mute = this.isMuted();
    if (!this.backgroundMusic) {
      this.backgroundMusic = scene.sound.add('background-music', {
        loop: true,
        volume: 0.25,
      });
    }
    if (!this.backgroundMusic.isPlaying) this.backgroundMusic.play();
  }

  static stopBackgroundMusic(): void {
    this.backgroundMusic?.stop();
  }

  static resumeBackgroundMusic(): void {
    if (this.backgroundMusic && !this.backgroundMusic.isPlaying) {
      this.backgroundMusic.play();
    }
  }

  private static syncMuteState(): void {
    const muted = this.isMuted();
    this.soundManagers.forEach((manager) => {
      manager.mute = muted;
    });
    this.muteListeners.forEach((listener) => listener(muted));
  }
}
