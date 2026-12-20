import { Zip, ZipPassThrough } from "fflate";
import { initialEdit, render, type Edit } from "./engine";
import { applyValues, type Recipe } from "./recipes";
import {
  decodePhoto,
  prepare,
  reopen,
  save,
  storageError,
  type Project,
} from "./projects";

export type Photo = { name: string } & ({ file: File } | { project: Project });
export type Settings = { recipe: Recipe; merge: boolean; intensity: number };
export type Result = { name: string; error?: string };

export function applyBatch(edit: Edit, settings: Settings): Edit {
  return {
    ...edit,
    adjustments: applyValues(
      edit.adjustments,
      settings.recipe.adjustments,
      settings.merge,
      settings.intensity,
    ),
  };
}
export async function readPhoto(photo: Photo) {
  if ("file" in photo) return { source: photo.file, edit: initialEdit() };
  const { source, project } = await reopen(photo.project.id);
  if (project.revision !== photo.project.revision)
    throw Error("Project changed. Refresh and select it again.");
  return { source, edit: project.edit };
}
export function jpegName(name: string, index: number) {
  return (
    String(index + 1).padStart(3, "0") +
    "-" +
    name.replace(/[^\p{L}\p{N} _-]/gu, "_").slice(0, 60) +
    ".jpg"
  );
}
async function encode(source: Blob, edit: Edit, size: number) {
  const bitmap = await decodePhoto(source);
  try {
    const canvas = render(bitmap, edit, size);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.92),
    );
    if (!blob || blob.type !== "image/jpeg") throw Error("JPEG export failed.");
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    bitmap.close();
  }
}

export async function processBatch(
  photos: Photo[],
  settings: Settings,
  size: number | null,
  signal: AbortSignal,
  report: (result: Result) => void,
) {
  const chunks: Blob[] = [];
  const archive =
    size === null
      ? null
      : new Zip((err, data) => {
          if (err) throw err;
          chunks.push(new Blob([new Uint8Array(data)]));
        });
  let completed = 0;
  for (const [index, photo] of photos.entries()) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    if (signal.aborted) break;
    let bytes: Uint8Array | undefined;
    try {
      const input = await readPhoto(photo);
      const edit = applyBatch(input.edit, settings);
      if (size === null) {
        const copy = await prepare(
          input.source,
          photo.name.slice(0, 93) + " - Edit",
          false,
          edit,
        );
        await save(copy, copy.project).catch((e) => {
          throw Error(storageError(e));
        });
      } else bytes = await encode(input.source, edit, size);
    } catch (e) {
      report({
        name: photo.name,
        error: e instanceof Error ? e.message : "Unable to process photo.",
      });
      continue;
    }
    if (archive && bytes) {
      const entry = new ZipPassThrough(jpegName(photo.name, index));
      archive.add(entry);
      entry.push(bytes, true);
    }
    completed++;
    report({ name: photo.name });
  }
  if (archive && completed) {
    archive.end();
    return new Blob(chunks, { type: "application/zip" });
  }
}
