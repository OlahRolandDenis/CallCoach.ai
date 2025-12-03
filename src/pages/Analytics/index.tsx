import React from "react";
import { useMockRecording } from "./useMockRecording";
import { RecordingDetails } from "./RecordingDetails";

export default function Analytics() {
  const recording = useMockRecording();

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Analytics (Frontend-only)</h1>
      <RecordingDetails recording={recording} />
    </div>
  );
}

