// src/pages/Login/Login.tsx
import LoginHeader from "./LoginHeader";
import LoginTabs from "./LoginTabs";

const Login = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-secondary/5 p-4">
      <div className="absolute inset-0 bg-grid-pattern opacity-5" />

      <div className="w-full max-w-md relative z-10">
        <LoginHeader />
        <LoginTabs />
      </div>
    </div>
  );
};

export default Login;

