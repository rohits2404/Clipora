import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";

export const currentTool = new AsyncLocalStorage<{ tool: string }>();

export const TOOL_ACTIVITY: Record<string, string> = {
    agent_md: "Reading The Guide",
    get_guide: "Reading The Guide",
    get_project: "Reading The Project",
    get_selection: "Checking Your Selection",
    save_script: "Saving The Script",
    save_storyboard: "Saving The Storyboard",
    add_scene: "Adding A Scene",
    update_scene: "Updating A Scene",
    delete_scene: "Deleting A Scene",
    reorder_scenes: "Reordering Scenes",
    add_layer: "Adding A Layer",
    update_layer: "Updating A Layer",
    delete_layer: "Removing A Layer",
    save_element: "Saving An Element",
    list_elements: "Browsing Elements",
    get_element_code: "Studying An Element",
    render_frames: "Looking At Frames",
    get_upload_target: "Preparing An Upload",
    save_generated_audio: "Saving A Voiceover",
    add_sound: "Adding A Sound",
    update_sound: "Adjusting A Sound",
    remove_sound: "Removing A Sound",
};

export function activityLabel(): string | null {
    const tool = currentTool.getStore()?.tool;
    return tool ? (TOOL_ACTIVITY[tool] ?? "Working") : null;
}
