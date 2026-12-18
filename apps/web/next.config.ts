import {copyFileSync, mkdirSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {createRequire} from 'node:module';

// Ship the recorded worker's executable assets from the lockfile, on our own origin.
const resolveAsset = createRequire(join(process.cwd(), 'package.json')).resolve;
const engine = join(process.cwd(), 'public', 'form-engine-1.3.0');
mkdirSync(engine,{recursive:true});
const bundle = resolveAsset('@mediapipe/tasks-vision/vision_bundle.js');
for(const file of ['vision_bundle.js','vision_wasm_internal.js','vision_wasm_internal.wasm','vision_wasm_module_internal.js','vision_wasm_module_internal.wasm']){
  copyFileSync(resolveAsset('@mediapipe/tasks-vision/'+file),join(engine,file));
}
for(const file of ['LICENSE','NOTICE']) copyFileSync(join(dirname(bundle),file),join(engine,file));

import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  /* config options here */
  transpilePackages: ['@fitsphere/core', '@fitsphere/db', '@fitsphere/ui'],
  // Library tiles show a lesson's YouTube frame.
  images: { remotePatterns: [new URL('https://i.ytimg.com/vi/**')] },
  cacheComponents: true,
  partialPrefetching: true,
  // No other site may show our pages in a frame, so nobody can trick a click on delete or refund.
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Readable production stack traces: the build uploads source maps to Sentry, then removes the browser copies.
// Without SENTRY_AUTH_TOKEN (local and CI builds) nothing is uploaded and the build carries on.
export default withSentryConfig(nextConfig, {
  org: "fitsphere-wr",
  project: "fitsphere-web",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.SENTRY_AUTH_TOKEN,
  telemetry: false,
  // Errors only: tracing and replay are off (lib/sentry-options.ts), so their code need not ship to every page.
  bundleSizeOptimizations: {
    excludeDebugStatements: true,
    excludeTracing: true,
    excludeReplayIframe: true,
    excludeReplayShadowDom: true,
    excludeReplayWorker: true,
  },
});
