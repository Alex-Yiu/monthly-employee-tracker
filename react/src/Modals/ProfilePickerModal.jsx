import React, { useEffect, useMemo } from "react";
import { IconX, IconCheck, IconUpload } from "@tabler/icons-react";
import { PRESET_AVATARS } from "../data/presetAvatars";

const BACKEND_ORIGIN = "http://127.0.0.1:8000";

// Turn "/profiles/a.png" -> "http://127.0.0.1:8000/profiles/a.png"
// Keep full URLs as-is.
const toAbsoluteUrl = (src) => {
  if (!src || typeof src !== "string") return "";
  if (src.startsWith("http://") || src.startsWith("https://")) return src;
  if (src.startsWith("/")) return `${BACKEND_ORIGIN}${src}`;
  return `${BACKEND_ORIGIN}/${src}`;
};

// Compare by pathname so:
// "/profiles/foxp3.png" == "http://127.0.0.1:8000/profiles/foxp3.png"
const toPathname = (src) => {
  if (!src || typeof src !== "string") return "";
  if (src.startsWith("http://") || src.startsWith("https://")) {
    try {
      return new URL(src).pathname;
    } catch {
      return src;
    }
  }
  return src.startsWith("/") ? src : `/${src}`;
};

// Extract filename like "foxp3.png"
const filenameOf = (src) => {
  const s = String(src || "");
  const clean = s.split("?")[0];
  return clean.split("/").pop() || clean;
};

// Keep grouping only for layout order, not for visible labels
const groupKey = (src) => {
  const name = filenameOf(src).toLowerCase();
  if (name.startsWith("fox")) return "fox";
  if (name.startsWith("panda")) return "panda";
  if (name.startsWith("pig")) return "pig";
  return "other";
};

export default function ProfilePickerModal({
  isOpen,
  onClose,
  onPick,
  selected,
  onUploadClick,
  loading = false,
}) {
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const selectedPath = toPathname(selected);

  const orderedAvatars = useMemo(() => {
    const items = (PRESET_AVATARS || []).filter(Boolean).map(String);

    const by = { fox: [], panda: [], pig: [], other: [] };
    for (const s of items) by[groupKey(s)].push(s);

    const sorter = (a, b) => filenameOf(a).localeCompare(filenameOf(b));
    by.fox.sort(sorter);
    by.panda.sort(sorter);
    by.pig.sort(sorter);
    by.other.sort(sorter);

    return [...by.fox, ...by.panda, ...by.pig, ...by.other];
  }, []);

  if (!isOpen) return null;

  const stop = (e) => e.stopPropagation();

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-80 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-6"
    >
      <div
        onClick={stop}
        className="
          w-full max-w-170 bg-white rounded-3xl shadow-2xl
          border border-white/40 overflow-hidden
          animate-in fade-in zoom-in-95 duration-200
        "
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h3 className="text-xl sm:text-2xl font-semibold text-gray-900 tracking-tight">
              Choose a profile
            </h3>
            <p className="text-sm sm:text-base text-gray-500 mt-1">
              Select an avatar or upload your own photo.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-gray-100 transition shrink-0"
            aria-label="Close"
            disabled={loading}
          >
            <IconX size={20} className="text-gray-700" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          <div className="max-h-[52vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-5 gap-3">
              {orderedAvatars.map((src) => {
                const srcPath = toPathname(src);
                const isSelected = srcPath === selectedPath;
                const imgSrc = toAbsoluteUrl(src);

                return (
                  <button
                    key={src}
                    onClick={() => onPick?.(src)}
                    disabled={loading}
                    title={filenameOf(src)}
                    className={`
                      relative rounded-2xl overflow-hidden bg-white
                      border transition-all duration-200
                      ${
                        isSelected
                          ? "border-[#F28920] ring-2 ring-[#F28920]/25 shadow-sm scale-[1.02]"
                          : "border-gray-200 hover:border-[#F28920]/50 hover:shadow-md hover:-translate-y-0.5"
                      }
                      ${loading ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}
                    `}
                  >
                    <img
                      src={imgSrc}
                      alt="preset avatar"
                      className="w-full aspect-square object-cover"
                      draggable={false}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = `${BACKEND_ORIGIN}/profiles/blank.png`;
                      }}
                    />

                    <div className="absolute inset-0 bg-black/0 hover:bg-black/3 transition-colors" />

                    {isSelected && (
                      <div className="absolute top-2 right-2 bg-white rounded-full p-1.5 shadow-md border border-[#F28920]/15">
                        <IconCheck size={13} className="text-[#F28920]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Helper / Actions */}
          <div className="mt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs sm:text-sm text-gray-500">
              Your selected avatar will update instantly.
            </p>

            <button
              type="button"
              onClick={onUploadClick}
              disabled={loading}
              className="
                inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl
                bg-white border border-gray-200 shadow-sm
                hover:bg-gray-50 hover:shadow-md transition
                text-sm font-medium text-gray-700
                disabled:opacity-60 disabled:cursor-not-allowed
                self-start sm:self-auto
              "
            >
              <IconUpload size={16} />
              Upload photo
            </button>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-end">
          <button
            onClick={onClose}
            className="
              px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200
              transition font-medium text-gray-700
              disabled:opacity-60 disabled:cursor-not-allowed
            "
            disabled={loading}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}