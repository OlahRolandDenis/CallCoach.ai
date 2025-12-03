import { Button } from "@/components/ui/button";
import { Upload, CheckCircle2 } from "lucide-react";
import { FrontendProcessState } from "./fileUploadTypes";

export const FileUploadButtons = ({
  state,
  progress,
  onCancel,
  onSelectFile,
  onComplete,
}: {
  state: FrontendProcessState;
  progress: number;
  onCancel: () => void;
  onSelectFile: () => void;
  onComplete: () => void;
}) => {
  switch (state) {
    case FrontendProcessState.IDLE:
      return (
        <div className="flex gap-3">
          <Button variant="outline" onClick={onCancel} className="flex-1">
            Cancel
          </Button>
          <Button onClick={onSelectFile} className="flex-1 bg-blue-600 hover:bg-blue-700">
            <Upload className="w-4 h-4 mr-2" />
            Select File
          </Button>
        </div>
      );

    case FrontendProcessState.PROCESSING:
      return (
        <Button variant="outline" className="w-full" disabled>
          Processing... {progress}%
        </Button>
      );

    case FrontendProcessState.DONE:
      return (
        <Button onClick={onComplete} className="w-full bg-green-600 hover:bg-green-700">
          <CheckCircle2 className="w-4 h-4 mr-2" />
          View Analytics Dashboard
        </Button>
      );
  }
};

