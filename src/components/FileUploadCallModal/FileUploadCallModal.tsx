import React, { useRef, useState } from "react";
import { FileUploadError } from "./FileUploadError";
import { FileUploadButtons } from "./FileUploadButtons";
import { FileUploadContent } from "./FileUploadContent";
import { FrontendProcessState, FileUploadCallModalProps } from "./fileUploadTypes";

const FileUploadCallModal = ({ onComplete, onCancel }: FileUploadCallModalProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [state, setState] = useState<FrontendProcessState>(FrontendProcessState.IDLE);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Fake processing
  const simulateProcessing = () => {
    setState(FrontendProcessState.PROCESSING);
    setProgress(0);
    setError(null);

    let value = 0;

    const interval = setInterval(() => {
      value += 5;
      setProgress(value);
      if (value >= 100) {
        clearInterval(interval);
        setState(FrontendProcessState.DONE);
      }
    }, 120);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 100 * 1024 * 1024) {
      setError("Max file size is 100MB.");
      return;
    }
    simulateProcessing();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect({ target: { files: [file] } } as any);
  };

  const reset = () => {
    setState(FrontendProcessState.IDLE);
    setProgress(0);
    setError(null);
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onCancel}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b bg-gradient-to-r from-blue-50 to-purple-50">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Upload Call Analysis</h2>
            <p className="text-sm text-gray-600">AI-powered sales conversation analysis</p>
          </div>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600 text-3xl font-bold transition-colors"
          >
            &times;
          </button>
        </div>

        {/* Error */}
        {error && <FileUploadError error={error} />}

        {/* Content */}
        <div className="overflow-y-auto p-6 flex-grow">
          <FileUploadContent
            state={state}
            progress={progress}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onSelectFile={() => fileInputRef.current?.click()}
          />
        </div>

        {/* Footer */}
        <div className="flex justify-center p-6 border-t bg-gray-50">
          <FileUploadButtons
            state={state}
            progress={progress}
            onCancel={() => {
              reset();
              onCancel();
            }}
            onSelectFile={() => fileInputRef.current?.click()}
            onComplete={() => {
              reset();
              onComplete();
            }}
          />
        </div>

        <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileSelect} />
      </div>
    </div>
  );
};

export default FileUploadCallModal;

