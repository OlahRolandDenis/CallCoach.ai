import { useState, useRef, useCallback } from 'react';
import { auth } from '../firebaseConfig';

export const useSalesCoach = () => {
  const [recordingState, setRecordingState] = useState('IDLE');
  const [transcript, setTranscript] = useState([]);
  const [realtimeFeedback, setRealtimeFeedback] = useState([]);
  const [error, setError] = useState(null);
  const [currentSpeaker, setCurrentSpeaker] = useState(null);

  const uploadAudioToFirebaseFunction = async (agentBlob: Blob, clientBlob?: Blob) => {
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Not authenticated');

      const token = await user.getIdToken();
      
      const formData = new FormData();
      formData.append('agentAudio', agentBlob);
      if (clientBlob) formData.append('clientAudio', clientBlob);
      formData.append('title', `Call ${new Date().toLocaleString()}`);

      // ✅ Folosește URL-ul funcției tale Firebase
      // În development: http://localhost:5001/unihack---coach/europe-west1/processCall
      // În production: https://europe-west1-unihack---coach.cloudfunctions.net/processCall
      const functionUrl = process.env.NODE_ENV === 'development'
        ? 'http://localhost:5001/unihack---coach/europe-west1/processCall'
        : 'https://europe-west1-unihack---coach.cloudfunctions.net/processCall';

      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Upload failed');
      }

      return response.json();
    } catch (error) {
      console.error('Upload error:', error);
      throw error;
    }
  };

  const startRecording = useCallback(async () => {
    try {
      setRecordingState('RECORDING');
      setError(null);
      // ... restul codului tău existent pentru recording live
    } catch (error) {
      console.error('Start recording error:', error);
      setError(error.message);
      setRecordingState('IDLE');
    }
  }, []);

  const stopRecording = useCallback(async () => {
    try {
      setRecordingState('ANALYZING');
      
      // Simulează crearea blobs (în codul real ai chunks)
      const agentBlob = new Blob([], { type: 'audio/webm' });
      const clientBlob = new Blob([], { type: 'audio/webm' });

      // ✅ Trimite către Firebase Function
      const result = await uploadAudioToFirebaseFunction(agentBlob, clientBlob);
      
      if (result.success) {
        console.log('✅ Call processed:', result.callId);
        setRecordingState('DONE');
      } else {
        throw new Error(result.error || 'Processing failed');
      }
    } catch (error) {
      console.error('Stop recording error:', error);
      setError(error.message);
      setRecordingState('DONE');
    }
  }, []);

  const reset = useCallback(() => {
    setRecordingState('IDLE');
    setTranscript([]);
    setRealtimeFeedback([]);
    setError(null);
    setCurrentSpeaker(null);
  }, []);

  return {
    recordingState,
    transcript,
    realtimeFeedback,
    error,
    currentSpeaker,
    startRecording,
    stopRecording,
    reset
  };
};