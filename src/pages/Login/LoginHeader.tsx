// src/pages/Login/components/LoginHeader.tsx
import { Mic } from "lucide-react";

const LoginHeader = () => {
  return (
    <div className="text-center mb-8">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-hero-gradient shadow-card-lg mb-4">
        <Mic className="w-8 h-8 text-white" />
      </div>
      <h1 className="text-3xl font-bold tracking-tight">CoachIQ</h1>
      <p className="text-muted-foreground mt-2">
        Sales Coaching Intelligence Platform
      </p>
    </div>
  );
};

export default LoginHeader;

