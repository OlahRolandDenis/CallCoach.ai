import { Card, CardContent } from "@/components/ui/card";
import { Mic } from "lucide-react";
import { Recording } from "./types";
import { RecordingCard } from "./RecordingCard";

export function RecordingList({
  recordings,
  openRecordModal,
}: {
  recordings: Recording[];
  openRecordModal: () => void;
}) {
  if (recordings.length === 0) {
    return (
      <Card className="shadow-card text-center p-8">
        <CardContent>
          <Mic className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No recordings yet</h3>
          <p className="text-muted-foreground mb-4">
            Start by recording your first sales call.
          </p>
          <button
            onClick={openRecordModal}
            className="bg-primary text-white px-4 py-2 rounded-md"
          >
            Record Your First Call
          </button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      {recordings.map((r) => (
        <RecordingCard key={r.id} rec={r} />
      ))}
    </div>
  );
}

