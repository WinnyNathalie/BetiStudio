import Dexie from "dexie";
import { initialEdit, render, type Edit } from "./engine";

export type Project = {
  id: string;
  version: 1;
  name: string;
  updated: number;
  edit: Edit;
  revision: number;
  sample: boolean;
  thumbnail: string;
};
export type Session = { project: Project; source: Blob };
const db = new Dexie("BetiStudio");
db.version(1).stores({ projects: "id,updated", originals: "id" });
db.version(2).stores({ looks: "id", stars: "id" });
export const looks = db.table<import("./recipes").Look, string>("looks");
export const stars = db.table<{ id: string }, string>("stars");
const projects = db.table<Project, string>("projects");
const originals = db.table<{ id: string; source: Blob }, string>("originals");
export async function importPresetLibrary(bundle: import("./prefs").PresetBundle) {
  await db.transaction("rw", looks, stars, async () => {
    if (bundle.looks.length) await looks.bulkPut(bundle.looks);
    if (bundle.favorites.length)
      await stars.bulkPut(bundle.favorites.map((id) => ({ id })));
  });
}
export const listProjects = () =>
  projects.orderBy("updated").reverse().toArray();

export function thumbnail(image: ImageBitmap | HTMLCanvasElement) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 360 / Math.max(image.width, image.height));
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Preview unavailable");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.78);
}
export async function decodePhoto(source: Blob) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(source.type))
    throw Error("Choose a JPEG, PNG or WebP photo.");
  const bitmap = await createImageBitmap(source, {
    imageOrientation: "from-image",
  }).catch(() => {
    throw Error("Cannot read this photo. Try a different file.");
  });
  if (bitmap.width * bitmap.height > 80000000) {
    bitmap.close();
    throw Error("Choose a photo under 80 megapixels.");
  }
  return bitmap;
}
export async function prepare(
  source: Blob,
  name: string,
  sample: boolean,
  restored?: Edit,
): Promise<Session> {
  const bitmap = await decodePhoto(source);
  try {
    const id = Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) =>
      n.toString(16).padStart(8, "0"),
    ).join("");
    return {
      source,
      project: {
        id,
        name,
        version: 1,
        updated: Date.now(),
        revision: 0,
        edit: restored ?? initialEdit(),
        sample,
        thumbnail: thumbnail(restored ? render(bitmap, restored, 360) : bitmap),
      },
    };
  } finally {
    bitmap.close();
  }
}
export async function reopen(id: string): Promise<Session> {
  return db.transaction("r", projects, originals, async () => {
    const project = await projects.get(id);
    const original = await originals.get(id);
    if (!project || !original || project.version !== 1)
      throw Error("This project is unavailable in this browser.");
    project.edit.adjustments = {
      ...initialEdit().adjustments,
      ...project.edit.adjustments,
    };
    return { project, source: original.source };
  });
}
export async function save(session: Session, next: Project) {
  const { id, revision } = next;
  const saved = { ...next, revision: revision + 1, updated: Date.now() };
  await db.transaction("rw", projects, originals, async () => {
    if (!revision) {
      await originals.add({ id, source: session.source });
      await projects.add(saved);
    } else {
      const previous = await projects.get(id);
      if (previous?.revision !== revision)
        throw Error(
          "Project changed in another tab. Export this edit before reopening.",
        );
      await projects.put(saved);
    }
  });
  return saved;
}
export function storageError(e: unknown) {
  if (e instanceof Error && e.name === "QuotaExceededError")
    return "Storage full. Free space and retry or export your photo.";
  if (e instanceof Error && e.message.startsWith("Project changed"))
    return e.message;
  return "Local storage unavailable. Retry or export before leaving.";
}
export function removeProject(id: string) {
  return db.transaction("rw", projects, originals, async () => {
    await projects.delete(id);
    await originals.delete(id);
  });
}
export async function duplicateProject(id: string) {
  const { source, project } = await reopen(id);
  const copyEdit: Edit = JSON.parse(JSON.stringify(project.edit));
  const copyName = (project.name.trim().slice(0, 94) || "Project") + " copy";
  const next = await prepare(source, copyName, false, copyEdit);
  next.project = await save(next, next.project);
  return next.project;
}
