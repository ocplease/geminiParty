import type { FaceBox } from './types';

export const BUBBLE_WIDTH = 104;
export const BUBBLE_HEIGHT = 58;
export const BUBBLE_GAP = 10;

export type ContainerSize = { width: number; height: number };

export function revealBubblePosition(
  faceBox: FaceBox,
  container: ContainerSize,
): { left: number; top: number } {
  const centerX = (faceBox.x + faceBox.width / 2) * container.width;
  const topY = faceBox.y * container.height;
  return {
    left: clamp(centerX - BUBBLE_WIDTH / 2, container.width - BUBBLE_WIDTH),
    top: clamp(topY - BUBBLE_GAP - BUBBLE_HEIGHT, container.height - BUBBLE_HEIGHT),
  };
}

function clamp(value: number, maximum: number): number {
  return Math.min(Math.max(value, 0), Math.max(maximum, 0));
}
