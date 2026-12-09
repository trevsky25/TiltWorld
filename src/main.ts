import '@fontsource/archivo-black/latin-400.css';
import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import './ui/game.css';
import './ui/menu.css';
import { campaign } from './levels/campaign';
import { MainMenu } from './ui/MainMenu';
import { Settings } from './core/Settings';
import { Progress } from './core/Progress';
import { InputController } from './core/InputController';
import { AudioManager } from './core/AudioManager';
import type { Game } from './core/Game';

const container = document.querySelector<HTMLElement>('#app')!;
const settings = new Settings();
const progress = new Progress();
// A best time on a former finale earns access to its newly added successor.
const frontier = progress.unlockedIndex;
if (frontier < campaign.length - 1 && progress.bestTime(frontier) !== null) {
  progress.unlock(frontier + 1);
  if (progress.lastPlayedIndex === frontier) progress.setLastPlayed(frontier + 1);
}
const audio = new AudioManager();
audio.setOutput(settings.data.audioMuted, settings.data.volume);
settings.onChange((s) => audio.setOutput(s.audioMuted, s.volume));
const input = new InputController();
function syncInput() {
  input.setMode(settings.data.inputMode);
  input.setSensitivity(settings.data.tiltSensitivity);
}
syncInput();
settings.onChange(syncInput);
let game: Game | undefined;
const previewAudio = async () => {
  await audio.ensureStarted();
  audio.playCollect();
};
const menu = new MainMenu(container, progress, settings, previewAudio, async (index) => {
  menu.busy(true);
  menu.status('Preparing the island…');
  try {
    const motionPermission = input.enableOrientation();
    void audio.ensureStarted().catch(() => {});
    if (!game) {
      const { Game } = await import('./core/Game');
      game = await Game.start(container, settings, progress, audio, input, (page) => menu.show(page));
    }
    await motionPermission;
    game.startLevel(index);
    menu.hide();
  } catch (error) {
    console.error('Tilt World could not start the course', error);
    menu.show();
    menu.status('The 3D course could not start. Enable WebGL in your browser and try again.');
  } finally {
    menu.busy(false);
  }
});
