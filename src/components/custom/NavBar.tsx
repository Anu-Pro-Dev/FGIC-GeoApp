"use client";
import React from "react";
import Link from "next/link";
import Image from "next/legacy/image";
import CountryDropdown from "@/widgets/CountryDropdown.widget";
import ProfileDropdown from "@/widgets/ProfileDropdown.widget";

function NavBar() {
  return (
    <div className="w-full h-[5em] bg-foreground relative item-center flex px-[1.5em]">
      <div className="flex flex-1">
        <Link href="/dashboard" className="transition-all flex gap-2 items-center">
          <Image
            width={125}
            height={55}
            alt="logo"
            src={`/ChronexaLogo.png`}
          />
        </Link>
      </div>
      <div className="nav-container w-full flex flex-1 justify-end">
        <div className="navbar-content flex items-center justify-end gap-5">
          <CountryDropdown/>
          <ProfileDropdown/>
        </div>
      </div>
    </div>
  );
}

export default NavBar;
