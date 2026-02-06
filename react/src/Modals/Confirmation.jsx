import React from "react";
import Modal from "react-modal";

Modal.setAppElement("#root");

export default function ConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Confirm Deletion",
  message = "Are you sure you want to delete this entry? This action cannot be undone.",
  confirmText = "Delete",
  cancelText = "Cancel",
  confirmButtonClass = "bg-red-600 hover:bg-red-700",
}) {
  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={onClose}
      className="fixed inset-0 flex items-center justify-center p-4 outline-none"
      overlayClassName="fixed inset-0 bg-black/40 backdrop-blur-sm"
    >
      <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-6 border border-gray-200">
        <h2 className="text-xl font-bold text-gray-900 mb-4">{title}</h2>
        
        <p className="text-gray-600 mb-8">{message}</p>

        <div className="flex justify-end gap-4">
          <button
            type="button"
            onClick={onClose}
            className="
              px-5 py-2.5 text-gray-700 font-medium rounded-lg 
              hover:bg-gray-100 hover:text-gray-900 transition-colors
            "
          >
            {cancelText}
          </button>
          
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`
              px-6 py-2.5 text-white font-medium rounded-lg 
              transition-colors shadow-md ${confirmButtonClass}
            `}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
}