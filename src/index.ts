import Phaser from 'phaser';
import { AudioManager } from './audio/AudioManager';
import BootloaderScene from './scenes/BootloaderScene';
import GameScene from './scenes/GameScene';
import MorseVictoryScene from './scenes/MorseVictoryScene';
import StartScene from './scenes/StartScene';
import { morseInput } from './input/MorseInputComponent';
import { getShiftSide } from './input/ShiftKey';
import { rewardedHintService } from './ads/RewardedHintService';
import { setInitialLanguage } from './i18n/i18n';

window.addEventListener('keydown', morseInput.handleKeyDown, true);
window.addEventListener('keyup', morseInput.handleKeyUp, true);
window.addEventListener('blur', morseInput.resetOnBlur);
window.addEventListener('keydown', (event) => {
  if (event.code === 'Tab' && !event.shiftKey) event.preventDefault();
}, true);

async function startGame(): Promise<void> {
  if (import.meta.env.DEV || import.meta.env.MODE === 'playgama') {
    await rewardedHintService.initialize();
  }
  if (import.meta.env.MODE === 'playgama') {
    setInitialLanguage(rewardedHintService.language);
  }
  AudioManager.setPlatformAudioEnabled(rewardedHintService.isAudioEnabled);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: 1280,
    height: 720,
    backgroundColor: '#ffffff',
    antialias: true,
    antialiasGL: true,
    pixelArt: false,
    roundPixels: false,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootloaderScene, StartScene, GameScene, MorseVictoryScene],
  });

  const platformPausedScenes = new Set<string>();
  const audioPauseReasons = new Set<string>();
  const syncAudioPause = (): void => {
    if (audioPauseReasons.size > 0) {
      game.sound.pauseAll();
    } else {
      game.sound.resumeAll();
    }
  };
  const handlePlatformPause = (paused: boolean): void => {
    if (paused) audioPauseReasons.add('platform');
    else audioPauseReasons.delete('platform');
    syncAudioPause();

    if (paused) {
      game.scene.getScenes(true).forEach((scene) => {
        const key = scene.scene.key;
        if (scene.scene.isPaused()) return;
        game.scene.pause(key);
        platformPausedScenes.add(key);
      });
      return;
    }

    platformPausedScenes.forEach((key) => game.scene.resume(key));
    platformPausedScenes.clear();
  };
  const handleVisibilityChange = (): void => {
    if (document.hidden) audioPauseReasons.add('document');
    else audioPauseReasons.delete('document');
    syncAudioPause();
  };

  rewardedHintService.onAudioStateChanged((enabled) => {
    AudioManager.setPlatformAudioEnabled(enabled);
  });
  rewardedHintService.onPauseStateChanged(handlePlatformPause);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  handleVisibilityChange();
  if (rewardedHintService.isPaused) handlePlatformPause(true);

  window.addEventListener('keydown', (event) => {
    if (event.repeat || !getShiftSide(event)) return;
    AudioManager.playOnGame(game, 'shift-key');
  }, true);

  window.addEventListener('keydown', (event) => {
    if ((event.code !== 'Enter' && event.code !== 'NumpadEnter') || event.repeat) return;
    AudioManager.playOnGame(game, 'enter');
  }, true);
}

void startGame();
