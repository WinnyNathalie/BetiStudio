# 10B · Application shell and project library

Scope W1, W2, W4, W5 and W20. See [decisions](IMPLEMENTATION_DECISIONS.md), [verification](REGRESSION_RESULTS.md) and [tracker](EXECUTION_TRACKER.md).

Self-review checked the shell diff, shared dialog lifetime, intent reset, selection scope and the pre-delete transaction boundary. The only Editor change is launch and focus state. No pixel processing, autosave, history, backup format or worker change. A separate code review agent identified loss of the sample launcher after ordinary import and a pre-existing hidden selection issue on Home. Restored the launcher and limited Home selection to visible projects. Added assertions against a library of 50 named fixtures. This review does not replace the owner's independent review.

Keyboard users can enter Trash from navigation and return from Settings. On mobile the browser and Android determine which provider appears in a file chooser. Playwright file selection does not verify a physical phone. No owner acceptance or deployment.
