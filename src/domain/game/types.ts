export type OptionId = 'A' | 'B';

export type Question = {
  id: string;
  prompt: string;
  options: Array<{
    id: OptionId;
    label: string;
  }>;
  correctOptionId: OptionId;
};

export type AnswerZone = {
  optionId: OptionId;
  rect: { x: number; y: number; width: number; height: number };
};

export type FaceBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type LockInRecognition = {
  playerId: string | null;
  optionId: OptionId | null;
  similarity: number;
  faceBox: FaceBox;
  reason?: 'matched' | 'unknown_face' | 'low_quality' | 'duplicate_player' | 'outside_zone';
};

export type ScoreMap = Record<string, number>;
