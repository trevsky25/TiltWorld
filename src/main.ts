import { Game } from './core/Game';

const container = document.getElementById('app');
if (!container) throw new Error('Missing #app container');

Game.start(container).catch((err) => {
  console.error('Tilt World failed to start:', err);
});
