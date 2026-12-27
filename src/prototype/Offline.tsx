/// <reference types="vite/client" />
import { useSyncExternalStore } from "react";
import { Download, CloudCheck, CloudOff, RefreshCw } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<unknown> };
let promptEvent: InstallEvent | undefined;
let waitingWorker: ServiceWorker | undefined;
let reloadingForUpdate = false;
let status = "Preparing offline access…";
let installed =
  matchMedia("(display-mode: standalone)").matches ||
  Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function update(next = status) {
  status = next;
  listeners.forEach((fn) => fn());
}
const ready = "Ready offline";
const unavailable = "Offline access unavailable";
if (import.meta.env.PROD) {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    promptEvent = e as InstallEvent;
    update();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    promptEvent = undefined;
    update();
  });
  if ("serviceWorker" in navigator) {
    const sw = navigator.serviceWorker;
    sw.addEventListener("controllerchange", () => {
      if (reloadingForUpdate) location.reload();
    });
    sw.ready.then(() => update(ready));
    sw.register("/sw.js", { updateViaCache: "none" })
      .then((reg) => {
        if (reg.waiting && sw.controller) {
          waitingWorker = reg.waiting;
          update();
        }
        reg.addEventListener("updatefound", () => {
          const next = reg.installing;
          next?.addEventListener("statechange", () => {
            if (next.state === "installed" && sw.controller) {
              waitingWorker = reg.waiting ?? next;
              update();
            } else if (next.state === "redundant" && !reg.active) {
              update(unavailable);
            }
          });
        });
      })
      .catch(() => {
        if (!sw.controller && status !== ready) update(unavailable);
      });
  } else update(unavailable);
}
function snapshot() {
  return [status, installed, !!promptEvent, !!waitingWorker].join("|");
}
function applyUpdate() {
  if (!waitingWorker) return;
  reloadingForUpdate = true;
  waitingWorker.postMessage("SKIP_WAITING");
}
async function install() {
  const event = promptEvent;
  promptEvent = undefined;
  update();
  try {
    await event?.prompt();
  } catch {
    /* Browser menu instructions remain available. */
  }
}
export function Offline({ allowInstall }: { allowInstall: boolean }) {
  useSyncExternalStore(subscribe, snapshot);
  if (!import.meta.env.PROD) return null;
  const Icon = status === unavailable ? CloudOff : CloudCheck;
  return (
    <div className="offline-tools">
      <span role="status">
        <Icon size={16} aria-hidden="true" />
        {status}
      </span>
      {waitingWorker && (
        <button className="button" onClick={applyUpdate}>
          <RefreshCw size={15} aria-hidden="true" />
          Update ready · Reload
        </button>
      )}
      {allowInstall && !installed &&
        status === ready &&
        (promptEvent ? (
          <button className="button" onClick={install}>
            <Download size={15} />
            Install BetiStudio
          </button>
        ) : (
          <details>
            <summary>How to install</summary>
            <p>
              Look for Install app in your browser menu. On iPhone or iPad, open
              Safari and choose Share → Add to Home Screen.
            </p>
          </details>
        ))}
    </div>
  );
}
