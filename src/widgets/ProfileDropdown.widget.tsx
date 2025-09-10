"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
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
import { useLanguage } from "@/context/LanguageContext";
import { Translations } from "@/types/translations";

interface UserData {
  employeename?: string;
  username?: string;
  employeenumber?: string;
  [key: string]: string | number | boolean | object | undefined;
}

interface LogoutResponse {
  success?: boolean;
  message?: string;
  [key: string]: string | number | boolean | object | undefined;
}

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
  const { translations } = useLanguage();

  // Use centralized type - no more 'any' types!
  const t = useMemo(() => translations || {} as Partial<Translations>, [translations]);
  const toastT = useMemo<Partial<Translations["toastNotifications"]>>(
    () => t.toastNotifications || {},
    [t.toastNotifications]
  );

  useEffect(() => {
    const storedUserData = localStorage.getItem("userData");

    if (!storedUserData) {
      router.push("/");
      return;
    }

    try {
      const userData: UserData = JSON.parse(storedUserData);
      if (
        userData?.employeename &&
        userData?.username &&
        userData?.employeenumber
      ) {
        setEmployeeInitial(userData.employeename.charAt(0).toUpperCase());
        setEmployeeNumber(userData.employeenumber);
        setUserName(userData.username);
      } else {
        toast.error(toastT.invalid_user || "Invalid user data.");
      }
    } catch {
      toast.error(toastT.user_parse_error || "Error parsing user data.");
    }
  }, [router, toastT.invalid_user, toastT.user_parse_error]);

  const handleLogout = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    if (!employeeNumber || !userName) {
      toast.error(toastT.missing_credentials || "Missing employee number or username for logout.");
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

      const data: LogoutResponse = await response.json();
      console.log("Logout response:", data); // Use the response to avoid unused variable warning

      if (!response.ok) {
        toast.error(toastT.logout_error || "Logout failed.");
        return;
      }

      // Clear storage
      localStorage.removeItem("userData");
      localStorage.removeItem("login-time");
      sessionStorage.removeItem("sessionData");
      localStorage.removeItem("authToken");

      toast.success(toastT.logout_success || "Logout successful!");
      router.push("/");
    } catch {
      toast.error(toastT.logout_failed || "An error occurred during logout.");
    } finally {
      setIsLoggingOut(false);
    }
  }, [
    employeeNumber, 
    userName, 
    router, 
    isLoggingOut, 
    toastT.missing_credentials,
    toastT.logout_error,
    toastT.logout_success,
    toastT.logout_failed
  ]);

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
          {t.logout || "Logout"}
        </DropdownItem>
      </DropdownMenu>
    </Dropdown>
  );
}

export default ProfileDropdown;