import { FileAudio } from "lucide-react";

export const FileUploadDropzone = ({
  onClick,
  onDragOver,
  onDrop
}: {
  onClick: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
}) => (
  <div
    className="border-2 border-dashed border-gray-300 rounded-2xl p-8 mb-6 hover:border-blue-500 transition-colors cursor-pointer"
    onDragOver={onDragOver}
    onDrop={onDrop}
    onClick={onClick}
  >
    <FileAudio className="w-12 h-12 text-gray-400 mx-auto mb-4" />
    <p className="text-lg font-semibold text-gray-700 mb-2">
      Drop your audio file here
    </p>
    <p className="text-gray-500 text-sm">or click to browse files</p>
    <p className="text-gray-400 text-xs mt-4">
      Supports MP3, WAV, M4A, OGG, WEBM (max 100MB)
    </p>
  </div>
);

