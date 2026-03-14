import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { auth } from "../firebaseConfig";
import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useState } from "react";

const Index = () => {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setIsAuthenticated(true);
        // Redirect authenticated users to dashboard
        navigate("/dashboard");
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate("/dashboard");
    } else {
      navigate("/signup");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Navbar */}
      <nav className="container mx-auto px-4 py-6 flex justify-between items-center">
        <div className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          Sales Coach AI
        </div>
        <div className="flex gap-4">
          <Button
            variant="ghost"
            onClick={() => navigate("/login")}
          >
            Log In
          </Button>
          <Button
            onClick={() => navigate("/signup")}
            className="bg-gradient-to-r from-blue-600 to-purple-600"
          >
            Sign Up Free
          </Button>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-6xl font-bold mb-6 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            AI-Powered Sales Coaching
            <br />
            in Real-Time
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Get instant coaching during sales calls with trigger-based AI feedback. 
            Improve your close rate, handle objections better, and boost confidence.
          </p>
          
          <div className="flex justify-center gap-4 mb-12">
            <Button
              size="lg"
              onClick={handleGetStarted}
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-lg px-8 py-6"
            >
              Start Free Trial
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
              className="text-lg px-8 py-6"
            >
              See How It Works
            </Button>
          </div>

          {/* Trust Badges */}
          <div className="flex justify-center items-center gap-8 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <span className="text-green-500 text-2xl">✓</span>
              <span>3 Free Demo Calls</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-green-500 text-2xl">✓</span>
              <span>No Credit Card Required</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-green-500 text-2xl">✓</span>
              <span>30-Second Setup</span>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div id="features" className="container mx-auto px-4 py-20">
        <h2 className="text-4xl font-bold text-center mb-16">
          Real-Time Coaching That Actually Works
        </h2>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {/* Feature 1 */}
          <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center mb-6">
              <span className="text-3xl">💰</span>
            </div>
            <h3 className="text-xl font-bold mb-4">Price Objection Detection</h3>
            <p className="text-gray-600">
              Instantly get coached when customers mention price. Learn to reframe as ROI and value.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-blue-500 rounded-xl flex items-center justify-center mb-6">
              <span className="text-3xl">🎯</span>
            </div>
            <h3 className="text-xl font-bold mb-4">Buying Signal Recognition</h3>
            <p className="text-gray-600">
              Never miss a closing opportunity. Get alerted when customers show interest.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-red-500 rounded-xl flex items-center justify-center mb-6">
              <span className="text-3xl">⚠️</span>
            </div>
            <h3 className="text-xl font-bold mb-4">Concern Detection</h3>
            <p className="text-gray-600">
              Address customer concerns before they become deal-breakers. Real-time empathy coaching.
            </p>
          </div>

          {/* Feature 4 */}
          <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center mb-6">
              <span className="text-3xl">⏸️</span>
            </div>
            <h3 className="text-xl font-bold mb-4">Talk Time Monitoring</h3>
            <p className="text-gray-600">
              Stop monologuing. Get nudged when you're talking too much without engaging the customer.
            </p>
          </div>

          {/* Feature 5 */}
          <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center mb-6">
              <span className="text-3xl">💬</span>
            </div>
            <h3 className="text-xl font-bold mb-4">Question Tracking</h3>
            <p className="text-gray-600">
              Learn to ask better questions. Get coaching when you miss follow-up opportunities.
            </p>
          </div>

          {/* Feature 6 */}
          <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center mb-6">
              <span className="text-3xl">📊</span>
            </div>
            <h3 className="text-xl font-bold mb-4">Full Analytics</h3>
            <p className="text-gray-600">
              Review every call with transcript, sentiment analysis, and improvement suggestions.
            </p>
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 py-20">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-16 text-white">
            Get Started in 3 Simple Steps
          </h2>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="text-center">
              <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-6 text-3xl font-bold text-blue-600">
                1
              </div>
              <h3 className="text-xl font-bold mb-4 text-white">Sign Up Free</h3>
              <p className="text-blue-100">
                Create your account in 30 seconds. No credit card required.
              </p>
            </div>

            <div className="text-center">
              <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-6 text-3xl font-bold text-blue-600">
                2
              </div>
              <h3 className="text-xl font-bold mb-4 text-white">Start Recording</h3>
              <p className="text-blue-100">
                Click record before your sales call. AI listens in real-time.
              </p>
            </div>

            <div className="text-center">
              <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-6 text-3xl font-bold text-blue-600">
                3
              </div>
              <h3 className="text-xl font-bold mb-4 text-white">Get Coached</h3>
              <p className="text-blue-100">
                Receive instant feedback during the call and detailed analytics after.
              </p>
            </div>
          </div>

          <div className="text-center mt-12">
            <Button
              size="lg"
              onClick={handleGetStarted}
              className="bg-white text-blue-600 hover:bg-blue-50 text-lg px-8 py-6"
            >
              Start Your Free Trial →
            </Button>
          </div>
        </div>
      </div>

      {/* Pricing Preview */}
      <div className="container mx-auto px-4 py-20">
        <h2 className="text-4xl font-bold text-center mb-4">
          Start Free, Upgrade When Ready
        </h2>
        <p className="text-center text-gray-600 mb-16 max-w-2xl mx-auto">
          Try 3 demo calls for free. No commitment required.
        </p>

        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {/* Free Plan */}
          <div className="bg-white rounded-2xl p-8 shadow-lg border-2 border-gray-200">
            <h3 className="text-2xl font-bold mb-2">Demo</h3>
            <div className="text-4xl font-bold mb-6">
              $0
              <span className="text-lg text-gray-500 font-normal">/forever</span>
            </div>
            <ul className="space-y-3 mb-8">
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span>
                <span>3 demo recordings (30s each)</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span>
                <span>Real-time coaching</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span>
                <span>Basic analytics</span>
              </li>
            </ul>
            <Button
              className="w-full"
              variant="outline"
              onClick={handleGetStarted}
            >
              Start Free
            </Button>
          </div>

          {/* Pro Plan */}
          <div className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl p-8 shadow-xl text-white transform scale-105">
            <div className="bg-yellow-400 text-gray-900 text-xs font-bold px-3 py-1 rounded-full inline-block mb-4">
              MOST POPULAR
            </div>
            <h3 className="text-2xl font-bold mb-2">Pro</h3>
            <div className="text-4xl font-bold mb-6">
              $49
              <span className="text-lg font-normal opacity-80">/month</span>
            </div>
            <ul className="space-y-3 mb-8">
              <li className="flex items-center gap-2">
                <span className="text-yellow-300">✓</span>
                <span>Unlimited recordings</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-yellow-300">✓</span>
                <span>Advanced triggers</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-yellow-300">✓</span>
                <span>Full analytics dashboard</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-yellow-300">✓</span>
                <span>CRM integrations</span>
              </li>
            </ul>
            <Button
              className="w-full bg-white text-blue-600 hover:bg-blue-50"
              onClick={handleGetStarted}
            >
              Upgrade to Pro
            </Button>
          </div>

          {/* Enterprise Plan */}
          <div className="bg-white rounded-2xl p-8 shadow-lg border-2 border-gray-200">
            <h3 className="text-2xl font-bold mb-2">Enterprise</h3>
            <div className="text-4xl font-bold mb-6">
              Custom
            </div>
            <ul className="space-y-3 mb-8">
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span>
                <span>Everything in Pro</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span>
                <span>Team analytics</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span>
                <span>Custom integrations</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span>
                <span>Dedicated support</span>
              </li>
            </ul>
            <Button
              className="w-full"
              variant="outline"
              onClick={() => window.location.href = 'mailto:sales@salescoach.ai'}
            >
              Contact Sales
            </Button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-4 text-center">
          <div className="text-2xl font-bold mb-4 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            Sales Coach AI
          </div>
          <p className="text-gray-400 mb-8">
            Real-time AI coaching for sales professionals
          </p>
          <div className="flex justify-center gap-8 text-sm">
            <a href="#" className="text-gray-400 hover:text-white">Privacy Policy</a>
            <a href="#" className="text-gray-400 hover:text-white">Terms of Service</a>
            <a href="#" className="text-gray-400 hover:text-white">Contact</a>
          </div>
          <p className="text-gray-500 text-sm mt-8">
            © 2024 Sales Coach AI. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;