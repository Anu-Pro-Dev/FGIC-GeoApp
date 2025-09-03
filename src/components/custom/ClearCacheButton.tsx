"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";

export default function ClearCacheButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);

  //Auto-clear timer based on login-time
  useEffect(() => {
    const loginTimeKey = "login-time";
    const CLEAR_CACHE_PERIOD = 7 * 24 * 60 * 60 * 1000; // 1 week in milliseconds

    const storedLoginTime = parseInt(localStorage.getItem(loginTimeKey) || "0", 10);
    if (!storedLoginTime) return;
  
    const now = Date.now();
    const timePassed = now - storedLoginTime;
  
    if (timePassed >= CLEAR_CACHE_PERIOD) {
      setShowModal(true);
    } else {
      const delay = CLEAR_CACHE_PERIOD - timePassed;
      const timer = setTimeout(() => {
        setShowModal(true);
      }, delay);
  
      return () => clearTimeout(timer);
    }
  }, []);  

  const handleClearCache = async () => {
    setLoading(true);

    try {
      
      //Set the flag BEFORE clearing everything
      localStorage.setItem("showLocationToast", "true");

      //Clear Local Storage (except the flag)
      const locationToast = localStorage.getItem("showLocationToast");
      localStorage.clear();
      if (locationToast) {
        localStorage.setItem("showLocationToast", locationToast);
      }
      
      //Clear Session Storage
      sessionStorage.clear();

      //Clear Cookies
      document.cookie.split(";").forEach((c) => {
        document.cookie = c
          .replace(/^ +/, "")
          .replace(/=.*/, `=;expires=${new Date(0).toUTCString()};path=/`);
      });

      //Clear Service Worker Caches
      if ("caches" in window) {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map((name) => caches.delete(name)));
      }

      //Show success message
      toast.success("Cache cleared successfully!");

      //Redirect
      setTimeout(() => {
        router.push("/");
      }, 1000);

    } catch (error) {
      console.error("Error clearing cache:", error);
      toast.error("Failed to clear cache. Please try again.");
    } finally {
      setLoading(false);
      setShowModal(false);
    }
  };

  return (
    <>
      {/* <button
        onClick={() => setShowModal(true)}
        disabled={loading}
        className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 bg-opacity-85 transition-all absolute right-3 top-3 z-[1000]"
      >
        {loading ? "Clearing..." : "Clear All Cache"}
      </button> */}

      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-[1001]">
          <div className="bg-white p-6 rounded-xl shadow-lg max-w-sm mx-auto text-center">
            <h2 className="text-lg font-bold mb-2">Clear Cache?</h2>
            <p className="text-gray-600 mb-4">Are you sure you want to clear all cache and storage data? This will log you out.</p>
            <div className="flex justify-center gap-3 pt-2">
                <Button
                    type="button"
                    size="lg"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 bg-gray-200 text-gray-700 hover:bg-gray-300 transition-all w-full"
                >
                    Cancel
                </Button>
                <Button
                    type="button"
                    size="lg"
                    onClick={handleClearCache}
                    className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 transition-all w-full"
                >
                    {loading ? "Clearing..." : "Confirm"}
                </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
