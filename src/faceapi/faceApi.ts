import * as faceapi from '@vladmandic/face-api';
import type {
  AnswerZone,
  EnrolledPlayer,
  FaceBox,
  LockInRecognition,
  OptionId,
} from '../domain/game/types';

const MODEL_URL = '/models';
const DETECTOR_OPTIONS = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
const RECOGNITION_THRESHOLD = 0.5;
const CROP_SIZE = 224;

let modelsPromise: Promise<void> | null = null;

export function ensureModelsLoaded(): Promise<void> {
  if (!modelsPromise) {
    modelsPromise = (async () => {
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      ]);
    })().catch((err) => {
      modelsPromise = null;
      throw err;
    });
  }
  return modelsPromise;
}

function boxToNormalized(box: faceapi.Box, width: number, height: number): FaceBox {
  return {
    x: box.x / width,
    y: box.y / height,
    width: box.width / width,
    height: box.height / height,
  };
}

function optionForFaceBox(faceBox: FaceBox, zones: AnswerZone[]): OptionId | null {
  const cx = faceBox.x + faceBox.width / 2;
  const cy = faceBox.y + faceBox.height / 2;
  return zones.find((z) => (
    cx >= z.rect.x
    && cx <= z.rect.x + z.rect.width
    && cy >= z.rect.y
    && cy <= z.rect.y + z.rect.height
  ))?.optionId ?? null;
}

function matchDescriptor(
  descriptor: Float32Array,
  enrolledPlayers: EnrolledPlayer[],
): { player: EnrolledPlayer; similarity: number } | null {
  let best: { player: EnrolledPlayer; similarity: number } | null = null;
  for (const player of enrolledPlayers) {
    const distance = faceapi.euclideanDistance(descriptor, player.descriptor);
    if (distance >= RECOGNITION_THRESHOLD) continue;
    const similarity = 1 - distance;
    if (!best || similarity > best.similarity) {
      best = { player, similarity };
    }
  }
  return best;
}

export async function detectFacesLive(video: HTMLVideoElement): Promise<FaceBox[]> {
  if (video.readyState < 2 || video.videoWidth === 0) return [];
  const detections = await faceapi.detectAllFaces(video, DETECTOR_OPTIONS);
  return detections.map((d) => boxToNormalized(d.box, video.videoWidth, video.videoHeight));
}

export type SnapshotRecognitionResult = {
  detections: FaceBox[];
  recognitions: LockInRecognition[];
};

export async function detectAndRecognize(
  input: HTMLVideoElement | HTMLCanvasElement,
  enrolledPlayers: EnrolledPlayer[],
  zones: AnswerZone[],
): Promise<SnapshotRecognitionResult> {
  const width = input instanceof HTMLVideoElement ? input.videoWidth : input.width;
  const height = input instanceof HTMLVideoElement ? input.videoHeight : input.height;
  if (!width || !height) return { detections: [], recognitions: [] };

  const results = await faceapi
    .detectAllFaces(input, DETECTOR_OPTIONS)
    .withFaceLandmarks()
    .withFaceDescriptors();

  const detections = results.map((r) => boxToNormalized(r.detection.box, width, height));
  const recognitions: LockInRecognition[] = results.map((r) => {
    const faceBox = boxToNormalized(r.detection.box, width, height);
    const match = matchDescriptor(r.descriptor, enrolledPlayers);
    if (!match) {
      return { playerId: null, optionId: null, similarity: 0, faceBox, reason: 'unknown_face' };
    }
    const optionId = optionForFaceBox(faceBox, zones);
    return {
      playerId: match.player.id,
      optionId,
      similarity: match.similarity,
      faceBox,
      reason: optionId ? 'matched' : 'outside_zone',
    };
  });
  return { detections, recognitions };
}

export type EnrollmentCandidate = {
  faceBox: FaceBox;
  descriptor: Float32Array;
  cropUrl: string;
};

export async function detectEnrollmentCandidates(
  canvas: HTMLCanvasElement,
): Promise<EnrollmentCandidate[]> {
  const results = await faceapi
    .detectAllFaces(canvas, DETECTOR_OPTIONS)
    .withFaceLandmarks()
    .withFaceDescriptors();
  const { width, height } = canvas;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];
  return results.map((r) => {
    const faceBox = boxToNormalized(r.detection.box, width, height);
    const cropUrl = cropFaceToDataUrl(ctx, r.detection.box);
    return { faceBox, descriptor: r.descriptor, cropUrl };
  });
}

function cropFaceToDataUrl(ctx: CanvasRenderingContext2D, box: faceapi.Box): string {
  const pad = Math.max(box.width, box.height) * 0.25;
  const sx = Math.max(0, box.x - pad);
  const sy = Math.max(0, box.y - pad);
  const sw = Math.min(ctx.canvas.width - sx, box.width + pad * 2);
  const sh = Math.min(ctx.canvas.height - sy, box.height + pad * 2);
  const out = document.createElement('canvas');
  out.width = CROP_SIZE;
  out.height = CROP_SIZE;
  const outCtx = out.getContext('2d');
  if (!outCtx) return '';
  outCtx.drawImage(ctx.canvas, sx, sy, sw, sh, 0, 0, CROP_SIZE, CROP_SIZE);
  return out.toDataURL('image/jpeg', 0.85);
}
