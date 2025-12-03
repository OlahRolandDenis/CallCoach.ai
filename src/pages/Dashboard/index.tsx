import Navbar from "@/components/Navbar";
import { useMockDashboard } from "./useMockDashboard";
import { DashboardHero } from "./DashboardHero";
import { DashboardStats } from "./DashboardStats";
import { RecordingList } from "./RecordingList";

export default function Dashboard() {
  const { user, recordings, loading } = useMockDashboard();

  const totalRecordings = recordings.length;
  const avgSentiment =
    recordings.length > 0
      ? Math.round(
          recordings.reduce((s, r) => s + r.sentiment, 0) / recordings.length
        )
      : 0;

  const totalHours = "32m"; // mock

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Loading your recordings...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container mx-auto px-4 py-8">
        <DashboardHero
          userName={user?.name ?? "User"}
          openRecordModal={() => console.log("record modal")}
          openUploadModal={() => console.log("upload modal")}
        />

        <DashboardStats
          totalRecordings={totalRecordings}
          avgSentiment={avgSentiment}
          totalHours={totalHours}
        />

        <RecordingList
          recordings={recordings}
          openRecordModal={() => console.log("record modal")}
        />
      </main>
    </div>
  );
}

