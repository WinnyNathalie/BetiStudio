import { useLayoutEffect, type RefObject } from "react";

// Close before React detaches the dialog so native focus restoration can run.
export function useStudioDialog(ref: RefObject<HTMLDialogElement | null>) {
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const trigger = document.activeElement;
    if (!dialog.open) dialog.showModal();
    return () => {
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
