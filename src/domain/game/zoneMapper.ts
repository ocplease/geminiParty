import type { AnswerZone, FaceBox, OptionId } from './types.js';

function pointInRect(point: { x: number; y: number }, rect: AnswerZone['rect']) {
  return point.x >= rect.x
    && point.x <= rect.x + rect.width
    && point.y >= rect.y
    && point.y <= rect.y + rect.height;
}

export function optionForFace(face: FaceBox, zones: AnswerZone[]): OptionId | null {
  const center = {
    x: face.x + face.width / 2,
    y: face.y + face.height / 2,
  };
  return zones.find((zone) => pointInRect(center, zone.rect))?.optionId ?? null;
}

export function countFacesByOption(faces: FaceBox[], zones: AnswerZone[]): Record<OptionId, number> {
  return faces.reduce<Record<OptionId, number>>((counts, face) => {
    const optionId = optionForFace(face, zones);
    if (optionId) {
      counts[optionId] += 1;
    }
    return counts;
  }, { A: 0, B: 0 });
}
