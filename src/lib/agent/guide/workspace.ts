export const WORKSPACE_ROOT = "~/motionstudio";

export const workspacePath = (projectId: string) =>
    `${WORKSPACE_ROOT}/${projectId}`;

export const WORKSPACE_LAYOUT = `\`\`\`
~/motionstudio/<projectId>/
  progress.md   ← read first, update after every step: what's saved, what's next, the voice and its settings, decisions
  vo/           one clip per line (scene-01-01.mp3 …), the joined scene files (scene-01.mp3), durations.txt
  sound/        story sounds as downloaded, and the trimmed cuts you uploaded
  music/        the music bed, if the user asked for one
  scenes/       drafts of layer code before add_layer (scene-01-hero.js …)
  elements/     drafts of saved elements before save_element
\`\`\``;
