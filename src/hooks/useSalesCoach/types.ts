export enum RecordingState {
  IDLE = 'IDLE',
  RECORDING = 'RECORDING',
  DONE = 'DONE',
}

export interface AzureSpeakerSegment {
  speakerId: string;
  text: string;
  start: number;
  end: number;
}

export interface CombinedSegment {
  speaker: string;
  text: string;
  emotion?: string;
  sentiment?: string;
  start: number;
  end: number;
}

