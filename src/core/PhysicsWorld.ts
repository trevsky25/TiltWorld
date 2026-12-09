import RAPIER from '@dimforge/rapier3d-compat';
import { Config } from './Config';

export interface StepHooks {
  beforeStep?: () => void;
  afterStep?: (eventQueue: RAPIER.EventQueue) => boolean | void;
}

export class PhysicsWorld {
  world!: RAPIER.World;
  eventQueue!: RAPIER.EventQueue;
  readonly fixedTimestep = Config.physics.fixedTimestep;
  private accumulator = 0;

  static async create(): Promise<PhysicsWorld> {
    await RAPIER.init();
    const pw = new PhysicsWorld();
    const g = Config.physics.gravity;
    pw.world = new RAPIER.World({ x: g.x, y: g.y, z: g.z });
    pw.world.timestep = pw.fixedTimestep;
    pw.eventQueue = new RAPIER.EventQueue(true);
    return pw;
  }

  reset(): void { this.accumulator = 0; }

  // Returns interpolation alpha for render between the previous and the
  // most-recent fixed step. The eventQueue is passed into afterStep so
  // callers can drain contact events from the same step.
  step(dt: number, hooks: StepHooks = {}): number {
    this.accumulator = Math.min(this.accumulator + dt, this.fixedTimestep * Config.physics.maxSubSteps);
    this.world.gravity = Config.physics.gravity;
    let steps = 0;
    while (this.accumulator + 1e-10 >= this.fixedTimestep && steps < Config.physics.maxSubSteps) {
      hooks.beforeStep?.();
      this.world.step(this.eventQueue);
      if (hooks.afterStep?.(this.eventQueue) === false) { this.accumulator = 0; return 1; }
      this.accumulator = Math.max(0, this.accumulator - this.fixedTimestep);
      steps += 1;
    }
    return this.accumulator / this.fixedTimestep;
  }
}

export { RAPIER };
