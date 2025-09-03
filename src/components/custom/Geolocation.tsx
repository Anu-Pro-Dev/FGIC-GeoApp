"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";
import ClearCacheButton from "@/components/custom/ClearCacheButton";

// Type definitions
interface ApiLocationData {
  location_id: number;
  location_eng: string;
  location_code: string;
  geolocation: string;
}

interface ProcessedLocation {
  id: number;
  lat: number;
  lng: number;
  name: string;
  code: string;
}

interface ApiResponse {
  success: boolean;
  data: ApiLocationData[];
}

// Custom marker icon for user location
const userMarkerIcon = new L.Icon({
  iconUrl: "/icons/marker-icon.png",
  shadowUrl: "/icons/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Distance calculation
const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const R = 6371e3;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// Device ID detection
const getDeviceId = () => {
  const userAgent = navigator.userAgent.toLowerCase();
  if (/mobile|android|iphone|ipad|tablet/.test(userAgent)) return 102;
  if (userAgent.includes("chrome")) return 103;
  if (userAgent.includes("firefox")) return 104;
  if (userAgent.includes("safari") && !userAgent.includes("chrome")) return 105;
  if (userAgent.includes("edge")) return 106;
  return 101;
};

// Helper function to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem("authToken");
  return {
    "accept": "application/json",
    "Content-Type": "application/json",
    ...(token && { "Authorization": `Bearer ${token}` })
  };
};

// Center map smoothly
const CenterMap = ({ userLocation }: { userLocation: { lat: number; lng: number } | null }) => {
  const map = useMap();
  useEffect(() => {
    if (userLocation) map.flyTo([userLocation.lat, userLocation.lng], 13, { animate: true, duration: 1.5 });
  }, [userLocation, map]);
  return null;
};

export default function PunchInOutMap() {
  const router = useRouter();
  const locationErrorShown = useRef(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [officeCoordinates, setOfficeCoordinates] = useState<ProcessedLocation[]>([]);
  const [radius, setRadius] = useState<number>(5000);
  const [transactionDate, setTransactionDate] = useState("");
  const [transactionTime, setTransactionTime] = useState("");
  const [serverTimeData, setServerTimeData] = useState<{ time: string; timeZone: string } | null>(null);
  const [isOutsideGeofence, setIsOutsideGeofence] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [liveServerTime, setLiveServerTime] = useState<Date | null>(null);
  const [isLoadingLocations, setIsLoadingLocations] = useState(false);

  const handleCloseModal = () => setShowSuccessModal(false);

  // Helper function to handle authentication errors
  const handleAuthError = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('login-time');
    localStorage.removeItem('userData');
    localStorage.removeItem('rememberedUsername');
    localStorage.setItem('rememberMe', 'false');
    toast.error("Session expired. Please login again.");
    router.replace("/");
  };

  // Fetch locations
  const fetchLocations = useCallback(async () => {
    setIsLoadingLocations(true);
    try {
      const response = await fetch("http://localhost:8000/location", {
        method: "GET",
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        if (response.status === 401) {
          handleAuthError();
          return;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result: ApiResponse = await response.json();

      if (result.success && result.data) {
        const locations: ProcessedLocation[] = result.data
          .map((loc) => {
            if (!loc.geolocation) return null;
            const coords = loc.geolocation.split(",").map((c) => parseFloat(c.trim()));
            if (coords.length !== 2 || coords.some(isNaN)) return null;
            return { id: loc.location_id, lat: coords[0], lng: coords[1], name: loc.location_eng || "Unknown", code: loc.location_code || "N/A" };
          })
          .filter((loc): loc is ProcessedLocation => loc !== null);

        setOfficeCoordinates(locations);
        if (locations.length === 0) toast.error("No valid office locations found");
      } else toast.error("Failed to load locations");
    } catch (error) {
      console.error(error);
      toast.error("Error fetching locations");
    } finally {
      setIsLoadingLocations(false);
    }
  }, [router]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (localStorage.getItem("showLocationToast")) {
      toast("⚠️ You cleared the cache. To reset Location Permission, please check browser settings manually.", { duration: 5000 });
      localStorage.removeItem("showLocationToast");
    }

    const storedUserData = localStorage.getItem("userData");
    if (!storedUserData) {
      toast.error("No user data found.");
      router.push("/");
      return;
    }

    try {
      const userData = JSON.parse(storedUserData);
      setRadius(Number(userData.radius) || 5000);
      fetchLocations();
    } catch (error) {
      console.error(error);
      toast.error("Error processing user data.");
    }
  }, [router, fetchLocations]);

  useEffect(() => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported.");
      return;
    }

    const watcher = navigator.geolocation.watchPosition(
      (position) => {
        const newLoc = { lat: position.coords.latitude, lng: position.coords.longitude };
        setUserLocation(newLoc);

        if (officeCoordinates.length > 0) {
          const isInside = officeCoordinates.some((office) => getDistance(newLoc.lat, newLoc.lng, office.lat, office.lng) <= radius);
          setIsOutsideGeofence(!isInside);
        } else setIsOutsideGeofence(false);
      },
      (error) => {
        if (!locationErrorShown.current) {
          console.log(error);
          toast.error("User denied Geolocation. Enable it from browser settings.");
          locationErrorShown.current = true;
        }
      },
      { enableHighAccuracy: true }
    );

    return () => navigator.geolocation.clearWatch(watcher);
  }, [officeCoordinates, radius]);

  // Server time fetch
  useEffect(() => {
    const fetchServerTime = async () => {
      try {
        const res = await fetch("http://localhost:8000/systime/autozone", { 
          method: "GET", 
          headers: getAuthHeaders()
        });
        
        if (!res.ok) {
          if (res.status === 401) {
            handleAuthError();
            return;
          }
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        
        const now = new Date();
        const localTimeString = now.toISOString().slice(0, 19);
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        setServerTimeData({ time: localTimeString, timeZone });
        setTransactionDate(localTimeString.split("T")[0]);
        setTransactionTime(now.toLocaleTimeString("en-GB", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" }));
        setLiveServerTime(now);
      } catch (error) {
        console.error(error);
        toast.error("Error fetching time.");
      }
    };
    fetchServerTime();
  }, [router]);

  // Live time update
  useEffect(() => {
    if (!liveServerTime) return;
    const interval = setInterval(() => {
      setLiveServerTime((prev) => {
        if (!prev) return new Date();
        const newTime = new Date(prev.getTime() + 1000);
        const localTimeString = newTime.toISOString().slice(0, 19);
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        setServerTimeData({ time: localTimeString, timeZone });
        setTransactionTime(newTime.toLocaleTimeString("en-GB", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" }));
        return newTime;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [liveServerTime]);

  // const handlePunch = async () => {
  //   if (!userLocation || !serverTimeData) return toast.error("Location or server time not available.");
  //   if (officeCoordinates.length === 0) return toast.error("No office locations found.");

  //   const matchedOffice = officeCoordinates.find((office) => getDistance(userLocation.lat, userLocation.lng, office.lat, office.lng) <= radius);
  //   if (!matchedOffice) {
  //     const distances = officeCoordinates.map((office) => ({ ...office, distance: getDistance(userLocation.lat, userLocation.lng, office.lat, office.lng) }));
  //     const closest = distances.reduce((prev, curr) => (prev.distance < curr.distance ? prev : curr));
  //     toast.error(`You are outside allowed area. Closest: ${closest.name} (${closest.distance.toFixed(0)}m, max ${radius}m)`);
  //     setIsOutsideGeofence(true);
  //     return;
  //   }

  //   const userDataStr = localStorage.getItem("userData");
  //   const userData = userDataStr ? JSON.parse(userDataStr) : {};
  //   if (!userData.employeenumber) return toast.error("User data not found.");

  //   setIsLoading(true);
  //   try {
  //     // Get current UAE local time
  //     const now = new Date();
  //     const uaeTime = new Date(now.toLocaleString("en-US", {timeZone: "Asia/Dubai"}));
      
  //     // Format as YYYY-MM-DD HH:MM:SS.mmm for database (DATETIME format)
  //     const year = uaeTime.getFullYear();
  //     const month = String(uaeTime.getMonth() + 1).padStart(2, '0');
  //     const day = String(uaeTime.getDate()).padStart(2, '0');
  //     const hours = String(uaeTime.getHours()).padStart(2, '0');
  //     const minutes = String(uaeTime.getMinutes()).padStart(2, '0');
  //     const seconds = String(uaeTime.getSeconds()).padStart(2, '0');
  //     const milliseconds = String(uaeTime.getMilliseconds()).padStart(3, '0');
      
  //     const formattedTime = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}.${milliseconds}`;

  //     console.log('UAE Local time for DB (DATETIME format):', formattedTime);

  //     const payload = {
  //       employee_id: userData.employeenumber,
  //       transaction_time: formattedTime,
  //       reason: "IN",
  //       remarks: "Punch IN through geolocation app",
  //       device_id: getDeviceId(),
  //       user_entry_flag: true,
  //       created_id: userData.employeenumber,
  //       last_updated_id: userData.employeenumber,
  //       geolocation: `${userLocation.lat},${userLocation.lng}`,
  //     };

  //     const response = await fetch("http://localhost:8000/employeeEventTransaction/add", {
  //       method: "POST",
  //       headers: getAuthHeaders(),
  //       body: JSON.stringify(payload),
  //     });
      
  //     if (!response.ok) {
  //       if (response.status === 401) {
  //         handleAuthError();
  //         return;
  //       }
  //       throw new Error(`HTTP error! status: ${response.status}`);
  //     }
      
  //     const result = await response.json();
  //     if (response.ok) {
  //       // Update display time with current UAE time
  //       const displayTime = uaeTime.toLocaleTimeString("en-GB", { 
  //         hour12: false, 
  //         hour: "2-digit", 
  //         minute: "2-digit", 
  //         second: "2-digit" 
  //       });
  //       setTransactionTime(displayTime);
  //       setShowSuccessModal(true);
  //       localStorage.setItem("userData", JSON.stringify({ ...userData, lastTransaction: { id: result.id || Date.now(), date: formattedTime, type: "IN" } }));
  //       toast.success(result.message || "Punch successful.");
  //     } else {
  //       toast.error(result.message || result.error || "Failed to record punch.");
  //     }
  //   } catch (error) {
  //     console.error(error);
  //     toast.error("Error processing punch.");
  //   } finally {
  //     setIsLoading(false);
  //   }
  // };
  
  const handlePunch = async () => {
    if (!userLocation || !serverTimeData) return toast.error("Location or server time not available.");
    if (officeCoordinates.length === 0) return toast.error("No office locations found.");

    const matchedOffice = officeCoordinates.find((office) => getDistance(userLocation.lat, userLocation.lng, office.lat, office.lng) <= radius);
    if (!matchedOffice) {
      const distances = officeCoordinates.map((office) => ({ ...office, distance: getDistance(userLocation.lat, userLocation.lng, office.lat, office.lng) }));
      const closest = distances.reduce((prev, curr) => (prev.distance < curr.distance ? prev : curr));
      toast.error(`You are outside allowed area. Closest: ${closest.name} (${closest.distance.toFixed(0)}m, max ${radius}m)`);
      setIsOutsideGeofence(true);
      return;
    }

    const userDataStr = localStorage.getItem("userData");
    const userData = userDataStr ? JSON.parse(userDataStr) : {};
    if (!userData.employeenumber) return toast.error("User data not found.");

    setIsLoading(true);
    try {
      // Get fresh server time before making the transaction
      const serverTimeResponse = await fetch("http://localhost:8000/systime/autozone", { 
        method: "GET", 
        headers: getAuthHeaders()
      });
      
      if (!serverTimeResponse.ok) {
        if (serverTimeResponse.status === 401) {
          handleAuthError();
          return;
        }
        throw new Error(`HTTP error! status: ${serverTimeResponse.status}`);
      }
      
      const serverTime = await serverTimeResponse.json();
      console.log('Server time response:', serverTime);
      
      // Use the exact server time format
      const payload = {
        employee_id: userData.employeenumber,
        transaction_time: serverTime.time, // Use exact server time: "2025-09-04T02:56:48.535+04:00"
        reason: "IN",
        remarks: "Punch IN through geolocation app",
        device_id: getDeviceId(),
        user_entry_flag: true,
        created_id: userData.employeenumber,
        last_updated_id: userData.employeenumber,
        geolocation: `${userLocation.lat},${userLocation.lng}`,
      };

      console.log('Payload being sent:', payload);

      const response = await fetch("http://localhost:8000/employeeEventTransaction/add", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          handleAuthError();
          return;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      console.log('Transaction result:', result);
      
      if (response.ok) {
        // Update display with current time for UI
        const now = new Date();
        const displayTime = now.toLocaleTimeString("en-GB", { 
          hour12: false, 
          hour: "2-digit", 
          minute: "2-digit", 
          second: "2-digit" 
        });
        setTransactionTime(displayTime);
        setShowSuccessModal(true);
        localStorage.setItem("userData", JSON.stringify({ 
          ...userData, 
          lastTransaction: { 
            id: result.id || Date.now(), 
            date: serverTime.time, 
            type: "IN" 
          } 
        }));
        toast.success(result.message || "Punch successful.");
      } else {
        toast.error(result.message || result.error || "Failed to record punch.");
      }
    } catch (error) {
      console.error('Punch error:', error);
      toast.error("Error processing punch.");
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <div className="flex flex-col items-center justify-center relative">
      <div className="w-full z-10" style={{ height: "500px", width: "100%" }}>
        <ClearCacheButton />
        {isLoadingLocations && (
          <div className="absolute top-4 right-4 bg-white p-2 rounded shadow-lg z-[1001]">
            <span className="text-sm">Loading locations...</span>
          </div>
        )}
        <MapContainer
          center={officeCoordinates.length > 0 ? [officeCoordinates[0].lat, officeCoordinates[0].lng] : userLocation ? [userLocation.lat, userLocation.lng] : [25.342771, 55.391027]}
          zoom={13}
          style={{ height: "500px", width: "100%", margin: "0 auto", borderRadius: "10px" }}
          className="shadow-lg rounded-lg overflow-hidden border border-gray-300"
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {userLocation && <CenterMap userLocation={userLocation} />}
          {userLocation && (
            <Marker position={userLocation} icon={userMarkerIcon}>
              <Popup>
                <div>
                  <strong>Your Current Location</strong>
                  <br />
                  <span>Latitude: {userLocation.lat.toFixed(6)}</span>
                  <br />
                  <span>Longitude: {userLocation.lng.toFixed(6)}</span>
                </div>
              </Popup>
            </Marker>
          )}
          {officeCoordinates.map((office) => (
            <Circle
              key={`circle-${office.id}`}
              center={[office.lat, office.lng]}
              radius={radius}
              pathOptions={{ color: isOutsideGeofence ? "#F92D14" : "#22C55E", fillColor: isOutsideGeofence ? "#F92D14" : "#22C55E", fillOpacity: 0.2, opacity: 0.8, weight: 3 }}
            />
          ))}
        </MapContainer>

        <PunchForm transactionDate={transactionDate} transactionTime={transactionTime} isLoading={isLoading} handlePunch={handlePunch} isOutsideGeofence={isOutsideGeofence} />

        {showSuccessModal && <SuccessModal handleCloseModal={handleCloseModal} />}
      </div>
    </div>
  );
}

// PunchForm component
interface PunchFormProps {
  transactionDate: string;
  transactionTime: string;
  isLoading: boolean;
  handlePunch: () => void;
  isOutsideGeofence: boolean;
}

const PunchForm = ({ transactionDate, transactionTime, isLoading, handlePunch, isOutsideGeofence }: PunchFormProps) => (
  <form className="absolute bottom-0 sm:bottom-4 left-0 sm:left-4 bg-white bg-opacity-80 border p-5 rounded-md shadow-md w-full sm:w-[350px]" style={{ zIndex: 1000 }}>
    <h2 className="uppercase text-lg font-extrabold text-primary mb-3">Punch In</h2>
    <div className="mb-2">
      <label className="block text-sm font-medium">Transaction Date</label>
      <Input type="date" value={transactionDate} disabled className="bg-gray-200 mb-2" step="1" />
    </div>
    <div className="mb-2">
      <label className="block text-sm font-medium">Transaction Time</label>
      <Input type="time" value={transactionTime} disabled className="bg-gray-200 mb-2" step="1" pattern="[0-9]{2}:[0-9]{2}:[0-9]{2}" />
    </div>
    {isOutsideGeofence && (
      <div className="mb-2 p-2 bg-red-100 border border-red-300 rounded text-red-700 text-sm">You are outside the allowed area for punching.</div>
    )}
    <Button type="button" size="lg" onClick={handlePunch} className="w-full mx-auto mt-2 bg-success text-white" disabled={isLoading || isOutsideGeofence}>
      {isLoading ? "Processing..." : "Punch In"}
    </Button>
  </form>
);

// SuccessModal component
const SuccessModal = ({ handleCloseModal }: { handleCloseModal: () => void }) => (
  <div className="fixed top-0 left-0 flex justify-center items-center bg-opacity-50 bg-black w-full h-full z-[1000]">
    <div className="bg-white p-6 rounded-xl shadow-lg text-center max-w-sm mx-auto">
      <h2 className="text-lg font-bold mb-2">Punched In Successfully!</h2>
      <p className="text-gray-600 mb-4">You have successfully punched in!</p>
      <Button onClick={handleCloseModal} size="lg" className="w-full">
        Close
      </Button>
    </div>
  </div>
);
