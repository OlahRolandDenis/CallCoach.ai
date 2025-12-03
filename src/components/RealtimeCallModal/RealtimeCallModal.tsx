import React, { useState } from 'react';
import ModalHeader from './ModalHeader';
import ModalContent from './ModalContent';
import ModalButtons from './ModalButtons';

interface RealtimeCallModalProps {
  onComplete: () => void;
  onCancel: () => void;
}

// Fake frontend states
enum FrontendRecordingState {
  IDLE = "IDLE",
  RECORDING = "RECORDING",
  DONE = "DONE"
}

const RealtimeCallModal: React.FC<RealtimeCallModalProps> = ({ onComplete, onCancel }) => {
  const [recordingState, setRecordingState] = useState<FrontendRecordingState>(FrontendRecordingState.IDLE);

  const handleStart = () => setRecordingState(FrontendRecordingState.RECORDING);
  const handleStop = () => setRecordingState(FrontendRecordingState.DONE);
  const handleReset = () => {
    setRecordingState(FrontendRecordingState.IDLE);
    onComplete();
  };
  const handleCancel = () => {
    setRecordingState(FrontendRecordingState.IDLE);
    onCancel();
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={handleCancel}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <ModalHeader onCancel={handleCancel} />
        <div className="overflow-y-auto p-6 flex-grow">
          <ModalContent recordingState={recordingState} />
        </div>
        <div className="flex justify-center p-6 border-t bg-gray-50">
          <ModalButtons
            recordingState={recordingState}
            onStart={handleStart}
            onStop={handleStop}
            onReset={handleReset}
          />
        </div>
      </div>
    </div>
  );
};

export default RealtimeCallModal;
export type { FrontendRecordingState };

