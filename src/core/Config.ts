// All tunable constants in one place. Most are mutable so the dev panel can
// drive live changes; a few structural ones (size, sky color) stay readonly.
export const Config = {
  physics: {
    gravity: { x: 0, y: -9.81, z: 0 },
    fixedTimestep: 1 / 60,     // fixed simulation rate, independent of rendering
    maxSubSteps: 6,            // a bit more headroom at higher tick rate
  },
  marble: {
    radius: 0.3,
    mass: 1.3,                 // a bit heavier so it carries momentum
    friction: 0.45,
    restitution: 0.18,
    linearDamping: 0.18,
    angularDamping: 0.08,      // lower → marble keeps rolling more naturally
    stickyLinearDamping: 1.85,
    stickyAngularDamping: 1.6,
    iceDamping: 0.025,
    startPosition: { x: -3, y: 0.8, z: 0 },
    fallY: -8,
  },
  island: {
    size: { x: 10, y: 0.5, z: 10 },
    friction: 0.6,
    restitution: 0.1,
    maxTiltRadians: Math.PI / 6,
    tiltSmoothing: 0.0001,
    maxAcceleration: 1.95, // radians per second squared
    maxAngularSpeed: 0.9,
  },
  input: {
    deadZoneDegrees: 1,
    fullTiltDegrees: 30,
    sensorWaitMs: 1800,
  },
  camera: {
    heading: Math.PI / 8,
    elevation: Math.PI / 4.5,
    framing: 1.25,
    lookAt: { x: 0, y: 0, z: 0 },
    fov: 37,
    near: 0.1,
    far: 200,
  },
  renderer: {
    clearColor: 0x0a0a14,
    shadowMapSize: 2048,
  },
  ghost: {
    maxSavedSamples: 1200,
  },
  impact: {
    // Camera shake & flash sprite calibration, applied to per-step impact
    // magnitudes from Rapier contact-force events.
    shakePerForce: 0.00015,
    shakeMax: 0.045,
    flashThreshold: 120.0,     // only the heaviest impacts spawn a flash
    flashScale: 0.07,
  },
};
