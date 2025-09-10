import type { Metadata } from "next";
import { ThemeProvider } from 'next-themes';
import { Nunito_Sans } from "next/font/google";
import "../globals.css";
import { Toaster } from "react-hot-toast";
import { LanguageProvider } from "@/context/LanguageContext";

const nunitoSans = Nunito_Sans({
  variable: "--font-nunito_sans",
  subsets: ["latin", "latin-ext"],
  weight: ["200", "300", "400", "500", "600", "700", "800", "900", "1000"],
});

export const metadata: Metadata = {
  title: "Federal Geographic Information Center United Arab Emirates",
  description: "The Federal Geographic Information Center (FGIC) is the official authority in the United Arab Emirates for the coordination and regulation of the Spatial Data.",
};

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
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
            {children}
          </ThemeProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}