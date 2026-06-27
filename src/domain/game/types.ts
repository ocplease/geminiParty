export type OptionId = 'A' | 'B';

export type QuestionOption = {
  id: OptionId;
  label: string;
  imageUri?: string;
};

export type Question = {
  id: string;
  prompt: string;
  options: [QuestionOption, QuestionOption];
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

export type GameRound =
  | { type: 'quiz'; questionId: string }
  | { type: 'exactFaces'; roundId: string; targetFaceCount: number };

export type ScoreBubble = {
  faceBox: FaceBox;
  label: '+100' | '0';
  playerId: string | null;
};

export type ScoreMap = Record<string, number>;

export type RecognitionReason = 'matched' | 'unknown_face' | 'low_quality' | 'duplicate_player' | 'outside_zone';

export type LockInRecognition = {
  playerId: string | null;
  optionId: OptionId | null;
  similarity: number;
  faceBox: FaceBox;
  reason?: RecognitionReason;
};

export type EnrolledPlayer = {
  id: string;
  displayName: string;
  descriptor: Float32Array;
  cropUrl: string;
};
