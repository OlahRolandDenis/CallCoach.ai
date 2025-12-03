export enum FrontendProcessState {
  IDLE = "IDLE",
  PROCESSING = "PROCESSING",
  DONE = "DONE"
}

export interface FileUploadCallModalProps {
  onComplete: () => void;
  onCancel: () => void;
}

