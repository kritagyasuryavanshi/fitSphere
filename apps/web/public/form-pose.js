/* global importScripts, Vision */
// Classic worker for the pinned MediaPipe WASM loader. Only one frame in flight.
let marker;
self.onmessage = async ({ data }) => {
  try {
    if (data.init) {
      const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0';
      importScripts(base + '/vision_bundle.js');
      const files = await Vision.FilesetResolver.forVisionTasks(base + '/wasm');
      const make = (delegate) =>
        Vision.PoseLandmarker.createFromOptions(files, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
            delegate,
          },
          runningMode: 'VIDEO',
          numPoses: 1,
          canvas: new OffscreenCanvas(1, 1),
        });
      marker = await make('GPU').catch(() => make('CPU'));
      self.postMessage({ ready: true });
    } else {
      const pose = marker.detectForVideo(data.image, data.ms).landmarks[0] ?? null;
      self.postMessage({ pose });
    }
  } catch {
    self.postMessage({ failed: true });
  } finally {
    data.image?.close();
  }
};
