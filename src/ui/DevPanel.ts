import { Pane } from 'tweakpane';
import { Config } from '../core/Config';

// Live-tuning panel for the physics knobs that matter most. Hidden by
// default; press G to toggle. Changes call back into the scene so values
// take effect immediately without a level reload.
export class DevPanel {
  private pane: Pane;
  private container: HTMLDivElement;

  constructor(opts: {
    onMarbleChange: () => void;
    onTiltChange: (roll: number, pitch: number) => void;
  }) {
    this.container = document.createElement('div');
    this.container.style.cssText = [
      'position:fixed', 'top:18px', 'right:18px',
      'z-index:20', 'display:none',
      'font-family:system-ui,-apple-system,Segoe UI,sans-serif',
    ].join(';');
    document.body.appendChild(this.container);

    this.pane = new Pane({ container: this.container, title: 'Tilt World — Dev' });
    const p = this.pane as unknown as TweakpaneFolder;

    const marble = p.addFolder({ title: 'Marble', expanded: true });
    marble.addBinding(Config.marble, 'mass', { min: 0.2, max: 4.0, step: 0.05 })
      .on('change', () => opts.onMarbleChange());
    marble.addBinding(Config.marble, 'friction', { min: 0, max: 1.5, step: 0.01 })
      .on('change', () => opts.onMarbleChange());
    marble.addBinding(Config.marble, 'restitution', { min: 0, max: 1, step: 0.01 })
      .on('change', () => opts.onMarbleChange());
    marble.addBinding(Config.marble, 'linearDamping', { min: 0, max: 2, step: 0.01 })
      .on('change', () => opts.onMarbleChange());
    marble.addBinding(Config.marble, 'angularDamping', { min: 0, max: 2, step: 0.01 })
      .on('change', () => opts.onMarbleChange());

    const tilt = p.addFolder({ title: 'Tilt', expanded: true });
    const tiltState = {
      maxDegrees: (Config.island.maxTiltRadians * 180) / Math.PI,
      smoothing: Config.island.tiltSmoothing,
    };
    tilt.addBinding(tiltState, 'maxDegrees', { min: 5, max: 60, step: 0.5, label: 'max deg' })
      .on('change', (e) => {
        const v = e.value as number;
        Config.island.maxTiltRadians = (v * Math.PI) / 180;
        opts.onTiltChange(Config.island.maxTiltRadians, Config.island.maxTiltRadians);
      });
    tilt.addBinding(tiltState, 'smoothing', { min: 0.000001, max: 0.5, step: 0.00001, label: 'smoothing' })
      .on('change', (e) => { Config.island.tiltSmoothing = e.value as number; });

    const physics = p.addFolder({ title: 'Physics', expanded: false });
    const gState = { gravityY: Config.physics.gravity.y };
    physics.addBinding(gState, 'gravityY', { min: -30, max: -1, step: 0.1, label: 'gravity y' })
      .on('change', (e) => { Config.physics.gravity.y = e.value as number; });

    const impact = p.addFolder({ title: 'Impact', expanded: false });
    impact.addBinding(Config.impact, 'shakePerForce', { min: 0, max: 0.02, step: 0.0001 });
    impact.addBinding(Config.impact, 'shakeMax', { min: 0, max: 0.5, step: 0.005 });
    impact.addBinding(Config.impact, 'flashThreshold', { min: 0, max: 30, step: 0.5 });
  }

  toggle(): void {
    const visible = this.container.style.display !== 'none';
    this.container.style.display = visible ? 'none' : 'block';
  }
}

// Tweakpane v4 ships incomplete TS types for FolderApi at the Pane root;
// declare just what we use locally so the rest of the code stays strict.
interface ChangeEvent<T> { value: T }
interface BindingApi {
  on(event: 'change', cb: (ev: ChangeEvent<unknown>) => void): BindingApi;
}
interface TweakpaneFolder {
  addFolder(opts: { title: string; expanded?: boolean }): TweakpaneFolder;
  addBinding(target: object, key: string, opts?: object): BindingApi;
}
