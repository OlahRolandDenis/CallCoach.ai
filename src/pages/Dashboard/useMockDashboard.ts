import { useEffect, useState } from "react";
import { DashboardUser, Recording } from "./types";

export function useMockDashboard() {
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // mimic async backend delay
    setLoading(true);

    setTimeout(() => {
      setUser({ name: "John Doe" });

      setRecordings([
        {
          id: "1",
          title: "Sales Call – Product Demo",
          date: "Jan 20, 2025",
          time: "14:32",
          duration: "12:45",
          sentiment: 78,
          engagement: 64,
          opportunities: 3,
          strengths: 4,
        },
        {
          id: "2",
          title: "Follow-up Call",
          date: "Jan 17, 2025",
          time: "10:15",
          duration: "08:10",
          sentiment: 84,
          engagement: 71,
          opportunities: 2,
          strengths: 5,
        },
      ]);

      setLoading(false);
    }, 900);
  }, []);

  return {
    user,
    recordings,
    loading,
  };
}

