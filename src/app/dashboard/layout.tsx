import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { UserMenu } from "@/components/dashboard/user-menu";
import { Logo } from "@/components/logo";
import {
    SidebarInset,
    SidebarMenuItem,
    SidebarProvider,
    SidebarTrigger,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/session";
import React, { Suspense } from "react";

async function SignedInUser() {
    const user = await requireUser();
    return (
        <UserMenu
            user={{ name: user.name, email: user.email, image: user.image }}
        />
    );
}

function UserMenuSkeleton() {
    return (
        <SidebarMenuItem className="flex h-12 items-center gap-2 p-2 group-data-[collapsible=icon]:p-0">
            <Skeleton className="size-8 shrink-0 rounded-lg" />
            <div className="flex flex-1 flex-col gap-1.5 group-data-[collapsible=icon]:hidden">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3 w-32" />
            </div>
        </SidebarMenuItem>
    );
}

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <SidebarProvider className="h-svh overflow-hidden">
            <AppSidebar
                userMenu={
                    <Suspense fallback={<UserMenuSkeleton />}>
                        <SignedInUser />
                    </Suspense>
                }
            />
            <SidebarInset className="min-w-0 overflow-y-auto bg-background">
                <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-card px-3 sm:hidden">
                    <SidebarTrigger />
                    <Logo href="/dashboard" />
                </header>
                {children}
            </SidebarInset>
        </SidebarProvider>
    );
};

export default DashboardLayout;
