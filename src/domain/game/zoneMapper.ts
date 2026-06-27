import type { AnswerZone, FaceBox, OptionId } from './types.js';

export const TWO_OPTION_ZONES: AnswerZone[] = [
  { optionId: 'A', rect: { x: 0, y: 0, width: 0.48, height: 1 } },
  { optionId: 'B', rect: { x: 0.52, y: 0, width: 0.48, height: 1 } },
];

function pointInRect(point: { x: number; y: number }, rect: AnswerZone['rect']): boolean {
  return point.x >= rect.x
    && point.x <= rect.x + rect.width
    && point.y >= rect.y
    && point.y <= rect.y + rect.height;
}

export function optionForFace(face: FaceBox, zones: AnswerZone[]): OptionId | null {
  const center = { x: face.x + face.width / 2, y: face.y + face.height / 2 };
  return zones.find((z) => pointInRect(center, z.rect))?.optionId ?? null;
}

export function countFacesByOption(faces: FaceBox[], zones: AnswerZone[]): Record<OptionId, number> {
  return faces.reduce<Record<OptionId, number>>(
    (counts, face) => {
      const opt = optionForFace(face, zones);
      if (opt) counts[opt] += 1;
      return counts;
    },
    { A: 0, B: 0 },
  );
}
