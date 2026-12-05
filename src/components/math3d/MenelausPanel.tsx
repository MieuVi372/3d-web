import React, { useMemo, useState } from 'react';
import { Eye, Sparkles } from 'lucide-react';
import { MenelausResult, V3, computeMenelausTheorem } from '../../utils/geometryOps';

export interface MenelausPanelProps {
  triIds: [string, string, string];
  triCoords: [V3, V3, V3];
  availableIds: string[];
  onChangeVertex: (slot: 0 | 1 | 2, newId: string) => void;
  onAlign3DCamera: () => void;
  onApplyTo3D: (res: MenelausResult, tAB: number, tAC: number) => void;
  onClose?: () => void;
}

export const MenelausPanel: React.FC<MenelausPanelProps> = ({
  triIds,
  triCoords,
  availableIds,
  onChangeVertex,
  onAlign3DCamera,
  onApplyTo3D,
  onClose,
}) => {
  const [tAB, setTAB] = useState<number>(0.5);
  const [tAC, setTAC] = useState<number>(0.3);

  const res = useMemo(
    () => computeMenelausTheorem(triCoords[0], triCoords[1], triCoords[2], tAB, tAC),
    [triCoords, tAB, tAC]
  );

  // Map 2D plane coordinates into clean padded 420x250 SVG coordinates
  const svgPts = useMemo(() => {
    if (!res) return null;
    const raw: [number, number][] = [res.a2d, res.b2d, res.c2d, res.m2d, res.n2d];
    if (res.p2d) {
      // Clamp extreme faraway intersections purely for viewport scaling while showing true triangle cleanly
      const bx = res.b2d[0];
      const by = res.b2d[1];
      const dx = res.p2d[0] - bx;
      const dy = res.p2d[1] - by;
      const dist = Math.hypot(dx, dy);
      const maxSpan = 10;
      if (dist > maxSpan) {
        raw.push([bx + (dx / dist) * maxSpan, by + (dy / dist) * maxSpan]);
      } else {
        raw.push(res.p2d);
      }
    }
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of raw) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const span = Math.max(0.5, maxX - minX, maxY - minY);
    const padX = 36;
    const padY = 28;
    const w = 420 - padX * 2;
    const h = 235 - padY * 2;
    const scale = Math.min(w / Math.max(0.5, maxX - minX), h / Math.max(0.5, maxY - minY));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const mapPt = ([x, y]: [number, number]): [number, number] => [
      210 + (x - cx) * (Number.isFinite(scale) ? scale : 40),
      118 - (y - cy) * (Number.isFinite(scale) ? scale : 40),
    ];
    void span;
    return {
      A: mapPt(res.a2d),
      B: mapPt(res.b2d),
      C: mapPt(res.c2d),
      M: mapPt(res.m2d),
      N: mapPt(res.n2d),
      P: res.p2d ? mapPt(raw[raw.length - 1]) : null,
    };
  }, [res]);

  return (
    <div className="p-4 rounded-2xl bg-slate-900/95 border border-cyan-500/40 shadow-2xl flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-400/40">
            3D → 2D Menelaus
          </span>
          <span className="text-xs font-bold text-white">
            Trải phẳng mặt ({triIds.join('')})
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={onAlign3DCamera}
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 flex items-center gap-1"
            title="Xoay camera 3D nhìn thẳng góc vào mặt phẳng này"
          >
            <Eye className="w-3 h-3" />
            <span>Nhìn thẳng 3D</span>
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="px-2 py-1 rounded-lg text-[11px] text-slate-400 hover:text-white bg-slate-800 border border-slate-700"
            >
              Đóng
            </button>
          )}
        </div>
      </div>

      {/* Vertex selectors to pick any 3 vertices from the 3D solid */}
      <div className="flex items-center gap-2 text-xs">
        <span className="text-[11px] text-slate-400">Tam giác:</span>
        {([0, 1, 2] as const).map((slot) => (
          <select
            key={slot}
            value={triIds[slot]}
            onChange={(e) => onChangeVertex(slot, e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono text-sky-300 focus:border-cyan-400 focus:outline-none"
          >
            {availableIds.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        ))}
        <span className="text-[11px] text-slate-400 ml-auto font-mono">
          cắt {triIds[0]}{triIds[1]}, {triIds[0]}{triIds[2]} → {triIds[1]}{triIds[2]}
        </span>
      </div>

      {/* Flattened 2D Interactive SVG Diagram */}
      {svgPts && res ? (
        <svg viewBox="0 0 420 235" className="w-full h-48 rounded-xl bg-slate-950 border border-slate-800">
          {/* Shaded 2D Triangle ABC */}
          <polygon
            points={`${svgPts.A[0]},${svgPts.A[1]} ${svgPts.B[0]},${svgPts.B[1]} ${svgPts.C[0]},${svgPts.C[1]}`}
            fill="rgba(56, 189, 248, 0.12)"
            stroke="#e2e8f0"
            strokeWidth="2"
          />

          {/* Extended base ray B-C to P (dashed) */}
          {svgPts.P && (
            <line
              x1={res.sBC !== null && res.sBC < 0 ? svgPts.B[0] : svgPts.C[0]}
              y1={res.sBC !== null && res.sBC < 0 ? svgPts.B[1] : svgPts.C[1]}
              x2={svgPts.P[0]}
              y2={svgPts.P[1]}
              stroke="#94a3b8"
              strokeWidth="1.6"
              strokeDasharray="5 4"
            />
          )}

          {/* Transversal line MN extending to P */}
          <line
            x1={svgPts.M[0]}
            y1={svgPts.M[1]}
            x2={svgPts.P ? svgPts.P[0] : svgPts.N[0]}
            y2={svgPts.P ? svgPts.P[1] : svgPts.N[1]}
            stroke="#ef4444"
            strokeWidth="2"
            strokeDasharray={svgPts.P ? undefined : '4 3'}
          />
          <line x1={svgPts.M[0]} y1={svgPts.M[1]} x2={svgPts.N[0]} y2={svgPts.N[1]} stroke="#f87171" strokeWidth="2.4" />

          {/* Vertices A, B, C */}
          {[
            { label: triIds[0], pt: svgPts.A, color: '#38bdf8' },
            { label: triIds[1], pt: svgPts.B, color: '#38bdf8' },
            { label: triIds[2], pt: svgPts.C, color: '#38bdf8' },
            { label: 'M', pt: svgPts.M, color: '#facc15' },
            { label: 'N', pt: svgPts.N, color: '#facc15' },
            ...(svgPts.P ? [{ label: 'I', pt: svgPts.P, color: '#ef4444' }] : []),
          ].map((item) => (
            <g key={item.label}>
              <circle cx={item.pt[0]} cy={item.pt[1]} r="4" fill={item.color} stroke="#0f172a" strokeWidth="1.2" />
              <text
                x={item.pt[0] + 6}
                y={item.pt[1] - 6}
                fill={item.color}
                fontSize="11"
                fontWeight="bold"
                fontFamily="monospace"
              >
                {item.label}
              </text>
            </g>
          ))}
        </svg>
      ) : (
        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-amber-300">
          3 đỉnh đang thẳng hàng — hãy chọn 3 đỉnh không thẳng hàng để trải phẳng 2D.
        </div>
      )}

      {/* Sliders for M on AB and N on AC */}
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="flex flex-col gap-1">
          <div className="flex justify-between font-mono text-[11px] text-amber-300">
            <span>M ∈ {triIds[0]}{triIds[1]}</span>
            <span>{(tAB * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min={0.15}
            max={0.85}
            step={0.05}
            value={tAB}
            onChange={(e) => setTAB(Number(e.target.value))}
            className="accent-amber-400 cursor-pointer"
          />
        </div>
        <div className="flex flex-col gap-1">
          <div className="flex justify-between font-mono text-[11px] text-amber-300">
            <span>N ∈ {triIds[0]}{triIds[2]}</span>
            <span>{(tAC * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min={0.15}
            max={0.85}
            step={0.05}
            value={tAC}
            onChange={(e) => setTAC(Number(e.target.value))}
            className="accent-amber-400 cursor-pointer"
          />
        </div>
      </div>

      {/* Live Menelaus Product Check */}
      {res && (
        <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-[11px] font-mono flex flex-col gap-1.5">
          {res.parallel ? (
            <span className="text-amber-300">
              MN ∥ {triIds[1]}{triIds[2]} (tỉ lệ bằng nhau → giao điểm ở vô cực). Hãy kéo M hoặc N lệch nhau!
            </span>
          ) : (
            <>
              <div className="text-slate-300 flex flex-wrap items-center gap-1">
                <span className="text-cyan-300 font-bold">Menelaus:</span>
                <span>
                  (MA/MB)={res.ratios.maOverMb.toFixed(2)} · (IB/IC)={res.ratios.pbOverPc?.toFixed(2)} · (NC/NA)={res.ratios.ncOverNa.toFixed(2)}
                </span>
                <span className="text-emerald-300 font-bold">= {res.ratios.product?.toFixed(3)}</span>
              </div>
              <button
                onClick={() => onApplyTo3D(res, tAB, tAC)}
                className="w-full py-1.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-sans font-bold text-xs flex items-center justify-center gap-1.5 hover:brightness-110 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Đẩy giao tuyến MN & điểm I vào hình 3D</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
