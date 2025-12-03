import React from 'react';
import { MicIcon } from './icons';
import type { FrontendRecordingState } from './RealtimeCallModal';

interface ModalContentProps {
  recordingState: FrontendRecordingState;
}

const ModalContent: React.FC<ModalContentProps> = ({ recordingState }) => {
  switch (recordingState) {
    case FrontendRecordingState.RECORDING:
      return (
        <div className="text-center py-12">
          <p className="text-gray-500 mb-4">Recording in progress...</p>
          <div className="w-16 h-16 mx-auto mb-4 bg-red-500 rounded-full animate-pulse flex items-center justify-center text-white">
            <MicIcon className="w-6 h-6" />
          </div>
          <p className="text-gray-400">Speaker detection placeholder</p>
        </div>
      );

    case FrontendRecordingState.DONE:
      return (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">🎉</div>
          <h3 className="text-2xl font-bold text-gray-800 mb-2">Analysis Complete!</h3>
          <p className="text-gray-600 mb-6">Frontend-only simulation finished</p>
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 max-w-md mx-auto">
            <p className="text-sm text-green-800">
              ✓ Audio placeholder<br/>
              ✓ Transcript placeholder<br/>
              ✓ Speaker identification placeholder<br/>
              ✓ AI coaching placeholder
            </p>
          </div>
        </div>
      );

    default:
      return (
        <div className="text-center py-12">
          <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
            <MicIcon className="w-10 h-10 text-white" />
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">Ready to Record</h3>
          <p className="text-gray-600 mb-4">Click "Start Recording" to begin</p>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 max-w-md mx-auto text-left">
            <p className="text-sm text-blue-800 font-semibold mb-2">What you'll see:</p>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>✓ Live transcript placeholder</li>
              <li>✓ Emotion & sentiment analysis placeholder</li>
              <li>✓ Coaching feedback placeholder</li>
              <li>✓ Final analysis placeholder</li>
            </ul>
          </div>
        </div>
      );
  }
};

export default ModalContent;

