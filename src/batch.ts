import {
  cleanPhoto,
  productFonts,
  renderProductTemplate,
  useWatermark,
  type ProductTemplate,
} from "./productTemplates";
import { Zip, ZipPassThrough } from "fflate";
import {
  composeExportCanvas,
  exportLogo,
  hasBrandContent,
  type BrandKitConfig,
  type FrameStyle,
  type MatteColor,
} from "./brand";
import { initialEdit, render, type Edit } from "./engine";
import { formatFilename } from "./fileNaming";
import { applyValues, type Recipe } from "./recipes";
import { encodeToTargetSize } from "./targetSize";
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
export type BatchExportOptions = {
  products?: ProductTemplate[];
  product?: ProductTemplate;
  frameStyle?: FrameStyle;
  matteColor?: MatteColor;
  brand?: BrandKitConfig | null;
  logoImage?: HTMLImageElement | ImageBitmap | null;
  namingTemplate?: string;
  targetBytes?: number | null;
};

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
async function encode(
  source: Blob,
  edit: Edit,
  size: number,
  options?: BatchExportOptions,
) {
  const bitmap = await decodePhoto(source);
  try {
    const product = options?.product;
    if (product) await productFonts();
    const brand = product && !useWatermark(product) ? null : options?.brand;
    const logoImage = await exportLogo(brand, options?.logoImage);
    const rendered = render(
      bitmap,
      edit,
      product ? Math.max(product.width, product.height) : size,
    );
    if (product) cleanPhoto(rendered, product.cleanup);
    const composed = product
      ? renderProductTemplate(rendered, product, { brand, logoImage })
      : options &&
          ((options.frameStyle && options.frameStyle !== "none") ||
            (options.brand && hasBrandContent(options.brand)))
        ? composeExportCanvas(rendered, {
            frameStyle: options.frameStyle ?? "none",
            matteColor: options.matteColor ?? "linen",
            brand: options.brand ?? null,
            logoImage,
          })
        : rendered;
    const res = await encodeToTargetSize(
      composed,
      "image/jpeg",
      0.92,
      options?.targetBytes ?? null,
    );
    const width = composed.width;
    const height = composed.height;
    if (composed !== rendered) {
      composed.width = 0;
      composed.height = 0;
    }
    rendered.width = 0;
    rendered.height = 0;
    return {
      bytes: new Uint8Array(await res.blob.arrayBuffer()),
      width,
      height,
    };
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
  options?: BatchExportOptions,
) {
  const chunks: Blob[] = [];
  const archive =
    size === null
      ? null
      : new Zip((err, data) => {
          if (err) throw err;
          chunks.push(new Blob([new Uint8Array(data)]));
        });
  const usedNames = new Set<string>();
  let completed = 0;
  for (const [index, photo] of photos.entries()) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    if (signal.aborted) break;
    let encoded:
      { bytes: Uint8Array; width: number; height: number } | undefined;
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
      } else
        encoded = await encode(
          input.source,
          edit,
          size,
          options?.products
            ? { ...options, product: options.products[index] }
            : options,
        );
    } catch (e) {
      report({
        name: photo.name,
        error: e instanceof Error ? e.message : "Unable to process photo.",
      });
      continue;
    }
    if (archive && encoded) {
      const entryName = options?.namingTemplate?.trim()
        ? formatFilename(
            options.namingTemplate,
            {
              original: photo.name,
              project: photo.name,
              index,
              preset: settings.recipe.name,
              width: encoded.width,
              height: encoded.height,
              brand: options.brand?.text,
              format: "jpg",
            },
            "jpg",
            usedNames,
          )
        : jpegName(photo.name, index);
      const entry = new ZipPassThrough(entryName);
      archive.add(entry);
      entry.push(encoded.bytes, true);
    }
    completed++;
    report({ name: photo.name });
  }
  if (archive && completed) {
    archive.end();
    return new Blob(chunks, { type: "application/zip" });
  }
}
