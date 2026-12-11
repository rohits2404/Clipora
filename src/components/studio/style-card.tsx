import { Brief } from "@/lib/agent/briefs/types";
import { STYLE_ART } from "@/lib/styles";
import Link from "next/link";
import { Card, CardDescription, CardHeader, CardTitle } from "../ui/card";
import Image from "next/image";

export function StyleCard({
    brief,
    href,
    priority,
}: {
    brief: Pick<Brief, "id" | "name">;
    href: string;
    priority?: boolean;
}) {
    const art = STYLE_ART[brief.id];

    return (
        <Link
            href={href}
            className="group/style rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            aria-label={`${brief.name}: ${art.blurb}`}
        >
            <Card className="h-full flex-row items-center gap-3 py-4 pr-4 transition-colors group-hover/style:bg-muted/40 group-hover/style:ring-foreground/20">
                <CardHeader className="flex-1 gap-1.5 self-start pr-0">
                    <CardTitle className="text-[17px] font-semibold">
                        {brief.name}
                    </CardTitle>
                    <CardDescription className="text-sm leading-snug">
                        {art.blurb}
                    </CardDescription>
                </CardHeader>

                <div className="relative aspect-3/4 w-21 shrink-0 overflow-hidden rounded-[10px] bg-muted">
                    <Image
                        src={art.image}
                        alt=""
                        fill
                        sizes="84px"
                        preload={priority}
                        className="object-cover transition-transform duration-300 group-hover/style:scale-[1.04]"
                    />
                </div>
            </Card>
        </Link>
    );
}
