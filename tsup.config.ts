import { defineConfig } from 'tsup'

export default defineConfig({
  entry: [
    'src/index.ts',
    'src/vite.ts',
    'src/webpack.ts',
    'src/rollup.ts',
    'src/esbuild.ts',
  ],
  format: ['cjs', 'esm'],
  target: 'node14',
  clean: true,
  dts: true,
  splitting: false,
  treeshake: true,
  minify: false,
  external: [
    'vite',
    'webpack',
    'rollup',
    'esbuild',
  ],
})
