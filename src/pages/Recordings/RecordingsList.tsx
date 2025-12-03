import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, AlertCircle, Mic } from "lucide-react";
import { Link } from "react-router-dom";
import { Recording } from "./types";

interface Props {
  recordings: Recording[];
}

const getSentimentColor = (score: number) => {
  if (score >= 80) return "bg-secondary text-secondary-foreground";
  if (score >= 60) return "bg-primary text-primary-foreground";
  return "bg-muted text-muted-foreground";
};

const formatDate = (date: Date) => date.toLocaleDateString("en-US");

const RecordingsList = ({ recordings }: Props) => {
  if (recordings.length === 0) {
    return (
      <Card className="shadow-card text-center p-12">
        <CardContent>
          <Mic className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2">No recordings yet</h3>
          <p className="text-muted-foreground mb-6">
            Start by recording your first sales call to see analytics here.
          </p>
          <Button>
            <Mic className="mr-2" />
            Record Your First Call
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      {recordings.map((rec) => (
        <Card key={rec.id} className="shadow-card hover:shadow-card-lg transition-shadow">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-lg mb-1">{rec.title}</CardTitle>
                <CardDescription className="flex items-center gap-4 text-sm">
                  <span>{formatDate(rec.date)}</span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {rec.duration || "N/A"}
                  </span>
                </CardDescription>
              </div>
              <Link to={`/analytics/${rec.id}`}>
                <Button variant="outline" size="sm">
                  View Full Analytics
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Sentiment:</span>
                <Badge className={getSentimentColor(parseInt(rec.recordingStats.sentimentScoreAvg))}>
                  {rec.recordingStats.sentimentScoreAvg}%
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Engagement:</span>
                <Badge variant="outline">{rec.recordingStats.engagementPercentage}%</Badge>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Opportunities:</span>
                <Badge variant="secondary" className="gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {rec.recordingStats.missedOpportunitiesCount}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Strengths:</span>
                <Badge variant="outline">{rec.recordingStats.strengthsCount}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default RecordingsList;

