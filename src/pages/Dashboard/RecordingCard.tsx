import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { Recording } from "./types";

export function RecordingCard({ rec }: { rec: Recording }) {
  const getColor = (score: number) => {
    if (score >= 80) return "bg-secondary text-secondary-foreground";
    if (score >= 60) return "bg-primary text-primary-foreground";
    return "bg-muted text-muted-foreground";
  };

  return (
    <Card className="shadow-card hover:shadow-card-lg transition-shadow">
      <CardHeader>
        <CardTitle className="text-lg">{rec.title}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {rec.date} • {rec.time}
        </p>
      </CardHeader>

      <CardContent>
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <span>Sentiment:</span>
            <Badge className={getColor(rec.sentiment)}>{rec.sentiment}%</Badge>
          </div>
          <div className="flex items-center gap-2">
            <span>Engagement:</span>
            <Badge variant="outline">{rec.engagement}%</Badge>
          </div>
          <div className="flex items-center gap-2">
            <span>Opportunities:</span>
            <Badge variant="secondary" className="gap-1">
              <AlertCircle className="h-3 w-3" />
              {rec.opportunities}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <span>Duration:</span>
            <Badge variant="outline">
              <Clock className="h-3 w-3" />
              {rec.duration}
            </Badge>
          </div>
        </div>

        <Link to={`/analytics/${rec.id}`} className="mt-4 inline-block">
          <Badge variant="outline">View Full Analytics</Badge>
        </Link>
      </CardContent>
    </Card>
  );
}

