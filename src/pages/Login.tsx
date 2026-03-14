import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Mic, ArrowRight, Sparkles, CheckCircle2, Mail } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../firebaseConfig";
import { doc, setDoc, serverTimestamp, getDoc } from "firebase/firestore";
import { db } from "../firebaseConfig";

const Login = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<"login" | "signup">("login");
  
  const [loginForm, setLoginForm] = useState({
    email: "",
    password: ""
  });
  
  const [signupForm, setSignupForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const createOrUpdateUser = async (user: any, userName?: string) => {
    const userRef = doc(db, "users", user.uid);
    const userDoc = await getDoc(userRef);
    
    let finalName = "User";
    if (userName) {
      finalName = userName;
    } else if (user.displayName) {
      finalName = user.displayName;
    } else if (user.email) {
      finalName = user.email.split('@')[0];
    }

    const userData = userDoc.exists() ? userDoc.data() : {};
    
    const updatedUserData = {
      name: finalName,
      email: user.email,
      date: serverTimestamp(),
      subPlan: "free",
      lastActiveDate: serverTimestamp(),
      generalStats: {
        avgSentimentScore: "0",
        totalEnPer: "0",
        totalRecordings: "0",
        totalStrengths: "0",
        totalOpportunities: "0"
      },
      demoAttempts: userDoc.exists() ? (userData.demoAttempts !== undefined ? userData.demoAttempts : 3) : 3,
      lastDemoAttempt: userDoc.exists() ? userData.lastDemoAttempt || null : null,
      uploadAttempts: userDoc.exists() ? (userData.uploadAttempts !== undefined ? userData.uploadAttempts : 3) : 3,
      lastUploadAttempt: userDoc.exists() ? userData.lastUploadAttempt || null : null
    };

    await setDoc(userRef, updatedUserData, { merge: true });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, loginForm.email, loginForm.password);
      const user = userCredential.user;
      
      await createOrUpdateUser(user);
      navigate("/dashboard");
    } catch (error: any) {
      console.error(error);
      if (error.code === 'auth/invalid-credential') {
        alert("Invalid email or password. Please try again.");
      } else if (error.code === 'auth/user-not-found') {
        alert("No account found with this email. Please sign up.");
      } else {
        alert("Login failed. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, signupForm.email, signupForm.password);
      const user = userCredential.user;
      
      await createOrUpdateUser(user, signupForm.name);
      navigate("/dashboard");
    } catch (error: any) {
      console.error(error);
      if (error.code === 'auth/email-already-in-use') {
        alert("This email is already registered. Please login instead.");
        setMode("login");
        setLoginForm(prev => ({ ...prev, email: signupForm.email }));
      } else if (error.code === 'auth/weak-password') {
        alert("Password should be at least 6 characters.");
      } else {
        alert("Signup failed: " + error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setIsLoading(true);
      const userCredential = await signInWithPopup(auth, googleProvider);
      const user = userCredential.user;
      
      await createOrUpdateUser(user);
      navigate("/dashboard");
    } catch (error) {
      console.error(error);
      alert("Google login failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-indigo-200/40 to-purple-200/40 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-blue-200/40 to-indigo-200/40 rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10 flex min-h-screen">
        {/* Left side - Branding & Value Prop */}
        <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 bg-gradient-to-br from-indigo-600 to-purple-700 text-white">
          <div>
            {/* Logo */}
            <div className="flex items-center gap-3 mb-16">
              <div className="w-12 h-12 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
                <Mic className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold">Cyrano AI</span>
            </div>

            {/* Value proposition */}
            <div className="max-w-md">
              <h1 className="text-4xl font-bold mb-6 leading-tight">
                Real-Time AI Sales Coaching
              </h1>
              <p className="text-lg text-indigo-100 mb-12">
                Get instant feedback during calls. Improve objection handling, 
                close rate, and confidence with AI-powered coaching.
              </p>

              {/* Features list */}
              <div className="space-y-4">
                {[
                  "Real-time coaching during calls",
                  "Detect price objections instantly",
                  "Track talk-to-listen ratio",
                  "Post-call analytics & insights"
                ].map((feature, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-indigo-300 flex-shrink-0 mt-0.5" />
                    <span className="text-indigo-50">{feature}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Trust badge */}
          <div className="flex items-center gap-2 text-sm text-indigo-200">
            <Sparkles className="w-4 h-4" />
            <span>Trusted by 500+ sales professionals</span>
          </div>
        </div>

        {/* Right side - Auth Form */}
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="w-full max-w-md">
            {/* Mobile logo */}
            <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center">
                <Mic className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-700 bg-clip-text text-transparent">
                Cyrano AI
              </span>
            </div>

            <Card className="border-slate-200 shadow-xl shadow-slate-200/50">
              <CardHeader className="space-y-1 pb-4">
                <CardTitle className="text-2xl font-semibold">
                  {mode === "login" ? "Welcome back" : "Get started"}
                </CardTitle>
                <CardDescription className="text-base">
                  {mode === "login" 
                    ? "Sign in to your account to continue" 
                    : "Create your account and start improving today"}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Google Sign In */}
                <Button
                  variant="outline"
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isLoading}
                  className="w-full h-11 border-slate-300 hover:bg-slate-50"
                  size="lg"
                >
                  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                    <path
                      fill="currentColor"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="currentColor"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="currentColor"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="currentColor"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Continue with Google
                </Button>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <Separator />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-slate-500">Or continue with email</span>
                  </div>
                </div>

                {/* Email/Password Form */}
                {mode === "signup" && (
                  <form onSubmit={handleSignup} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="name" className="text-sm font-medium">
                        Full Name
                      </Label>
                      <Input
                        id="name"
                        type="text"
                        placeholder="John Doe"
                        required
                        value={signupForm.name}
                        onChange={(e) => setSignupForm({...signupForm, name: e.target.value})}
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-email" className="text-sm font-medium">
                        Email
                      </Label>
                      <Input
                        id="signup-email"
                        type="email"
                        placeholder="you@company.com"
                        required
                        value={signupForm.email}
                        onChange={(e) => setSignupForm({...signupForm, email: e.target.value})}
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-password" className="text-sm font-medium">
                        Password
                      </Label>
                      <Input
                        id="signup-password"
                        type="password"
                        placeholder="Create a strong password"
                        required
                        value={signupForm.password}
                        onChange={(e) => setSignupForm({...signupForm, password: e.target.value})}
                        className="h-11"
                      />
                      <p className="text-xs text-slate-500">
                        Minimum 6 characters
                      </p>
                    </div>
                    <Button
                      type="submit"
                      className="w-full h-11 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium"
                      disabled={isLoading}
                      size="lg"
                    >
                      {isLoading ? (
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Creating account...
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          Create Account
                          <ArrowRight className="w-4 h-4" />
                        </div>
                      )}
                    </Button>
                  </form>
                )}

                {mode === "login" && (
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-sm font-medium">
                        Email
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="you@company.com"
                        required
                        value={loginForm.email}
                        onChange={(e) => setLoginForm({...loginForm, email: e.target.value})}
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="password" className="text-sm font-medium">
                          Password
                        </Label>
                        <button
                          type="button"
                          className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                        >
                          Forgot?
                        </button>
                      </div>
                      <Input
                        id="password"
                        type="password"
                        placeholder="Enter your password"
                        required
                        value={loginForm.password}
                        onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                        className="h-11"
                      />
                    </div>
                    <Button
                      type="submit"
                      className="w-full h-11 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium"
                      disabled={isLoading}
                      size="lg"
                    >
                      {isLoading ? (
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Signing in...
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          Sign In
                          <ArrowRight className="w-4 h-4" />
                        </div>
                      )}
                    </Button>
                  </form>
                )}

                {/* Toggle mode */}
                <div className="text-center text-sm pt-2">
                  <span className="text-slate-600">
                    {mode === "login" ? "Don't have an account?" : "Already have an account?"}
                  </span>{" "}
                  <button
                    type="button"
                    onClick={() => setMode(mode === "login" ? "signup" : "login")}
                    className="text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    {mode === "login" ? "Sign up" : "Sign in"}
                  </button>
                </div>

                {/* Trust badges (signup only) */}
                {mode === "signup" && (
                  <div className="pt-4 border-t border-slate-200">
                    <div className="grid grid-cols-3 gap-3 text-xs text-center text-slate-600">
                      <div className="flex flex-col items-center gap-1">
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                        <span>3 Free Demos</span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                        <span>No Credit Card</span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                        <span>30s Setup</span>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Legal footer */}
            <p className="text-xs text-slate-500 text-center mt-6">
              By continuing, you agree to our{" "}
              <a href="/terms" className="text-indigo-600 hover:underline">Terms of Service</a>
              {" "}and{" "}
              <a href="/privacy" className="text-indigo-600 hover:underline">Privacy Policy</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;