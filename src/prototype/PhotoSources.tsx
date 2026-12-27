import { Camera, FolderOpen, ImageIcon } from "lucide-react";
import type { ReactNode } from "react";
import "./photoSources.css";

export type PhotoSource = "gallery" | "files" | "camera";
export const androidPhotos = /Android/i.test(navigator.userAgent);
export const photoAccept = androidPhotos
  ? "image/*"
  : "image/jpeg,image/png,image/webp";

// Picker attributes are hints to Android. Only the returned files reach the app.
export function pickPhoto(
  input: HTMLInputElement | null,
  source: PhotoSource = "gallery",
  batch = false,
) {
  if (!input) return;
  // Configure synchronously for this gesture, including after a cancelled capture.
  if (source === "files") input.removeAttribute("accept");
  else input.accept = photoAccept;
  if (source === "camera") input.setAttribute("capture", "environment");
  else input.removeAttribute("capture");
  input.multiple = batch && source !== "camera";
  input.click();
}

export function PhotoSources({
  pick,
  children,
}: {
  pick: (source: PhotoSource) => void;
  children?: ReactNode;
}) {
  return (
    <div className="photo-sources" role="group" aria-label="Import photo from">
      <button
        type="button"
        className="button primary"
        onClick={() => pick("gallery")}
      >
        <ImageIcon size={17} aria-hidden="true" /> Gallery
      </button>
      <button type="button" className="button" onClick={() => pick("files")}>
        <FolderOpen size={17} aria-hidden="true" /> Browse Files
      </button>
      <button type="button" className="button" onClick={() => pick("camera")}>
        <Camera size={17} aria-hidden="true" /> Camera
      </button>
      {children}
    </div>
  );
}
