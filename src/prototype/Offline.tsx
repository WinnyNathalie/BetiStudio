/// <reference types="vite/client" />
import { useSyncExternalStore } from "react";
import { Download, CloudCheck, CloudOff } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<unknown> };
let promptEvent: InstallEvent | undefined;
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
    sw.ready.then(() => update(ready));
    sw.register("/sw.js", { updateViaCache: "none" })
      .then((reg) => {
        const worker = reg.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "redundant" && !reg.active) update(unavailable);
        });
      })
      .catch(() => {
        if (!sw.controller && status !== ready) update(unavailable);
      });
  } else update(unavailable);
}
function snapshot() {
  return [status, installed, !!promptEvent].join("|");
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
export function Offline() {
  useSyncExternalStore(subscribe, snapshot);
  if (!import.meta.env.PROD) return null;
  const Icon = status === unavailable ? CloudOff : CloudCheck;
  return (
    <div className="offline-tools">
      <span role="status">
        <Icon size={16} />
        {status}
      </span>
      {!installed &&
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
