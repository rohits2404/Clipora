"use client";

import { LucideIcon } from "lucide-react";
import { useState } from "react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "../ui/alert-dialog";
import { Button } from "../ui/button";
import { Spinner } from "../ui/spinner";

export function ConfirmButton({
    label,
    icon: Icon,
    title,
    description,
    confirm,
    onConfirm,
    destructive,
}: {
    label: string;
    icon: LucideIcon;
    title: string;
    description: string;
    confirm: string;
    onConfirm: () => Promise<unknown> | void;
    destructive?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [working, setWorking] = useState(false);

    async function run() {
        setWorking(true);
        try {
            await onConfirm();
            setOpen(false);
        } catch {
        } finally {
            setWorking(false);
        }
    }

    return (
        <AlertDialog
            open={open}
            onOpenChange={(next) => !working && setOpen(next)}
        >
            <AlertDialogTrigger
                render={
                    <Button
                        variant={destructive ? "destructive" : "outline"}
                        size="sm"
                    />
                }
            >
                <Icon data-icon="inline-start" />
                {label}
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {description}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={working}>
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                        variant={destructive ? "destructive" : "default"}
                        disabled={working}
                        onClick={run}
                    >
                        {working && <Spinner data-icon="inline-start" />}
                        {confirm}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
