import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Mic, 
  BarChart3, 
  TrendingUp, 
  Clock,
  PlayCircle,
  ArrowRight,
  Zap,
  Target,
  Award,
  AlertCircle,
  ChevronRight,
  Sparkles
} from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { useState, useEffect } from "react";
import { auth, db } from "../firebaseConfig";
import { collection, query, where, getDocs, orderBy, Timestamp, doc, getDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import RealtimeCallModal from "@/components/RealtimeCallModal";

interface Recording {
  id: string;
  audioFileUrl: string;
  coachingCard: string[];
  date: Timestamp;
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

const Dashboard = () => {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [showRecordingModal, setShowRecordingModal] = useState(false);
  const [demoAttempts, setDemoAttempts] = useState<number>(3);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await fetchUserRecordings(currentUser.uid);
        await checkDemoAttempts(currentUser.uid);
      } else {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const checkDemoAttempts = async (userId: string) => {
    try {
      const userRef = doc(db, "users", userId);
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const attempts = userData.demoAttempts !== undefined ? userData.demoAttempts : 3;
        setDemoAttempts(attempts);
      }
    } catch (error) {
      console.error("Error checking demo attempts:", error);
    }
  };

  const fetchUserRecordings = async (userId: string) => {
    try {
      setLoading(true);
      const recordingsRef = collection(db, "recordings");
      const q = query(
        recordingsRef, 
        where("userId", "==", userId),
        orderBy("date", "desc")
      );
      
      const querySnapshot = await getDocs(q);
      const userRecordings: Recording[] = [];
      
      querySnapshot.forEach((doc) => {
        userRecordings.push({
          id: doc.id,
          ...doc.data()
        } as Recording);
      });
      
      setRecordings(userRecordings);
    } catch (error) {
      console.error("Error fetching recordings:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = () => {
    if (recordings.length === 0) {
      return {
        avgSentiment: 0,
        totalStrengths: 0,
        totalOpportunities: 0,
        thisWeekRecordings: 0
      };
    }

    const avgSentiment = Math.round(
      recordings.reduce((sum, rec) => sum + parseInt(rec.recordingStats.sentimentScoreAvg || "0"), 0) / recordings.length
    );

    const totalStrengths = recordings.reduce(
      (sum, rec) => sum + parseInt(rec.recordingStats.strengthsCount || "0"), 0
    );

    const totalOpportunities = recordings.reduce(
      (sum, rec) => sum + parseInt(rec.recordingStats.missedOpportunitiesCount || "0"), 0
    );

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const thisWeekRecordings = recordings.filter(
      rec => rec.date.toDate() > weekAgo
    ).length;

    return { avgSentiment, totalStrengths, totalOpportunities, thisWeekRecordings };
  };

  const stats = calculateStats();

  const getSentimentColor = (score: number) => {
    if (score >= 70) return "text-green-600 bg-green-50";
    if (score >= 50) return "text-blue-600 bg-blue-50";
    return "text-amber-600 bg-amber-50";
  };

  const formatDate = (timestamp: Timestamp) => {
    const date = timestamp.toDate();
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-600">Loading your dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

   const handleRecordingComplete = async () => {
    if (user) {
      await fetchUserRecordings(user.uid);
      await checkDemoAttempts(user.uid);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">
              Welcome back, {user?.displayName || user?.email?.split('@')[0] || 'User'}
            </h1>
            <p className="text-slate-600">
              {recordings.length > 0 
                ? `You've analyzed ${recordings.length} call${recordings.length === 1 ? '' : 's'} so far. Keep improving!`
                : "Start recording your first call to get AI-powered coaching insights."}
            </p>
          </div>
          
          <Button
            onClick={() => setShowRecordingModal(true)}
            size="lg"
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-lg shadow-indigo-200 h-12 px-6 group"
          >
            <Mic className="w-5 h-5 mr-2" />
            Record New Call
            <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
          </Button>
        </div>

        {/* Demo attempts banner */}
        {demoAttempts > 0 && (
          <div className="mb-8 bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-slate-900 mb-1">
                  Free Demo Calls Available
                </h3>
                <p className="text-sm text-slate-600 mb-3">
                  You have <span className="font-semibold text-indigo-600">{demoAttempts} demo call{demoAttempts === 1 ? '' : 's'}</span> remaining. 
                  Each demo is 90 seconds with full AI coaching.
                </p>
                <Button
                  onClick={() => setShowRecordingModal(true)}
                  variant="outline"
                  className="border-indigo-300 text-indigo-700 hover:bg-indigo-50"
                  size="sm"
                >
                  Try Demo Now
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Total Recordings */}
          <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Total Calls
              </CardTitle>
              <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-blue-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900 mb-1">
                {recordings.length}
              </div>
              <p className="text-xs text-slate-500">
                {stats.thisWeekRecordings} this week
              </p>
            </CardContent>
          </Card>

          {/* Avg Sentiment */}
          <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Avg. Sentiment
              </CardTitle>
              <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900 mb-1">
                {stats.avgSentiment}%
              </div>
              <p className="text-xs text-slate-500">
                Customer engagement score
              </p>
            </CardContent>
          </Card>

          {/* Strengths */}
          <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Strengths
              </CardTitle>
              <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
                <Award className="w-5 h-5 text-purple-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900 mb-1">
                {stats.totalStrengths}
              </div>
              <p className="text-xs text-slate-500">
                Things you're doing well
              </p>
            </CardContent>
          </Card>

          {/* Opportunities */}
          <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Opportunities
              </CardTitle>
              <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
                <Target className="w-5 h-5 text-amber-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900 mb-1">
                {stats.totalOpportunities}
              </div>
              <p className="text-xs text-slate-500">
                Areas to improve
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Recordings */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="border-b border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl font-semibold text-slate-900">
                  Recent Calls
                </CardTitle>
                <CardDescription className="mt-1">
                  Your latest sales call recordings and analytics
                </CardDescription>
              </div>
              {recordings.length > 0 && (
                <Link to="/recordings">
                  <Button variant="outline" className="border-slate-300">
                    View All
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {recordings.length === 0 ? (
              // Empty state
              <div className="text-center py-16 px-4">
                <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center">
                  <Mic className="w-10 h-10 text-indigo-600" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-2">
                  No recordings yet
                </h3>
                <p className="text-slate-600 mb-6 max-w-md mx-auto">
                  Start your first sales call recording to get AI-powered coaching insights and improve your performance.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Button
                    onClick={() => setShowRecordingModal(true)}
                    className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
                  >
                    <PlayCircle className="w-5 h-5 mr-2" />
                    Record Your First Call
                  </Button>
                  <Button variant="outline" className="border-slate-300">
                    <Zap className="w-5 h-5 mr-2" />
                    Watch Demo
                  </Button>
                </div>
              </div>
            ) : (
              // Recordings list
              <div className="divide-y divide-slate-200">
                {recordings.slice(0, 5).map((recording) => {
                  const sentimentScore = parseInt(recording.recordingStats.sentimentScoreAvg || "0");
                  
                  return (
                    <Link
                      key={recording.id}
                      to={`/analytics/${recording.id}`}
                      className="block hover:bg-slate-50 transition-colors"
                    >
                      <div className="p-6">
                        <div className="flex items-start justify-between gap-4">
                          {/* Left side - Recording info */}
                          <div className="flex items-start gap-4 flex-1 min-w-0">
                            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center flex-shrink-0">
                              <Mic className="w-6 h-6 text-indigo-600" />
                            </div>
                            
                            <div className="flex-1 min-w-0">
                              <h4 className="font-semibold text-slate-900 mb-1 truncate">
                                {recording.title}
                              </h4>
                              <div className="flex items-center gap-4 text-sm text-slate-500">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-4 h-4" />
                                  {formatDate(recording.date)}
                                </span>
                                {recording.duration && (
                                  <span>{recording.duration}</span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Right side - Metrics */}
                          <div className="flex items-center gap-3 flex-shrink-0">
                            <div className="text-right hidden sm:block">
                              <div className="text-sm text-slate-500 mb-1">Sentiment</div>
                              <Badge className={`${getSentimentColor(sentimentScore)} font-semibold`}>
                                {sentimentScore}%
                              </Badge>
                            </div>
                            
                            <div className="text-right hidden md:block">
                              <div className="text-sm text-slate-500 mb-1">Engagement</div>
                              <div className="font-semibold text-slate-900">
                                {recording.recordingStats.engagementPercentage}%
                              </div>
                            </div>

                            {parseInt(recording.recordingStats.missedOpportunitiesCount || "0") > 0 && (
                              <div className="flex items-center gap-1 text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg">
                                <AlertCircle className="w-4 h-4" />
                                <span className="text-sm font-medium">
                                  {recording.recordingStats.missedOpportunitiesCount}
                                </span>
                              </div>
                            )}

                            <ChevronRight className="w-5 h-5 text-slate-400" />
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        {recordings.length > 0 && (
          <div className="mt-8 grid md:grid-cols-2 gap-6">
            <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-slate-900">
                  Continue Learning
                </CardTitle>
                <CardDescription>
                  Review your coaching insights and improve your technique
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link to="/recordings">
                  <Button variant="outline" className="w-full border-slate-300">
                    View All Recordings
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="border-indigo-200 bg-gradient-to-br from-indigo-50 to-purple-50 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-slate-900">
                  Upgrade to Pro
                </CardTitle>
                <CardDescription>
                  Unlimited recordings, advanced analytics, and more
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700">
                  View Plans
                  <Sparkles className="w-4 h-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      {/* Recording Modal */}
      {showRecordingModal && (
        <RealtimeCallModal
          onComplete={handleRecordingComplete}
          onCancel={() => setShowRecordingModal(false)}
        />
      )}
    </div>
  );
};

export default Dashboard;