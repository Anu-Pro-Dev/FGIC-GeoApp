"use client";

import React, { useEffect } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import Head from "next/head";

const Geolocation = dynamic(() => import("@/components/custom/Geolocation"), {
  ssr: false,
});

function Dashboard() {
  const router = useRouter();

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
    <>
      <Head>
        <title>Dashboard - Chronexa</title>
        <meta name="description" content="Chronexa time management dashboard - Track your attendance and manage your time efficiently." />
      </Head>
      <div className="page-container w-full px-[1.5em] bg-foreground">
        <Geolocation />
      </div>
    </>
  );
}

export default Dashboard;