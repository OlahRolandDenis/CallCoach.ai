import { useState, useRef, useCallback } from 'react';
import type { RecordingState, TranscriptSegment, FakeAnalysis } from './types';
import { formatDuration, generateSentimentGraph } from './helpers';

export const useFileUploadSalesCoach = () => {
  const [recordingState, setRecordingState] = useState<RecordingState>(RecordingState.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [currentFile, setCurrentFile] = useState<File | null>(null);

  const transcriptSegmentsRef = useRef<TranscriptSegment[]>([]);

  // Cleanup helper
  const cleanup = useCallback(() => {
    setCurrentFile(null);
    transcriptSegmentsRef.current = [];
  }, []);

  // Simulate fake processing
  const uploadAndAnalyzeFile = async (file: File) => {
    setRecordingState(RecordingState.RECORDING);
    setError(null);
    setUploadProgress(0);
    setCurrentFile(file);
    transcriptSegmentsRef.current = [];

    try {
      // Fake progress increments
      for (let progress = 10; progress <= 80; progress += 10) {
        await new Promise((res) => setTimeout(res, 200));
        setUploadProgress(progress);
      }

      // Fake transcript
      const fakeSegments: TranscriptSegment[] = [
        { speaker: 'Speaker A', text: 'Hello, how are you?', emotion: 'calm', sentiment: 'positive', start: 0, end: 5 },
        { speaker: 'Speaker B', text: 'I am good, thanks!', emotion: 'engaged', sentiment: 'positive', start: 5, end: 10 },
        { speaker: 'Speaker A', text: 'Great, let’s discuss the sales targets.', emotion: 'neutral', sentiment: 'neutral', start: 10, end: 20 },
      ];
      transcriptSegmentsRef.current = fakeSegments;

      await new Promise((res) => setTimeout(res, 500));
      setUploadProgress(100);

      setRecordingState(RecordingState.DONE);

      return {
        segments: fakeSegments,
        overallAnalysis: 'This is a frontend-only simulated analysis.',
      } as FakeAnalysis;

    } catch (e) {
      setError('Failed to process file');
      setRecordingState(RecordingState.IDLE);
      setUploadProgress(0);
    }
  };

  const reset = () => {
    cleanup();
    setRecordingState(RecordingState.IDLE);
    setError(null);
    setUploadProgress(0);
  };

  return {
    recordingState,
    error,
    uploadProgress,
    uploadAndAnalyzeFile,
    reset,
    transcriptSegmentsRef,
    formatDuration,
    generateSentimentGraph,
  };
};

export default useFileUploadSalesCoach;

