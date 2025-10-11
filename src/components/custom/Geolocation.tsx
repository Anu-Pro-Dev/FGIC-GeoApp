"use client";
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";
import { useLanguage } from "@/context/LanguageContext";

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

// interface TranslationObject {
//   [key: string]: string | TranslationObject;
// }

interface Translations {
  loading?: string;
  welcome_to?: string;
  tagline?: string;
  version?: string;
  punch_in?: string;
  transaction_date?: string;
  transaction_time?: string;
  punch_in_success?: string;
  punch_in_message?: string;
  toastNotifications?: {
    session_error?: string;
    office_location_error?: string;
    location_error?: string;
    location_fetch_error?: string;
    cache_success?: string;
    user_error?: string;
    user_parse_error?: string;
    geolocation_error?: string;
    user_denied?: string;
    servertime_error?: string;
    loc_time_error?: string;
    geofence_error?: string;
    punch_success?: string;
    punch_error?: string;
    punch_process_error?: string;
  };
  buttons?: {
    punch_in?: string;
    close?: string;
  };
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
  // const userAgent = navigator.userAgent.toLowerCase();
  // if (/mobile|android|iphone|ipad|tablet/.test(userAgent)) return 102;
  // if (userAgent.includes("chrome")) return 103;
  // if (userAgent.includes("firefox")) return 104;
  // if (userAgent.includes("safari") && !userAgent.includes("chrome")) return 105;
  // if (userAgent.includes("edge")) return 106;
  return 5;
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
  const { translations } = useLanguage();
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

  // Memoize translations to prevent useEffect dependencies from changing
  const t = useMemo(() => translations || {} as Translations, [translations]);
  const toastT = useMemo(() => translations?.toastNotifications || {} as NonNullable<Translations['toastNotifications']>, [translations?.toastNotifications]);

  const handleCloseModal = () => setShowSuccessModal(false);

  // Helper function to handle authentication errors
  const handleAuthError = useCallback(() => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('login-time');
    localStorage.removeItem('userData');
    localStorage.removeItem('rememberedUsername');
    localStorage.setItem('rememberMe', 'false');
    toast.error(toastT.session_error || "Session expired. Please login again.");
    router.replace("/");
  }, [router, toastT.session_error]);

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
        if (locations.length === 0) {
          toast.error(toastT.office_location_error || "No office locations found.");
        }
      } else {
        toast.error(toastT.location_error || "Failed to load locations.");
      }
    } catch (error) {
      console.error(error);
      toast.error(toastT.location_fetch_error || "Error fetching locations.");
    } finally {
      setIsLoadingLocations(false);
    }
  }, [handleAuthError, toastT.office_location_error, toastT.location_error, toastT.location_fetch_error]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (localStorage.getItem("showLocationToast")) {
      toast(toastT.cache_success || "⚠️ You cleared the cache. To reset Location Permission, please check browser settings manually.", { duration: 5000 });
      localStorage.removeItem("showLocationToast");
    }

    const storedUserData = localStorage.getItem("userData");
    if (!storedUserData) {
      toast.error(toastT.user_error || "User data not found.");
      router.push("/");
      return;
    }

    try {
      const userData = JSON.parse(storedUserData);
      setRadius(Number(userData.radius) || 5000);
      fetchLocations();
    } catch (error) {
      console.error(error);
      toast.error(toastT.user_parse_error || "Error parsing user data.");
    }
  }, [router, fetchLocations, toastT.cache_success, toastT.user_error, toastT.user_parse_error]);

  useEffect(() => {
    if (!navigator.geolocation) {
      toast.error(toastT.geolocation_error || "Geolocation is not supported.");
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
          toast.error(toastT.user_denied || "User denied Geolocation. Enable it from browser settings.");
          locationErrorShown.current = true;
        }
      },
      { enableHighAccuracy: true }
    );

    return () => navigator.geolocation.clearWatch(watcher);
  }, [officeCoordinates, radius, toastT.geolocation_error, toastT.user_denied]);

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
        toast.error(toastT.servertime_error || "Failed to fetch server time.");
      }
    };
    fetchServerTime();
  }, [handleAuthError, toastT.servertime_error]);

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
  
  const handlePunch = async () => {
    if (!userLocation || !serverTimeData) {
      toast.error(toastT.loc_time_error || "Location or server time not available. Please try again.");
      return;
    }
    
    if (officeCoordinates.length === 0) {
      toast.error(toastT.office_location_error || "No office locations found.");
      return;
    }

    const matchedOffice = officeCoordinates.find((office) => getDistance(userLocation.lat, userLocation.lng, office.lat, office.lng) <= radius);
    if (!matchedOffice) {
      const distances = officeCoordinates.map((office) => ({ ...office, distance: getDistance(userLocation.lat, userLocation.lng, office.lat, office.lng) }));
      const closest = distances.reduce((prev, curr) => (prev.distance < curr.distance ? prev : curr));
      toast.error(`${toastT.geofence_error || "You are outside allowed area. Closest:"} ${closest.name} (${closest.distance.toFixed(0)}m, max ${radius}m)`);
      setIsOutsideGeofence(true);
      return;
    }

    // Get current employee number
    const userDataStr = localStorage.getItem("userData");
    const userData = userDataStr ? JSON.parse(userDataStr) : {};
    const employeeNumber = userData.employeenumber;
    if (!employeeNumber) {
      toast.error(toastT.user_error || "User data not found.");
      return;
    }

    // Get punch history object from localStorage
    const punchHistoryStr = localStorage.getItem("punchHistory");
    const punchHistory = punchHistoryStr ? JSON.parse(punchHistoryStr) : {};

    // Get last punch date for this employee
    const lastPunchDate = punchHistory[employeeNumber];

    // Today's date (YYYY-MM-DD)
    const todayDate = new Date().toISOString().slice(0, 10);

    if (lastPunchDate === todayDate) {
      toast.error("You have already punched in today.");
      return;
    }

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
        // Update punch history for this employee
        punchHistory[employeeNumber] = todayDate;
        localStorage.setItem("punchHistory", JSON.stringify(punchHistory));
        toast.success(toastT.punch_success || "Punch Successful.");
      } else {
        toast.error(toastT.punch_error || "Failed to record punch.");
      }
    } catch (error) {
      console.error('Punch error:', error);
      toast.error(toastT.punch_process_error || "Error processing punch.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center relative">
      <div className="w-full z-10" style={{ height: "500px", width: "100%" }}>
        {isLoadingLocations && (
          <div className="absolute top-4 right-4 bg-white p-2 rounded shadow-lg z-[1001]">
            <span className="text-sm">{t.loading || "Loading"} {toastT.location_error || "locations"}...</span>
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

        <PunchForm 
          transactionDate={transactionDate} 
          transactionTime={transactionTime} 
          isLoading={isLoading} 
          handlePunch={handlePunch} 
          isOutsideGeofence={isOutsideGeofence}
          translations={translations}
        />

        {showSuccessModal && <SuccessModal handleCloseModal={handleCloseModal} translations={translations} />}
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
  translations: Translations | null;
}

const PunchForm = ({ transactionDate, transactionTime, isLoading, handlePunch, isOutsideGeofence, translations }: PunchFormProps) => {
  const t = useMemo(() => translations || {} as Translations, [translations]);
  const buttonsT = useMemo(() => translations?.buttons || {} as NonNullable<Translations['buttons']>, [translations?.buttons]);
  
  return (
    <form className="absolute bottom-0 sm:bottom-4 left-0 sm:left-4 bg-white bg-opacity-80 border p-5 rounded-md shadow-md w-full sm:w-[350px]" style={{ zIndex: 1000 }}>
      <h2 className="uppercase text-lg font-extrabold text-primary mb-3">
        {t.punch_in || "Punch In"}
      </h2>
      <div className="mb-2">
        <label className="block text-sm font-medium">
          {t.transaction_date || "Transaction Date"}
        </label>
        <Input type="date" value={transactionDate} disabled className="bg-gray-200 mb-2" step="1" />
      </div>
      <div className="mb-2">
        <label className="block text-sm font-medium">
          {t.transaction_time || "Transaction Time"}
        </label>
        <Input type="time" value={transactionTime} disabled className="bg-gray-200 mb-2" step="1" pattern="[0-9]{2}:[0-9]{2}:[0-9]{2}" />
      </div>
      {isOutsideGeofence && (
        <div className="mb-2 p-2 bg-red-100 border border-red-300 rounded text-red-700 text-sm">
          You are outside the allowed area for punching.
        </div>
      )}
      <Button 
        type="button" 
        size="lg" 
        onClick={handlePunch} 
        className="w-full mx-auto mt-2 bg-success text-white" 
        disabled={isLoading || isOutsideGeofence}
      >
        {isLoading 
          ? (t.loading || "Processing...") 
          : (buttonsT.punch_in || "Punch In")
        }
      </Button>
    </form>
  );
};

// SuccessModal component
interface SuccessModalProps {
  handleCloseModal: () => void;
  translations: Translations | null;
}

const SuccessModal = ({ handleCloseModal, translations }: SuccessModalProps) => {
  const t = useMemo(() => translations || {} as Translations, [translations]);
  const buttonsT = useMemo(() => translations?.buttons || {} as NonNullable<Translations['buttons']>, [translations?.buttons]);
  
  return (
    <div className="fixed top-0 left-0 flex justify-center items-center bg-opacity-50 bg-black w-full h-full z-[1000]">
      <div className="bg-white p-6 rounded-xl shadow-lg text-center max-w-sm mx-auto">
        <h2 className="text-lg font-bold mb-2">
          {t.punch_in_success || "Punched In Successfully!"}
        </h2>
        <p className="text-gray-600 mb-4">
          {t.punch_in_message || "You have successfully punched in!"}
        </p>
        <Button onClick={handleCloseModal} size="lg" className="w-full">
          {buttonsT.close || "Close"}
        </Button>
      </div>
    </div>
  );
};