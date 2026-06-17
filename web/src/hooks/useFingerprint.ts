import { useEffect, useState } from "react";

async function sha256Hex(input: string): Promise<string> {
  try {
    if (crypto?.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
    }
  } catch {
    // fall through to non-crypto hash
  }
  let h = 0;
  for (let i = 0; i < input.length; i++) h = (Math.imul(31, h) + input.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16).padStart(8, "0");
}

function collectSignals(): string {
  const n = navigator as Navigator & { deviceMemory?: number };
  const s = screen;
  return [
    n.userAgent,
    n.language,
    (n.languages ?? []).join(","),
    n.platform,
    n.hardwareConcurrency ?? "",
    n.deviceMemory ?? "",
    `${s.width}x${s.height}`,
    s.colorDepth ?? "",
    Intl.DateTimeFormat().resolvedOptions().timeZone ?? "",
    new Date().getTimezoneOffset(),
  ].join("|");
}

// A friendly, human-readable device label (e.g. "Chrome · Windows").
export function getDeviceLabel(): string {
  const ua = navigator.userAgent;
  let browser = "Browser";
  if (/edg/i.test(ua)) browser = "Edge";
  else if (/chrome|chromium|crios/i.test(ua)) browser = "Chrome";
  else if (/firefox|fxios/i.test(ua)) browser = "Firefox";
  else if (/safari/i.test(ua)) browser = "Safari";

  let os = "Unknown OS";
  if (/windows/i.test(ua)) os = "Windows";
  else if (/macintosh|mac os x/i.test(ua)) os = "macOS";
  else if (/android/i.test(ua)) os = "Android";
  else if (/iphone|ipad|ipod/i.test(ua)) os = "iOS";
  else if (/linux/i.test(ua)) os = "Linux";

  return `${browser} · ${os}`;
}

export interface Fingerprint {
  fingerprint: string;
  label: string;
}

// Returns a stable per-browser fingerprint (cached in localStorage so it does
// not drift between reloads) plus a readable device label.
export function useFingerprint(): Fingerprint {
  const [fp, setFp] = useState<Fingerprint>(() => ({
    fingerprint: localStorage.getItem("fp") ?? "",
    label: getDeviceLabel(),
  }));

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      let fingerprint = localStorage.getItem("fp");
      if (!fingerprint) {
        fingerprint = await sha256Hex(collectSignals());
        localStorage.setItem("fp", fingerprint);
      }
      if (!cancelled) setFp({ fingerprint, label: getDeviceLabel() });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return fp;
}
