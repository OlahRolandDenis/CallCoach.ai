import { useState, useEffect } from "react";

export function useMockRecording() {
  const [recording, setRecording] = useState<any | null>(null);

  useEffect(() => {
    const mockRecording = {
      id: "123",
      title: "Conversation Example",
      transcript: "Hello, this is a demo transcript.",
      duration: 120,
      sentiment: "Positive",
      summary: "This is a mock summary generated locally.",
    };

    setRecording(mockRecording);
  }, []);

  return recording;
}

