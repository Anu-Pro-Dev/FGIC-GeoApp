"use client";

import React, { useEffect } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";

const Geolocation = dynamic(() => import("@/components/custom/Geolocation"), {
  ssr: false,
});

function Dashboard() {
  const router = useRouter();

  useEffect(() => {
    document.title = "FGIC | Geolocation";
  }, []);

  useEffect(() => {
    const userData = localStorage.getItem('userData');
    const loginTime = localStorage.getItem('login-time');
    
    if (!userData || !loginTime) {
      router.replace('/');
      return;
    }
    
    const now = Date.now();
    const timePassed = now - parseInt(loginTime, 10);
    const LOGOUT_PERIOD = 60 * 60 * 1000; // 1 hour (same as in your login component)
    
    if (timePassed >= LOGOUT_PERIOD) {
      localStorage.removeItem('authToken');
      localStorage.removeItem('login-time');
      localStorage.removeItem('userData');
      localStorage.removeItem('rememberedUsername');
      localStorage.setItem('rememberMe', 'false');
      router.replace('/');
    }
  }, [router]);

  return (
    <div className="page-container w-full px-[1.5em] bg-foreground">
      <Geolocation />
    </div>
  );
}

export default Dashboard;