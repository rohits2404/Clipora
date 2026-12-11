import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/providers/theme-provider";
import { QueryProvider } from "@/providers/query-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

const jetbrainsMono = JetBrains_Mono({
    subsets: ["latin"],
    variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
    title: {
        default: "Clipora",
        template: "%s · Clipora",
    },
    description:
        "Turn A Single Idea Into Scroll-Stopping Faceless Videos With AI-Powered 2D Motion Graphics. Create, Animate, And Publish Stunning Shorts, TikToks, And Reels In Minutes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html
            lang="en"
            suppressHydrationWarning
            className={cn(
                "h-full antialiased font-sans",
                inter.variable,
                jetbrainsMono.variable,
            )}
        >
            <body className="min-h-full flex flex-col">
                <ThemeProvider
                    attribute="class"
                    defaultTheme="light"
                    enableSystem
                    disableTransitionOnChange
                >
                    <QueryProvider>
                        <TooltipProvider>{children}</TooltipProvider>
                    </QueryProvider>
                    <Toaster position="bottom-right" />
                </ThemeProvider>
            </body>
        </html>
    );
}
