import { Recording } from "./types";

export const mockRecordings: Recording[] = [
  {
    id: "1",
    audioFileUrl: "",
    coachingCard: [],
    date: new Date(),
    sentimentGraph: "",
    title: "Call with Client A",
    transcript: [],
    recordingStats: {
      engagementPercentage: "75",
      missedOpportunitiesCount: "2",
      sentimentScoreAvg: "80",
      strengthsCount: "3",
    },
    userId: "user1",
    duration: "12:34",
  },
  {
    id: "2",
    audioFileUrl: "",
    coachingCard: [],
    date: new Date(),
    sentimentGraph: "",
    title: "Call with Client B",
    transcript: [],
    recordingStats: {
      engagementPercentage: "60",
      missedOpportunitiesCount: "1",
      sentimentScoreAvg: "70",
      strengthsCount: "4",
    },
    userId: "user1",
    duration: "08:50",
  },
];

