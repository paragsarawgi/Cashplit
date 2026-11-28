/**
 * Exports a DOM element as a PNG image using html-to-image.
 *
 * We use html-to-image (toPng / toBlob) because:
 * - It is lightweight (~5 KB gzipped) compared to html2canvas (~40 KB).
 * - It produces sharper output by using the SVG foreignObject approach.
 * - No canvas taint issues with inline styles and fonts.
 */

import { toBlob, toPng } from "html-to-image";

const CAPTURE_OPTIONS = {
  quality: 1,
  pixelRatio: 2,
  backgroundColor: "#ffffff",
  style: {
    overflow: "visible",
    maxHeight: "none",
  },
};

export async function downloadElementAsPng(element, filename) {
  const dataUrl = await toPng(element, CAPTURE_OPTIONS);

  const link = document.createElement("a");
  link.download = `${filename}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

async function copyPngBlobToClipboard(blob) {
  try {
    if (
      typeof navigator !== "undefined" &&
      navigator.clipboard?.write &&
      typeof ClipboardItem !== "undefined"
    ) {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      return true;
    }
  } catch {
    // Clipboard image write may be unsupported or blocked
  }
  return false;
}

export async function shareElementAsPng(element, filename, title) {
  const blob = await toBlob(element, CAPTURE_OPTIONS);
  if (!blob) {
    throw new Error("Unable to generate PNG image");
  }

  const file = new File([blob], `${filename}.png`, { type: "image/png" });

  // Copy PNG to clipboard as well when supported
  const copied = await copyPngBlobToClipboard(blob);

  if (
    typeof navigator !== "undefined" &&
    navigator.share &&
    navigator.canShare?.({ files: [file] })
  ) {
    try {
      await navigator.share({
        title,
        files: [file],
      });
      return "shared";
    } catch (err) {
      if (err.name === "AbortError") {
        return copied ? "copied-png" : "cancelled";
      }
    }
  }

  if (copied) {
    return "copied-png";
  }

  // Final fallback: download the PNG
  await downloadElementAsPng(element, filename);
  return "downloaded";
}
