import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { ToastProvider } from "@/contexts/ToastContext";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const metadata = {
  title: "AI Fitness Coach | Personalized AI-Powered Fitness & Nutrition",
  description: "Transform your fitness journey with AI-powered personalized diet plans, workout routines, habit tracking, and real-time coaching. Powered by advanced computer vision and Google Gemini AI.",
  keywords: "fitness, AI coach, diet plan, workout, nutrition, habit tracker, MediaPipe, body analysis",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-[var(--font-sans)]">
        <AuthProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
