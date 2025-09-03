"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
  Button,
} from "@nextui-org/react";
import { LogoutIcon } from "@/lib/svg/icons";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";

// Helper function to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem("authToken");
  return {
    "accept": "application/json",
    "Content-Type": "application/json",
    ...(token && { "Authorization": `Bearer ${token}` })
  };
};

function ProfileDropdown() {
  const [employeeInitial, setEmployeeInitial] = useState<string>("");
  const [employeeNumber, setEmployeeNumber] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const router = useRouter();

  useEffect(() => {
    const storedUserData = localStorage.getItem("userData");

    if (!storedUserData) {
      router.push("/");
      return;
    }

    try {
      const userData = JSON.parse(storedUserData);
      if (
        userData?.employeename &&
        userData?.username &&
        userData?.employeenumber
      ) {
        setEmployeeInitial(userData.employeename.charAt(0).toUpperCase());
        setEmployeeNumber(userData.employeenumber);
        setUserName(userData.username);
      } else {
        toast.error("Invalid user data");
      }
    } catch {
      toast.error("Error parsing user data.");
    }
  }, [router]);

  const handleLogout = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    if (!employeeNumber || !userName) {
      toast.error("Missing employee number or username for logout.");
      setIsLoggingOut(false);
      return;
    }

    try {
      const response = await fetch("http://localhost:8000/auth/logout", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          employeenumber: employeeNumber,
          username: userName
        })
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.message || "Logout failed");
        return;
      }

      // Clear storage
      localStorage.removeItem("userData");
      localStorage.removeItem("login-time");
      sessionStorage.removeItem("sessionData");
      localStorage.removeItem("authToken");

      toast.success("Logged out successfully");
      router.push("/");
    } catch {
      toast.error("An error occurred during logout.");
    } finally {
      setIsLoggingOut(false);
    }
  }, [employeeNumber, userName, router, isLoggingOut]);

  useEffect(() => {
    const loginTimeKey = "login-time";
    const TEN_MINUTES = 10 * 60 * 1000;

    const storedLoginTime = parseInt(localStorage.getItem(loginTimeKey) || "0", 10);
    if (!storedLoginTime) return;

    const now = Date.now();
    const timePassed = now - storedLoginTime;

    if (timePassed >= TEN_MINUTES) {
      handleLogout(); // Immediate logout
    } else {
      const delay = TEN_MINUTES - timePassed;
      const timer = setTimeout(() => {
        handleLogout();
      }, delay);

      return () => clearTimeout(timer);
    }
  }, [handleLogout]);

  return (
    <Dropdown placement="bottom-start">
      <DropdownTrigger>
        <Button
          disableRipple
          isLoading={false}
          variant="light"
          className="outline-none overflow-visible p-0 min-w-0"
        >
          <div className="navbar-profile flex items-center h-full">
            <div className="navbar-profile-letter relative w-10 h-10 rounded-full bg-backdrop flex justify-center items-center">
              <div className="text-primary font-bold text-base">{employeeInitial}</div>
            </div>
          </div>
        </Button>
      </DropdownTrigger>
      <DropdownMenu
        aria-label="User Menu"
        disabledKeys={isLoggingOut ? ["logout"] : []}
        className="p-0 bg-foreground w-[200px] shadow-dropdown rounded-md overflow-visible"
      >
        <DropdownItem
          className="p-3 text-sm text-text-primary hover:text-primary hover:bg-backdrop"
          key="logout"
          startContent={LogoutIcon()}
          onPress={handleLogout}
        >
          Logout
        </DropdownItem>
      </DropdownMenu>
    </Dropdown>
  );
}

export default ProfileDropdown;