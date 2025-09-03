import type { Metadata } from "next";
import { ThemeProvider } from 'next-themes';
import { Nunito_Sans } from "next/font/google";
import "../globals.css";
import { Toaster } from "react-hot-toast";

const nunitoSans = Nunito_Sans({
  variable: "--font-nunito_sans",
  subsets: ["latin", "latin-ext"],
  weight: ["200", "300", "400", "500", "600", "700", "800", "900", "1000"],
});

export const metadata: Metadata = {
  title: "Chronexa - Login",
  description: "Work Force Management System",
};

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <body className={nunitoSans.className} suppressHydrationWarning={true}>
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
      </body>
    </html>
  );
}