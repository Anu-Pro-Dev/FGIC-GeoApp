"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ThemeProvider } from "next-themes";
import { Nunito_Sans } from "next/font/google";
import "@/app/globals.css";
import Header from "@/components/custom/NavBar";
import { LanguageProvider } from "@/context/LanguageContext";
import { Toaster } from "react-hot-toast";

const nunitoSans = Nunito_Sans({
  variable: "--font-nunito_sans",
  subsets: ["latin", "latin-ext"],
  weight: ["200", "300", "400", "500", "600", "700", "800", "900", "1000"],
});

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();

  useEffect(() => {
    const CURRENT_VERSION = process.env.NEXT_PUBLIC_APP_VERSION;

    const checkForUpdate = async () => {
      try {
        const res = await fetch('/version.json', { cache: 'no-store' });
        const data = await res.json();

        if (data.version && data.version !== CURRENT_VERSION) {
          console.log('New version detected. Reloading...');
          caches.keys().then((names) => {
          for (const name of names) caches.delete(name);
          }).finally(() => {
            window.location.reload();
          });
        }
      } catch (err) {
        console.error('Version check failed', err);
      }
    };

    checkForUpdate();
    // Optional polling every 5 minutes:
    // const interval = setInterval(checkForUpdate, 300000);
    // return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const userData = localStorage.getItem("userData");
    if (!userData) {
      router.replace("/");
    }
  }, [router]);

  return (
      <html suppressHydrationWarning={true}>
        <body className={nunitoSans.className} suppressHydrationWarning={true}>
          <LanguageProvider>
            <ThemeProvider attribute="data-theme" disableTransitionOnChange defaultTheme="light">
              <Toaster 
                position="top-right"
                toastOptions={{
                  style: {
                    background: '#343434',
                    color: '#fff',
                    fontSize: '14px',
                    padding: '8px 10px',
                    borderRadius: '8px',
                  },
                  success: {
                    style: {
                      background: '#22c55e',
                      color: '#fff',
                    },
                  },
                  error: {
                    style: {
                      background: '#ef4444',
                      color: '#fff',
                    },
                  },
                }}
              />
              <main className="main-container flex flex-col cursor-default m-h-100vh w-full bg-background">
                <Header/>
                {children}
              </main>
            </ThemeProvider>
          </LanguageProvider>
        </body>
      </html>
  );
}