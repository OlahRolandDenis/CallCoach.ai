import React from "react";
import NavbarLogo from "./NavbarLogo";
import NavbarLinks from "./NavbarLinks";
import NavbarUserMenu from "./NavbarUserMenu";

const Navbar: React.FC = () => {
  return (
    <nav className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50 shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <NavbarLogo />
          <NavbarLinks />
          <NavbarUserMenu />
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

