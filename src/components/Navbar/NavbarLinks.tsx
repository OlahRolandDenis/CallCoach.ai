import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BarChart3, Mic } from "lucide-react";

const NavbarLinks: React.FC = () => {
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="hidden md:flex items-center gap-1">
      <Link to="/dashboard">
        <Button variant={isActive("/dashboard") ? "secondary" : "ghost"} size="sm">
          <BarChart3 className="mr-2 h-4 w-4" />
          Dashboard
        </Button>
      </Link>
      <Link to="/recordings">
        <Button variant={isActive("/recordings") ? "secondary" : "ghost"} size="sm">
          <Mic className="mr-2 h-4 w-4" />
          Recordings
        </Button>
      </Link>
    </div>
  );
};

export default NavbarLinks;

