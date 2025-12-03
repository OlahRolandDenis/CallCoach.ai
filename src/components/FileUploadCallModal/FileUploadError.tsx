import { AlertCircle } from "lucide-react";

export const FileUploadError = ({ error }: { error: string }) => (
  <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 m-6 rounded">
    <div className="flex items-center">
      <AlertCircle className="w-5 h-5 mr-2" />
      <p className="font-bold">Error</p>
    </div>
    <p className="text-sm mt-1">{error}</p>
  </div>
);

