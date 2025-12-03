import Navbar from "@/components/Navbar";
import RecordingsList from "./RecordingsList";
import RecordingsStats from "./RecordingsStats";
import { useState } from "react";
import { mockRecordings } from "./mockRecordings";

const Recordings = () => {
  const [recordings] = useState(mockRecordings);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">All Recordings</h1>
          <p className="text-muted-foreground">
            View and analyze all your sales call recordings
          </p>
        </div>

        {/* Stats Summary */}
        <RecordingsStats recordings={recordings} />

        {/* Recordings List */}
        <RecordingsList recordings={recordings} />
      </main>
    </div>
  );
};

export default Recordings;

