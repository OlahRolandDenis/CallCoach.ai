import { useState, useRef, useCallback, useEffect } from 'react';
import { RecordingState, AzureSpeakerSegment, CombinedSegment } from './types';
import { generateMockFeedback } from './mockAnalysis';
import { loadAzureSDK } from './azureSDKLoader';
import { startMediaRecorder } from './audioRecorder';

export const useSalesCoach = () => {
  const [recordingState, setRecordingState] = useState<RecordingState>(RecordingState.IDLE);
  const [transcript, setTranscript] = useState('');
  const [realtimeFeedback, setRealtimeFeedback] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSDKLoading, setIsSDKLoading] = useState(true);

  const azureTranscriberRef = useRef<any | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingStartTimeRef = useRef<number>(0);
  const speakerNamesRef = useRef<Map<string, string>>(new Map());
  const azureSegmentsRef = useRef<AzureSpeakerSegment[]>([]);
  const combinedTranscriptRef = useRef<CombinedSegment[]>([]);

  useEffect(() => loadAzureSDK(() => setIsSDKLoading(false), setError), []);

  const cleanup = useCallback(() => {
    azureTranscriberRef.current?.close();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') mediaRecorderRef.current.stop();
  }, []);

  const mergeSegments = useCallback(() => {
    const combined: CombinedSegment[] = azureSegmentsRef.current.map((seg) => {
      const analysis = generateMockFeedback(seg.text);
      return { speaker: seg.speakerId, text: seg.text, emotion: analysis.emotion, sentiment: analysis.sentiment, start: seg.start, end: seg.end };
    });
    combinedTranscriptRef.current = combined;
    setTranscript(combined.map((s) => `[${s.speaker}] ${s.text} (${s.emotion})`).join('\n'));
    setRealtimeFeedback(combined.map((s) => generateMockFeedback(s.text).feedback).slice(-5).reverse());
  }, []);

  const startAzureDiarization = useCallback(async () => {
    const sdk = (window as any).SpeechSDK;
    if (!sdk) return setError('Azure Speech SDK not loaded yet.');
    try {
      const speechConfig = sdk.SpeechConfig.fromSubscription('dummy-key', 'dummy-region');
      speechConfig.speechRecognitionLanguage = 'en-US';
      const audioConfig = sdk.AudioConfig.fromDefaultMicrophoneInput();
      const transcriber = new sdk.ConversationTranscriber(speechConfig, audioConfig);
      azureTranscriberRef.current = transcriber;

      transcriber.transcribed = (_s: any, e: any) => {
        if (e.result.reason === sdk.ResultReason.RecognizedSpeech && e.result.text) {
          const currentTime = (Date.now() - recordingStartTimeRef.current) / 1000;
          azureSegmentsRef.current.push({ speakerId: e.result.speakerId || 'Unknown', text: e.result.text, start: currentTime - e.result.duration / 10000000, end: currentTime });
          mergeSegments();
        }
      };

      transcriber.sessionStopped = () => setRecordingState(RecordingState.IDLE);
      await transcriber.startTranscribingAsync();
    } catch { setError('Failed to start Azure diarization.'); }
  }, [mergeSegments]);

  const startRecording = useCallback(async () => {
    setRecordingState(RecordingState.RECORDING);
    setError(null);
    azureSegmentsRef.current = [];
    combinedTranscriptRef.current = [];
    audioChunksRef.current = [];
    speakerNamesRef.current.clear();
    recordingStartTimeRef.current = Date.now();
    mediaRecorderRef.current = await startMediaRecorder(audioChunksRef);
    await startAzureDiarization();
  }, [startAzureDiarization]);

  const stopRecording = useCallback(async () => {
    await azureTranscriberRef.current?.stopTranscribingAsync();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') mediaRecorderRef.current.stop();
    mergeSegments();
    setRecordingState(RecordingState.DONE);
  }, [mergeSegments]);

  const reset = useCallback(() => {
    cleanup();
    setRecordingState(RecordingState.IDLE);
    setTranscript('');
    setRealtimeFeedback([]);
    setError(null);
    azureSegmentsRef.current = [];
    combinedTranscriptRef.current = [];
    audioChunksRef.current = [];
    speakerNamesRef.current.clear();
  }, [cleanup]);

  return { recordingState, transcript, realtimeFeedback, error, isSDKLoading, combinedSegments: combinedTranscriptRef.current, startRecording, stopRecording, reset };
};

