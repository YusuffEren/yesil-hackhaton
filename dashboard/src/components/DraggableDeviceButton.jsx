import { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Droplets, GripVertical } from "lucide-react";

export function DraggableDeviceButton({ onDragStart, onDragEnd }) {
  const [dragging, setDragging] = useState(false);
  const ghostRef = useRef(null);

  const handleDragStart = (e) => {
    // Create a pin-shaped ghost element as the drag image
    const ghost = document.createElement("div");
    ghost.style.cssText = `
      position: fixed; top: -200px; left: -200px;
      width: 52px; height: 64px;
      display: flex; flex-direction: column; align-items: center;
      pointer-events: none; z-index: 9999;
    `;
    ghost.innerHTML = `
      <div style="
        width:52px;height:52px;background:#0284c7;
        border-radius:50% 50% 50% 0;transform:rotate(-45deg);
        border:3px solid white;
        box-shadow:0 4px 16px rgba(2,132,199,0.5);
        display:flex;align-items:center;justify-content:center;
      ">
        <div style="transform:rotate(45deg);display:flex;align-items:center;justify-content:center;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22a10 10 0 0 1-10-10c0-5.52 4.48-10 10-10s10 4.48 10 10a10 10 0 0 1-10 10z"/>
            <path d="M8 12h8M12 8v8"/>
          </svg>
        </div>
      </div>
    `;
    document.body.appendChild(ghost);
    ghostRef.current = ghost;
    e.dataTransfer.setDragImage(ghost, 26, 52);
    e.dataTransfer.setData("text/plain", "device-add");
    setDragging(true);
    onDragStart();
  };

  const handleDragEnd = () => {
    if (ghostRef.current) {
      document.body.removeChild(ghostRef.current);
      ghostRef.current = null;
    }
    setDragging(false);
    onDragEnd();
  };

  return (
    <div className="flex flex-col items-center gap-1.5">
      <motion.div
        draggable
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.97 }}
        animate={dragging ? { opacity: 0.4, scale: 0.95 } : { opacity: 1, scale: 1 }}
        transition={{ duration: 0.15 }}
        className="flex items-center gap-2.5 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl shadow-md cursor-grab active:cursor-grabbing select-none transition-colors"
        style={{ fontWeight: 500 }}
      >
        <GripVertical size={14} className="opacity-60 shrink-0" />
        <Droplets size={16} className="shrink-0" />
        <span className="text-sm">Cihaz Ekle</span>
      </motion.div>
      <AnimatePresence>
        {!dragging && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-xs text-gray-400 text-center"
          >
            Haritaya sürükle & bırak
          </motion.p>
        )}
        {dragging && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-xs text-sky-600 text-center"
            style={{ fontWeight: 500 }}
          >
            Haritaya bırak…
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
