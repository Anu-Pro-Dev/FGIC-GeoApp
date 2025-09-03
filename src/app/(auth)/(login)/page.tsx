'use client';
import React, { useEffect, useState } from "react";
import { useRouter } from 'next/navigation';
import Head from 'next/head';
import Image from "next/legacy/image";
import LoginForm from "@/components/custom/LoginForm";

export default function Login() {
  const router = useRouter();
  const LOGOUT_PERIOD = 60 * 60 * 1000;
  const version = process.env.NEXT_PUBLIC_APP_VERSION;
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    // Only check authentication once when component mounts
    const checkAuth = () => {
      try {
        const userData = localStorage.getItem('userData');
        const loginTime = localStorage.getItem('login-time');
        
        if (userData && loginTime) {
          const now = Date.now();
          const timePassed = now - parseInt(loginTime, 10);
          
          if (timePassed < LOGOUT_PERIOD) {
            router.replace('/dashboard');
            return;
          } else {
            // Clean up expired session
            localStorage.removeItem('authToken');
            localStorage.removeItem('login-time');
            localStorage.removeItem('userData');
            localStorage.removeItem('rememberedUsername');
            localStorage.setItem('rememberMe', 'false');
          }
        }
      } catch (error) {
        console.error('Auth check error:', error);
      } finally {
        setIsChecking(false);
      }
    };

    // Small delay to ensure localStorage is available
    const timer = setTimeout(checkAuth, 100);
    return () => clearTimeout(timer);
  }, []); // Empty dependency array - only run once

  // Show loading or nothing while checking auth
  if (isChecking) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <link
          rel="preload"
          href="/_next/image?url=%2Fbg.webp&w=3840&q=75"
          as="image"
        />
      </Head>
      <main className="relative h-screen">
        <div className="main-container h-full flex flex-col-reverse sm:flex-row">
          <div className="flex flex-1 justify-center items-center">
            <div className="flex flex-col justify-center items-center p-5">
              <p className="uppercase text-sm font-extrabold text-secondary mb-2">Welcome to</p>
              <div className="transition-all">
                <Image
                  width={125}
                  height={55}
                  alt="logo"
                  src={`/ChronexaLogo.png`}
                />
              </div>
              <p className="text-sm font-medium text-text-secondary mt-2">Log In, Punch In, and Let Location Do the Rest!</p>
              <div className="py-5 w-full">
                <LoginForm />
              </div>
            </div>
          </div>
          <div className="flex flex-1 relative"> 
            <Image
              style={{zIndex: -1}}
              src={`/geolocationBG.jpg?v=${version}`}
              alt="Time Management"
              objectFit="cover"
              layout="fill"
              priority
            />
            <div className="flex w-full h-full bg-gradient-to-r from-[#F92D14] to-[#ED1B1A] opacity-10"></div>
          </div>
        </div>
      </main>
      <footer className="absolute bg-primary right-0 bottom-0 py-1 px-2 text-xs text-white w-1/2 text-center">Version: {version}</footer>
    </>
  );
}