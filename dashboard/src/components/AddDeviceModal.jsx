import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, CheckCircle, AlertCircle, Layers, Crosshair } from "lucide-react";

const EMPTY = { name: "", filterCount: "" };

export function AddDeviceModal({ open, pendingCoords, onPickCoords, onSubmit, onClose }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) { setForm(EMPTY); setErrors({}); setSubmitted(false); }
  }, [open]);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const validate = () => {
    const e = {};
    const fc = Number(form.filterCount);
    if (form.filterCount === "" || isNaN(fc) || fc < 1 || !Number.isInteger(fc))
      e.filterCount = "En az 1 filtre girin";
    if (!pendingCoords) e.coords = "Haritadan konum seçin";
    return e;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    onSubmit({
      name: form.name.trim() || `Cihaz #${Date.now().toString().slice(-4)}`,
      address: "",
      filterSaturation: 0,
      pollutionPpm: 0,
      flowRate: 0,
      filterCount: Number(form.filterCount),
      lat: pendingCoords.lat,
      lng: pendingCoords.lng,
    });
    setSubmitted(true);
    setTimeout(() => onClose(), 1400);
  };

  const deviceLabel = form.name.trim() || "Yeni Cihaz";

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 z-30" onClick={onClose} />

          <motion.div
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-sm bg-white z-40 flex flex-col shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div>
                <h2 style={{ fontWeight: 600 }}>Yeni Cihaz Ekle</h2>
                <p className="text-xs text-gray-400 mt-0.5">Haritada seçilen konuma cihaz yerleştirilecek</p>
              </div>
              <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
                <X size={16} />
              </button>
            </div>

            {submitted ? (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                className="flex-1 flex flex-col items-center justify-center gap-3 px-6">
                <div className="w-14 h-14 bg-sky-100 rounded-full flex items-center justify-center">
                  <CheckCircle size={28} className="text-sky-600" />
                </div>
                <p className="text-gray-900" style={{ fontWeight: 600 }}>Cihaz eklendi!</p>
                <p className="text-sm text-gray-400 text-center">{deviceLabel} haritaya eklendi.</p>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-y-auto">
                <div className="px-5 py-6 space-y-5 flex-1">

                  {/* Konum göstergesi */}
                  <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 border-dashed ${pendingCoords ? "border-sky-300 bg-sky-50" : errors.coords ? "border-red-300 bg-red-50" : "border-gray-200 bg-gray-50"}`}>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${pendingCoords ? "bg-sky-100" : "bg-gray-100"}`}>
                      {pendingCoords ? <CheckCircle size={16} className="text-sky-600" /> : <Crosshair size={16} className="text-gray-400" />}
                    </div>
                    <div className="min-w-0">
                      {pendingCoords ? (
                        <>
                          <p className="text-xs text-sky-700" style={{ fontWeight: 500 }}>Konum seçildi</p>
                          <p className="text-xs text-sky-600 font-mono">{pendingCoords.lat.toFixed(5)}, {pendingCoords.lng.toFixed(5)}</p>
                        </>
                      ) : (
                        <>
                          <p className="text-xs text-gray-700" style={{ fontWeight: 500 }}>Haritaya tıklayarak konum seçin</p>
                          <p className="text-xs text-gray-400">Panel açıkken haritaya tıklayabilirsiniz</p>
                        </>
                      )}
                    </div>
                  </div>
                  {errors.coords && <p className="-mt-3 text-xs text-red-500 flex items-center gap-1"><AlertCircle size={11} />{errors.coords}</p>}

                  {/* Cihaz adı — isteğe bağlı */}
                  <div>
                    <label className="block text-xs text-gray-500 mb-1.5" style={{ fontWeight: 500 }}>
                      Cihaz Adı <span className="text-gray-300">(isteğe bağlı)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="örn. Manisa KF-07"
                      value={form.name}
                      onChange={set("name")}
                      className="w-full px-3 py-2.5 text-sm rounded-xl border border-gray-200 bg-gray-50 outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-400 transition-all"
                    />
                  </div>

                  {/* Filtre sayısı — zorunlu */}
                  <div>
                    <label className="block text-xs text-gray-500 mb-1.5" style={{ fontWeight: 500 }}>
                      Kaç filtre var? <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <Layers size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="number"
                        min={1}
                        step={1}
                        placeholder="örn. 4"
                        value={form.filterCount}
                        onChange={set("filterCount")}
                        className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border outline-none transition-all ${errors.filterCount ? "border-red-300 bg-red-50 focus:ring-2 focus:ring-red-100" : "border-gray-200 bg-gray-50 focus:ring-2 focus:ring-sky-200 focus:border-sky-400"}`}
                      />
                    </div>
                    {errors.filterCount && (
                      <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><AlertCircle size={11} />{errors.filterCount}</p>
                    )}
                  </div>

                  {/* Başlangıç değerleri bilgi kartı */}
                  <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                    <p className="text-xs text-gray-400" style={{ fontWeight: 500 }}>Başlangıç değerleri</p>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {[
                        { label: "Yağ doygunluğu", value: "%0" },
                        { label: "Debi", value: "0 L/dk" },
                        { label: "Kirlilik", value: "0 ppm" },
                        { label: "Durum", value: "Temiz" },
                      ].map(({ label, value }) => (
                        <div key={label} className="flex items-center justify-between bg-white rounded-lg px-2.5 py-1.5 border border-gray-100">
                          <span className="text-gray-400">{label}</span>
                          <span className="text-gray-700" style={{ fontWeight: 500 }}>{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="px-5 py-4 border-t border-gray-100 flex gap-3">
                  <button type="button" onClick={onClose}
                    className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
                    İptal
                  </button>
                  <button type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm transition-colors flex items-center justify-center gap-2"
                    style={{ fontWeight: 500 }}>
                    <CheckCircle size={15} />Ekle
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
