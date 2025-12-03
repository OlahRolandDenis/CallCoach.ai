import React from 'react';
import { MicIcon } from './icons';
import type { FrontendRecordingState } from './RealtimeCallModal';

interface ModalButtonsProps {
  recordingState: FrontendRecordingState;
  onStart: () => void;
  onStop: () => void;
  onReset: () => void;
}

const ModalButtons: React.FC<ModalButtonsProps> = ({ recordingState, onStart, onStop, onReset }) => {
  switch (recordingState) {
    case FrontendRecordingState.IDLE:
      return (
        <button
          onClick={onStart}
          className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-bold py-4 px-8 rounded-full shadow-lg transition-all transform hover:scale-105"
        >
          <MicIcon className="w-5 h-5 inline-block mr-2" />
          Start Recording
        </button>
      );

    case FrontendRecordingState.RECORDING:
      return (
        <button
          onClick={onStop}
          className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-bold py-4 px-8 rounded-full shadow-lg transition-all transform hover:scale-105"
        >
          <div className="w-3 h-3 bg-white rounded-sm animate-pulse inline-block mr-2"></div>
          Stop Recording
        </button>
      );

    case FrontendRecordingState.DONE:
      return (
        <button
          onClick={onReset}
          className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-bold py-4 px-8 rounded-full shadow-lg transition-all transform hover:scale-105"
        >
          View Dashboard
        </button>
      );
  }
};

export default ModalButtons;

