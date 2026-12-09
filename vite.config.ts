import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    open: false,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          rapier: ['@dimforge/rapier3d-compat'],
          tweakpane: ['tweakpane'],
        },
      },
    },
  },
  optimizeDeps: {
    // Discover lazy gameplay dependencies before the first click in development.
    include: [
      'three', 'tweakpane', 'three/addons/environments/RoomEnvironment.js',
      'three/addons/geometries/RoundedBoxGeometry.js', 'three/addons/shaders/FXAAShader.js',
      ...['EffectComposer', 'RenderPass', 'SSAOPass', 'UnrealBloomPass', 'OutputPass', 'ShaderPass']
        .map(name => `three/addons/postprocessing/${name}.js`),
    ],
    exclude: ['@dimforge/rapier3d-compat'],
  },
});
