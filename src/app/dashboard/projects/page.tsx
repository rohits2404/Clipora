import { ProjectsBrowser } from "@/components/projects/projects-browser";
import { Metadata } from "next";
import React from "react";

export const metadata: Metadata = { title: "Projects" };

const ProjectsPage = () => {
    return (
        <div className="@container mx-auto flex w-full max-w-300 flex-col gap-6 px-4 py-6 sm:px-6">
            <ProjectsBrowser />
        </div>
    );
};

export default ProjectsPage;
