import React from "react";
import { Link } from "react-router-dom";
import { Mic } from "lucide-react";

const NavbarLogo: React.FC = () => {
  return (
    <Link to="/dashboard" className="flex items-center gap-2 font-bold text-xl text-foreground">
      <div className="w-8 h-8 rounded-lg bg-hero-gradient flex items-center justify-center shadow-sm">
        <Mic className="w-5 h-5 text-white" />
      </div>
      CallCoach.ai
    </Link>
  );
};

export default NavbarLogo;

