import { useLayoutEffect, type RefObject } from "react";

// Close before React detaches the dialog so native focus restoration can run.
export function useStudioDialog(ref: RefObject<HTMLDialogElement | null>) {
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const trigger = document.activeElement;
    if (!dialog.open) dialog.showModal();
    // At native dialog boundaries Chrome can send Tab to browser chrome.
    // Only wrap the top dialog, ignoring disabled or collapsed controls.
    const wrap = (event: KeyboardEvent) => {
      if (
        event.key !== "Tab" ||
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        !(event.target instanceof Element) ||
        event.target.closest("dialog") !== dialog
      )
        return;
      const controls = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          "a[href],button,input,select,textarea,summary,[tabindex],[contenteditable=true]",
        ),
      ).filter(
        (el) =>
          el.tabIndex >= 0 &&
          !el.matches(":disabled") &&
          !el.closest("[inert]") &&
          el.closest("dialog") === dialog &&
          el.getClientRects().length &&
          getComputedStyle(el).visibility === "visible",
      );
      const first = controls[0],
        last = controls[controls.length - 1];
      if (!first) return;
      if (
        event.target === (event.shiftKey ? first : last) ||
        event.target === dialog
      ) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    dialog.addEventListener("keydown", wrap);
    return () => {
      dialog.removeEventListener("keydown", wrap);
      if (dialog.open) dialog.close();
      if (
        trigger instanceof HTMLElement &&
        trigger.isConnected &&
        document.activeElement === document.body
      ) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, [ref]);
}
