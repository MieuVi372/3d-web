import React, { useEffect, useState } from 'react';
import { AI_READY_MESSAGE } from '../../utils/fallback';

export const Footer: React.FC = () => {
  const [online, setOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [reconnectedBanner, setReconnectedBanner] = useState<boolean>(false);

  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      setReconnectedBanner(true);
      window.setTimeout(() => setReconnectedBanner(false), 4000);
    };
    const onOffline = () => {
      setOnline(false);
      setReconnectedBanner(false);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return (
    <footer className="w-full border-t border-white/10 bg-[#0F172A] px-4 lg:px-8 py-4 text-xs text-slate-400">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
        <span className="text-slate-300 font-medium">
          EDUVERSE 3D • Dạy bằng trải nghiệm trực quan (Toán • Lý • Hóa Lớp 9–12)
        </span>
        <div className="flex items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
              online
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
            }`}
          >
            {reconnectedBanner
              ? `🟢 ${AI_READY_MESSAGE}`
              : online
                ? '🟢 Kết nối ổn định • AI & 3D sẵn sàng'
                : '🟠 Ngoại tuyến • Vẽ tay, Manelau & 190 Bài sẵn sàng'}
          </span>
        </div>
      </div>
    </footer>
  );
};
