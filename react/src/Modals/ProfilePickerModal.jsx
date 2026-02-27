import React, { useEffect } from "react";
import { IconX, IconCheck } from "@tabler/icons-react";
import { PRESET_AVATARS } from "../data/presetAvatars";

export default function ProfilePickerModal({
  isOpen,
  onClose,
  onPick,
  selected,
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

  if (!isOpen) return null;

  const stop = (e) => e.stopPropagation();

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-80 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
    >
      <div
        onClick={stop}
        className="
          w-full sm:max-w-xl bg-white rounded-2xl shadow-2xl border border-white/30
          animate-in fade-in zoom-in-95 duration-200
          overflow-hidden
        "
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Choose a profile</h3>
            <p className="text-sm text-gray-500">
              Pick an existing avatar (like SHAREit).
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

        {/* Body */}
        <div className="px-5 py-5">
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-4">
            {PRESET_AVATARS.map((src) => {
              const isSelected = src === selected;

              return (
                <button
                  key={src}
                  onClick={() => onPick?.(src)}
                  disabled={loading}
                  className={`
                    relative group rounded-2xl overflow-hidden
                    border transition-all
                    ${
                      isSelected
                        ? "border-[#F28920] ring-2 ring-[#F28920]/40"
                        : "border-gray-200 hover:border-[#F28920]/60"
                    }
                    ${loading ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}
                  `}
                  title={src.split("/").pop()}
                >
                  <img
                    src={src}
                    alt="preset avatar"
                    className="w-full aspect-square object-cover"
                    draggable={false}
                  />

                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />

                  {isSelected && (
                    <div className="absolute top-2 right-2 bg-white/90 rounded-full p-1 shadow">
                      <IconCheck size={16} className="text-[#F28920]" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-5 text-xs text-gray-500">
            Tip: You can still upload a custom photo by using your existing upload.
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-200 flex items-center justify-end gap-3">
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