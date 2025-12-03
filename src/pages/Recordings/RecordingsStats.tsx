import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, BarChart3 } from "lucide-react";
import { Recording } from "./types";

interface Props {
  recordings: Recording[];
}

const RecordingsStats = ({ recordings }: Props) => {
  const parseDuration = (duration?: string): number => {
    if (!duration) return 0;
    const [min, sec] = duration.split(":").map(Number);
    return (min || 0) + ((sec || 0) / 60);
  };

  const calculateTotalHours = (): string => {
    const totalMinutes = recordings.reduce((sum, r) => sum + parseDuration(r.duration), 0);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = Math.round(totalMinutes % 60);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  const avgSentiment =
    recordings.length > 0
      ? Math.round(
          recordings.reduce((sum, r) => sum + parseInt(r.recordingStats.sentimentScoreAvg), 0) /
            recordings.length
        )
      : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
      <Card className="shadow-card">
        <CardHeader className="flex justify-between pb-2">
          <CardTitle className="text-sm font-medium">Total Recordings</CardTitle>
          <BarChart3 className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{recordings.length}</div>
          <p className="text-xs text-muted-foreground">All time</p>
        </CardContent>
      </Card>

      <Card className="shadow-card">
        <CardHeader className="flex justify-between pb-2">
          <CardTitle className="text-sm font-medium">Avg. Sentiment</CardTitle>
          <BarChart3 className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{avgSentiment}%</div>
          <p className="text-xs text-muted-foreground">Across all calls</p>
        </CardContent>
      </Card>

      <Card className="shadow-card">
        <CardHeader className="flex justify-between pb-2">
          <CardTitle className="text-sm font-medium">Total Hours</CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{calculateTotalHours()}</div>
          <p className="text-xs text-muted-foreground">Analyzed content</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default RecordingsStats;

