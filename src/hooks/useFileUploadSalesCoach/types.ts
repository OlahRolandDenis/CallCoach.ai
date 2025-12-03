export enum RecordingState {
  IDLE = 'IDLE',
  RECORDING = 'RECORDING',
  DONE = 'DONE',
}

export interface TranscriptSegment {
  speaker: string;
  text: string;
  emotion?: string;
  sentiment?: string;
  start: number;
  end: number;
}

export interface FakeAnalysis {
  segments: TranscriptSegment[];
  overallAnalysis: string;
}

