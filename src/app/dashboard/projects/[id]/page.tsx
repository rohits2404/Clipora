import { Editor, EditorSkeleton } from "@/components/editor";
import { Metadata } from "next";
import React, { Suspense } from "react";

export const metadata: Metadata = { title: "Editor" };

const EditorPage = () => {
    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <Suspense fallback={<EditorSkeleton />}>
                <Editor />
            </Suspense>
        </div>
    );
};

export default EditorPage;
