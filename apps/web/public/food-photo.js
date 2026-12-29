/* global importScripts, Vision */
// Development only: food photo suggestions (docs/plans/nutrition-four-phases.md, phase 3). The page starts this after opt-in.
// MediaPipe sends usage metrics to Google by default. This worker only lets it read files from our own site.
const ownFetch = self.fetch.bind(self);
self.fetch = (input, init) => {
  const request = new Request(input, init);
  const own = new URL(request.url).origin === self.location.origin && request.method === 'GET';
  return own ? ownFetch(request) : Promise.reject(new TypeError('Blocked: photo suggestions stay on this device'));
};

let classifier;
self.onmessage = async ({ data }) => {
  try {
    if (data.init) {
      // Checked before the 21 MB model download, because the engine cannot start without these.
      if (typeof OffscreenCanvas === 'undefined' || typeof WebAssembly === 'undefined') {
        self.postMessage({ unsupported: true });
        return;
      }
      const base = '/form-engine-1.3.0';
      const response = await self.fetch('/nutrition-lab/food.tflite');
      if (!response.ok) throw new Error('Model unavailable');
      const model = new Uint8Array(await response.arrayBuffer());
      importScripts(base + '/vision_bundle.js');
      const files = await Vision.FilesetResolver.forVisionTasks(base);
      classifier = await Vision.ImageClassifier.createFromOptions(files, {
        baseOptions: { modelAssetBuffer: model, delegate: 'CPU' },
        runningMode: 'IMAGE',
        displayNamesLocale: 'en',
        // photoSuggestions (src/lib/food-entry.ts) picks from these.
        maxResults: 10,
        canvas: new OffscreenCanvas(1, 1),
      });
      self.postMessage({ ready: true });
    } else {
      const categories = classifier.classify(data.image).classifications[0]?.categories ?? [];
      self.postMessage({ results: categories.map((c) => ({ label: c.displayName || c.categoryName, score: c.score })) });
    }
  } catch {
    self.postMessage({ failed: true });
  } finally {
    data.image?.close();
  }
};
