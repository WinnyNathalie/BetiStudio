# Backup format · Phase 09A

## Project files

The BETI0001 envelope remains unchanged. Eight ASCII magic bytes precede the big-endian uint32 JSON length, UTF-8 metadata (name, MIME type, size, edit), exact original bytes and big-endian CRC32 covering the preceding file. The header limit is 12 MiB. CRC detects accidental damage and offers no proof of authorship.

Unversioned edits remain readable. Edit version 2 explicitly validates the base geometry and adjustments, legacy mask or mask list, denoise, perspective, retouch and LUT. LUT samples use base64 of little-endian IEEE 754 float32 data, in original table order. Dimensions are 2 through 65 with three samples per lattice point. The reader checks domains, sample count, finite values and range constraints, and accepts legacy numeric-key tables. Local IndexedDB keeps structured-cloned typed arrays. New advanced files require the updated reader.

## Workspace files

The single-disk ZIP32 archive contains manifest.json and exactly one originals/ID.jpg, .png or .webp per included project. Phase 08 wrote STORE entries. The new writer uses small headers and Blob parts so uncompressed originals can be referenced directly. A streaming compressor would have to feed each already-compressed photo through JS and buffer output before browser download. Reading uses the central directory and matching local headers, monotonic contiguous offsets, bounded declarations, unambiguous names, length and per-entry CRC. Reject encrypted, split, ZIP64, descriptor, extra-field, reordered, duplicate or undeclared entries. Standard raw DEFLATE entries need browser DecompressionStream support and must expand to their declared length. STORE remains usable without it.

Manifest kind beti-workspace-backup supports schema 1 and 2. Version 2 adds versioned edits to every history and project record, multiple kits including their default flag, logo and palette, product templates with text layers, shortcuts and portable preferences. It retains the legacy kit. See [storage](STORAGE_ARCHITECTURE.md) for scope. Original format, length, CRC, image readability and references are checked before restore writes.

A complete export requires all project originals, including trash. Photo errors name the affected projects. Only explicit approval permits an archive marked partial in its filename with an omitted list, excluding those projects and their dependent history. Other invalid metadata fails the operation. Only complete generation advances the workspace reminder. A download request cannot establish that the browser saved the file.

## Operating limits

- 500 projects, 64 MiB per original, 80 megapixels per decoded image, 512 MiB archive and expanded payload, 32 MiB UTF-8 manifest, 10,000 rows per remaining database store. Kits, palettes, templates and layer lists have a 1,000 item ceiling each.
- Original CRC reads use 256 KiB slices. A photo decode, JSON processing, LUT conversion and browser storage calls can still consume significant memory or delay cancellation. Thumbnails, history, embedded logos and LUT copies count against the manifest. The caps are rejection thresholds, not capacity guarantees. Browser storage quotas, RAM and available disk space can impose lower limits.
- Browser cancellation is cooperative between reads, photos and writes. Native image decode and the final database commit cannot be preempted. On unsupported compression, quota failure or invalid data, keep the existing workspace and report the error. Use a browser supporting the archive features and retain the original backup.
