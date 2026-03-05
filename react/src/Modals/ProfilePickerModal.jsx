import React, { useEffect, useMemo, useState } from "react";
import { IconX, IconCheck } from "@tabler/icons-react";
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

// Group avatars so rows are: FOX -> PANDA -> PIG (based on filename prefix)
const getGroupKey = (src) => {
  const name = String(src).split("/").pop()?.toLowerCase() || "";
  if (name.startsWith("fox")) return "fox";
  if (name.startsWith("panda")) return "panda";
  if (name.startsWith("pig")) return "pig";
  return "other";
};

const GROUP_ORDER = ["fox", "panda", "pig", "other"];
const GROUP_LABEL = {
  fox: "Fox",
  panda: "Panda",
  pig: "Pig",
  other: "Other",
};

export default function ProfilePickerModal({
  isOpen,
  onClose,
  onPick,
  selected,
  loading = false,
}) {
  // Optional: a tiny UX improvement so users can switch between groups on small screens
  const [activeGroup, setActiveGroup] = useState("all");

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) setActiveGroup("all");
  }, [isOpen]);

  const stop = (e) => e.stopPropagation();
  const selectedPath = toPathname(selected);

  const grouped = useMemo(() => {
    const clean = PRESET_AVATARS.filter(Boolean).map(String);

    // stable grouping + stable ordering inside each group
    const buckets = { fox: [], panda: [], pig: [], other: [] };
    clean.forEach((src) => {
      const key = getGroupKey(src);
      buckets[key] = buckets[key] || [];
      buckets[key].push(src);
    });

    // sort each group naturally-ish by filename
    Object.keys(buckets).forEach((k) => {
      buckets[k].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    });

    return buckets;
  }, []);

  const groupsForTabs = GROUP_ORDER.filter((k) => grouped[k]?.length);

  if (!isOpen) return null;

  const renderAvatarButton = (src) => {
    const srcPath = toPathname(src);
    const isSelected = srcPath === selectedPath;
    const imgSrc = toAbsoluteUrl(src);

    return (
      <button
        key={src}
        onClick={() => onPick?.(src)}
        disabled={loading}
        className={`
          relative group rounded-2xl overflow-hidden border bg-white
          transition-all duration-200
          focus:outline-none focus:ring-2 focus:ring-[#F28920]/35
          ${
            isSelected
              ? "border-[#F28920] ring-2 ring-[#F28920]/35"
              : "border-gray-200 hover:border-[#F28920]/60 hover:shadow-sm"
          }
          ${loading ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}
        `}
        title={src.split("/").pop()}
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

        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />

        {isSelected && (
          <div className="absolute top-2 right-2 bg-white/90 rounded-full p-1 shadow">
            <IconCheck size={16} className="text-[#F28920]" />
          </div>
        )}
      </button>
    );
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-80 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
    >
      <div
        onClick={stop}
        className="
          w-full sm:max-w-lg bg-white rounded-2xl shadow-2xl border border-white/30
          animate-in fade-in zoom-in-95 duration-200 overflow-hidden
        "
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Choose a profile</h3>
            <p className="text-sm text-gray-500">
              Pick an avatar or upload a custom photo.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition"
            aria-label="Close"
            disabled={loading}
          >
            <IconX size={20} />
          </button>
        </div>

        {/* Tabs (helps on small screens, still keeps rows grouped) */}
        <div className="px-6 pt-4">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveGroup("all")}
              disabled={loading}
              className={`
                px-3 py-1.5 rounded-full text-sm border transition
                ${
                  activeGroup === "all"
                    ? "bg-[#F28920]/10 border-[#F28920]/30 text-[#F28920]"
                    : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                }
              `}
            >
              All
            </button>

            {groupsForTabs.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setActiveGroup(g)}
                disabled={loading}
                className={`
                  px-3 py-1.5 rounded-full text-sm border transition
                  ${
                    activeGroup === g
                      ? "bg-[#F28920]/10 border-[#F28920]/30 text-[#F28920]"
                      : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                  }
                `}
              >
                {GROUP_LABEL[g] || g}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-5">
          {(activeGroup === "all" ? GROUP_ORDER : [activeGroup])
            .filter((g) => grouped[g]?.length)
            .map((g) => (
              <section key={g} className="space-y-3">
                {/* Section header */}
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-900">
                    {GROUP_LABEL[g] || g}
                  </p>
                  <span className="text-xs text-gray-500">
                    {grouped[g].length} options
                  </span>
                </div>

                {/* Grid: each group is its own block (so rows make sense) */}
                <div className="grid grid-cols-5 sm:grid-cols-5 gap-3">
                  {grouped[g].map(renderAvatarButton)}
                </div>
              </section>
            ))}

          <div className="pt-2 text-xs text-gray-500">
            Tip: Your selected avatar updates instantly. Uploading a photo will replace it.
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg bg-gray-100 hover:bg-gray-200 transition font-medium text-gray-700"
            disabled={loading}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}