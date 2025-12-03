import React from "react";
import { Section } from "./Section";

export function RecordingDetails({ recording }: { recording: any }) {
  if (!recording) return <p>Loading mock data...</p>;

  return (
    <div className="space-y-4">
      <Section title="Title">{recording.title}</Section>
      <Section title="Transcript">{recording.transcript}</Section>
      <Section title="Duration">{recording.duration} seconds</Section>
      <Section title="Sentiment">{recording.sentiment}</Section>
      <Section title="Summary">{recording.summary}</Section>
    </div>
  );
}

