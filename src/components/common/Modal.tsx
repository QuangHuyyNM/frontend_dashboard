import React, { useEffect } from "react";
import { XCircle } from "lucide-react";

type Size = "sm" | "md" | "lg" | "xl";

interface ModalProps {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  /**
   * If false, modal renders nothing. Keeps backward compatibility (default true).
   * Should be controlled by parent component (e.g., based on modalState).
   */
  open?: boolean;
  /**
   * Allow closing by clicking the backdrop. Default true.
   */
  closeOnBackdrop?: boolean;
  /**
   * Size controls the max width of the modal content.
   */
  size?: Size;
  /**
   * Optional footer area — useful for actions (you can pass buttons).
   */
  footer?: React.ReactNode | null;
}

const sizeClassMap: Record<Size, string> = {
  sm: "max-w-md",
  md: "max-w-2xl",
  lg: "max-w-4xl",
  xl: "max-w-6xl",
};

export const Modal: React.FC<ModalProps> = ({
  title,
  children,
  onClose,
  open = true,
  closeOnBackdrop = true,
  size = "md",
  footer = null,
}) => {
  useEffect(() => {
    if (!open) return;

    // prevent body scroll while modal open
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // close on Escape
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const containerClick = (e: React.MouseEvent) => {
    if (!closeOnBackdrop) return;
    // close only when clicking on the backdrop (not inside modal box)
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[100]"
      onMouseDown={containerClick}
      aria-modal="true"
      role="dialog"
      aria-label={title}
    >
      <div
        className={`bg-white text-gray-900 p-6 rounded-2xl shadow-2xl transition-all transform w-full mx-4 animate-fade-in-up ${sizeClassMap[size]}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-bold text-center text-green-800 flex-1">
            {title}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 transition-colors duration-200 rounded-full p-1 ml-4"
            aria-label="Close modal"
            title="Đóng"
          >
            <XCircle size={28} />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[70vh] overflow-y-auto pr-1 text-base text-gray-700 leading-relaxed">
          {children}
        </div>

        {/* Footer */}
        {footer !== null && (
          <div className="mt-6 pt-4 border-t border-gray-200 flex items-center justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;
