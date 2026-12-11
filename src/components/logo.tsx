import { cn } from "@/lib/utils";
import { PlayIcon } from "lucide-react";
import Link from "next/link";

export function Logo({
    href = "/",
    className,
}: {
    href?: string;
    className?: string;
}) {
    return (
        <Link
            href={href}
            aria-label="Clipora"
            className={cn(
                "inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                className,
            )}
        >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-brand">
                <PlayIcon
                    className="size-4 fill-brand-foreground text-brand-foreground"
                    aria-hidden
                />
            </span>
            <span className="text-lg font-bold tracking-tight text-foreground group-data-[collapsible=icon]:hidden">
                Clipora
            </span>
        </Link>
    );
}
