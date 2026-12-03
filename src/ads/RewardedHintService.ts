import type {} from '@playgama/bridge/global';
import { isSavedGameProgress, type SavedGameProgress } from '../progress/SavedGameProgress';

type PlaygamaBridge = typeof globalThis.bridge;
const SAVED_PROGRESS_KEY = 'shift-progress';

interface PendingReward {
  onReward: () => void;
  onFinished: (rewarded: boolean) => void;
}

interface PendingInterstitial {
  onOpened: () => void;
  onFinished: () => void;
}

type RuntimeMode = 'development' | 'playgama' | 'disabled';

class RewardedHintService {
  private mode: RuntimeMode = 'disabled';
  private bridge?: PlaygamaBridge;
  private pendingReward?: PendingReward;
  private pendingInterstitial?: PendingInterstitial;
  private rewardCompleted = false;
  private gameReadyReported = false;
  private savedProgress?: SavedGameProgress;

  async initialize(): Promise<void> {
    if (import.meta.env.DEV && import.meta.env.MODE !== 'playgama') {
      this.mode = 'development';
      return;
    }

    if (import.meta.env.MODE !== 'playgama') return;

    try {
      const bridgeInstance = globalThis.bridge;
      bridgeInstance.engine = 'phaser';
      await bridgeInstance.initialize({
        configFilePath: './playgama-bridge-config.json',
      });
      this.bridge = bridgeInstance;
      bridgeInstance.advertisement.on(
        bridgeInstance.EVENT_NAME.REWARDED_STATE_CHANGED,
        this.handleRewardedState,
      );
      bridgeInstance.advertisement.on(
        bridgeInstance.EVENT_NAME.INTERSTITIAL_STATE_CHANGED,
        this.handleInterstitialState,
      );
      this.mode = 'playgama';
      await this.loadProgress();
    } catch (error) {
      console.error('No se pudo inicializar Playgama Bridge.', error);
    }
  }

  get isAvailable(): boolean {
    if (this.mode === 'development') return true;
    return this.mode === 'playgama' && this.bridge?.advertisement.isRewardedSupported === true;
  }

  get pausesGame(): boolean {
    return this.mode === 'playgama';
  }

  get language(): string | undefined {
    return this.mode === 'playgama' ? this.bridge?.platform.language : undefined;
  }

  get isAudioEnabled(): boolean {
    return this.mode !== 'playgama' || this.bridge?.platform.isAudioEnabled !== false;
  }

  get isPaused(): boolean {
    return this.mode === 'playgama' && this.bridge?.platform.isPaused === true;
  }

  get resumeProgress(): SavedGameProgress | undefined {
    return this.savedProgress;
  }

  onAudioStateChanged(handler: (enabled: boolean) => void): void {
    if (!this.bridge) return;
    this.bridge.platform.on(this.bridge.EVENT_NAME.AUDIO_STATE_CHANGED, handler);
  }

  onPauseStateChanged(handler: (paused: boolean) => void): void {
    if (!this.bridge) return;
    this.bridge.platform.on(this.bridge.EVENT_NAME.PAUSE_STATE_CHANGED, handler);
  }

  saveProgress(progress: SavedGameProgress): void {
    if (this.mode !== 'playgama' || !this.bridge) return;
    this.savedProgress = progress;
    void this.bridge.storage
      .set([SAVED_PROGRESS_KEY], [progress])
      .catch((error: unknown) => console.error('No se pudo guardar el progreso.', error));
  }

  clearProgress(): void {
    this.savedProgress = undefined;
    if (this.mode !== 'playgama' || !this.bridge) return;
    void this.bridge.storage
      .delete([SAVED_PROGRESS_KEY])
      .catch((error: unknown) => console.error('No se pudo borrar el progreso.', error));
  }

  reportGameReady(): void {
    if (this.mode !== 'playgama' || !this.bridge || this.gameReadyReported) return;

    this.gameReadyReported = true;
    void this.bridge.platform
      .sendMessage(this.bridge.PLATFORM_MESSAGE.GAME_READY)
      .catch((error: unknown) => console.error('No se pudo reportar que el juego está listo.', error));
  }

  showRewardedHint(
    onReward: () => void,
    onFinished: (rewarded: boolean) => void,
  ): boolean {
    if (!this.isAvailable || this.pendingReward) return false;

    if (this.mode === 'development') {
      onReward();
      onFinished(true);
      return true;
    }

    if (!this.bridge) return false;

    this.pendingReward = { onReward, onFinished };
    this.rewardCompleted = false;

    try {
      this.bridge.advertisement.showRewarded('hint');
      return true;
    } catch (error) {
      console.error('No se pudo abrir el rewarded ad.', error);
      this.finishReward(false);
      return true;
    }
  }

  showInterstitial(
    placement: string,
    onOpened: () => void,
    onFinished: () => void,
  ): boolean {
    if (
      this.mode !== 'playgama' ||
      !this.bridge?.advertisement.isInterstitialSupported ||
      this.pendingInterstitial
    ) {
      return false;
    }

    this.pendingInterstitial = { onOpened, onFinished };
    try {
      this.bridge.advertisement.showInterstitial(placement);
      return true;
    } catch (error) {
      console.error('No se pudo abrir el interstitial ad.', error);
      this.finishInterstitial();
      return false;
    }
  }

  private readonly handleRewardedState = (state: string): void => {
    const normalizedState = state.toLowerCase();

    if (normalizedState === 'rewarded') {
      this.rewardCompleted = true;
      return;
    }

    if (normalizedState === 'closed') {
      this.finishReward(this.rewardCompleted);
      return;
    }

    if (normalizedState === 'failed') {
      this.finishReward(false);
    }
  };

  private readonly handleInterstitialState = (state: string): void => {
    const normalizedState = state.toLowerCase();

    if (normalizedState === 'opened') {
      this.pendingInterstitial?.onOpened();
      return;
    }

    if (normalizedState === 'closed' || normalizedState === 'failed') {
      this.finishInterstitial();
    }
  };

  private finishInterstitial(): void {
    const pending = this.pendingInterstitial;
    this.pendingInterstitial = undefined;
    pending?.onFinished();
  }

  private async loadProgress(): Promise<void> {
    if (!this.bridge) return;
    try {
      const result = await this.bridge.storage.get([SAVED_PROGRESS_KEY]);
      const storedProgress = Array.isArray(result)
        ? result[0]
        : (result as Record<string, unknown> | null)?.[SAVED_PROGRESS_KEY];
      this.savedProgress = isSavedGameProgress(storedProgress) ? storedProgress : undefined;
    } catch (error) {
      console.error('No se pudo cargar el progreso.', error);
    }
  }

  private finishReward(rewarded: boolean): void {
    const pending = this.pendingReward;
    this.pendingReward = undefined;
    this.rewardCompleted = false;
    if (!pending) return;

    if (rewarded) pending.onReward();
    pending.onFinished(rewarded);
  }
}

export const rewardedHintService = new RewardedHintService();
