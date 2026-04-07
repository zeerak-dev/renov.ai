import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ChatWidget } from "@/components/chat/ChatWidget";

export const metadata: Metadata = {
    title: "RenovAI — AI Renovation Planner + Instant Estimates",
    description:
        "Upload room photos and get AI-powered renovation plans with cost estimates, materials lists, and project timelines.",
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <body className="min-h-screen flex flex-col">
                <Header />
                <main className="flex-1">{children}</main>
                <Footer />
                <ChatWidget />
            </body>
        </html>
    );
}
