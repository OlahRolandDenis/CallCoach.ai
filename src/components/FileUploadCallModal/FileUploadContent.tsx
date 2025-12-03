import { FrontendProcessState } from "./fileUploadTypes";
import { FileUploadDropzone } from "./FileUploadDropzone";
import { FileUploadProcessing } from "./FileUploadProcessing";
import { FileUploadDone } from "./FileUploadDone";

export const FileUploadContent = ({
  state,
  progress,
  onDrop,
  onDragOver,
  onSelectFile,
}: {
  state: FrontendProcessState;
  progress: number;
  onDrop: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onSelectFile: () => void;
}) => {
  switch (state) {
    case FrontendProcessState.PROCESSING:
      return <FileUploadProcessing progress={progress} />;

    case FrontendProcessState.DONE:
      return <FileUploadDone />;

    default:
      return (
        <>
          <div className="text-center py-8">
            <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
              <span className="text-white text-3xl">⬆️</span>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">
              Upload Sales Call Recording
            </h3>
            <p className="text-gray-600 mb-6">Upload an audio file to analyze</p>

            <FileUploadDropzone
              onClick={onSelectFile}
              onDrop={onDrop}
              onDragOver={onDragOver}
            />

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 max-w-md mx-auto text-left">
              <p className="text-sm text-blue-800 font-semibold mb-2">
                What you'll get:
              </p>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>✓ Mock transcript</li>
                <li>✓ Fake sentiment</li>
                <li>✓ Placeholder insights</li>
                <li>✓ Strengths & opportunities</li>
                <li>✓ Fake keywords</li>
                <li>✓ Mock analytics</li>
              </ul>
            </div>
          </div>
        </>
      );
  }
};

