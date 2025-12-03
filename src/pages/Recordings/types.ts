export interface Recording {
  id: string;
  audioFileUrl: string;
  coachingCard: string[];
  date: Date;
  sentimentGraph: string;
  title: string;
  transcript: string[];
  recordingStats: {
    engagementPercentage: string;
    missedOpportunitiesCount: string;
    sentimentScoreAvg: string;
    strengthsCount: string;
  };
  userId: string;
  duration?: string;
}

