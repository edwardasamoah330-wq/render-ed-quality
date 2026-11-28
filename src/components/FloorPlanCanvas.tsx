import React, { useMemo, useRef, useState } from 'react';
import { Download, Compass, ZoomIn, ZoomOut, RotateCcw, Layers } from 'lucide-react';
import type { ArchitecturalProject, FloorPlanRoom } from '../types/architecture';

interface FloorPlanCanvasProps {
  project: ArchitecturalProject;
}

const ZONE_FILL: Record<string, { bg: string; stroke: string; badge: string }> = {
  living: { bg: '#FEF3C7', stroke: '#B45309', badge: '#D97706' },
  private: { bg: '#E0E7FF', stroke: '#3730A3', badge: '#4F46E5' },
  workspace: { bg: '#DBEAFE', stroke: '#1D4ED8', badge: '#2563EB' },
  cultural: { bg: '#FCE7F3', stroke: '#9D174D', badge: '#DB2777' },
  circulation: { bg: '#F1F5F9', stroke: '#334155', badge: '#475569' },
  service: { bg: '#E2E8F0', stroke: '#475569', badge: '#64748B' },
  outdoor: { bg: '#D1FAE5', stroke: '#047857', badge: '#059669' },
};

export const FloorPlanCanvas: React.FC<FloorPlanCanvasProps> = ({ project }) => {
  const [levelIdx, setLevelIdx] = useState(0);
  const [selectedRoom, setSelectedRoom] = useState<FloorPlanRoom | null>(null);
  const [zoom, setZoom] = useState(1);
  const [blueprintMode, setBlueprintMode] = useState<'presentation' | 'blueprint'>('presentation');
  const svgRef = useRef<SVGSVGElement | null>(null);

  const safeIdx = Math.min(levelIdx, Math.max(0, project.levels.length - 1));
  const currentLevel = project.levels[safeIdx];

  const metrics = useMemo(() => {
    if (!currentLevel) return { totalArea: 0, roomCount: 0 };
    const totalArea = currentLevel.rooms.reduce((sum, r) => sum + r.width * r.depth, 0);
    return {
      totalArea: Math.round(totalArea),
      roomCount: currentLevel.rooms.length,
    };
  }, [currentLevel]);

  if (!currentLevel) {
    return (
      <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-500">
        No floor plan levels available for this project.
      </div>
    );
  }

  const scale = 26;
  const cx = 480;
  const cy = 320;
  const toX = (m: number) => cx + m * scale;
  const toY = (m: number) => cy + m * scale;

  const isBlue = blueprintMode === 'blueprint';

  const handleExportSVG = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgRef.current);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.toLowerCase().replace(/\s+/g, '-')}-L${currentLevel.levelNumber}-plan.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportDXF = () => {
    const lines: string[] = [
      '0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '6', '0', 'ENDSEC',
      '0', 'SECTION', '2', 'ENTITIES',
    ];
    currentLevel.rooms.forEach((room) => {
      const x1 = room.x;
      const y1 = -room.y;
      const x2 = room.x + room.width;
      const y2 = -(room.y + room.depth);
      const pts: Array<[number, number, number, number]> = [
        [x1, y1, x2, y1],
        [x2, y1, x2, y2],
        [x2, y2, x1, y2],
        [x1, y2, x1, y1],
      ];
      pts.forEach(([ax, ay, bx, by]) => {
        lines.push(
          '0', 'LINE',
          '8', `A-WALL-${room.zone.toUpperCase()}`,
          '10', ax.toFixed(3), '20', ay.toFixed(3), '30', currentLevel.elevation.toFixed(3),
          '11', bx.toFixed(3), '21', by.toFixed(3), '31', currentLevel.elevation.toFixed(3)
        );
      });
      lines.push(
        '0', 'TEXT',
        '8', 'A-AREA-IDEN',
        '10', (x1 + room.width / 2).toFixed(3),
        '20', (y1 - room.depth / 2).toFixed(3),
        '30', currentLevel.elevation.toFixed(3),
        '40', '0.45',
        '1', `${room.name} (${(room.width * room.depth).toFixed(1)} sqm)`
      );
    });
    lines.push('0', 'ENDSEC', '0', 'EOF');
    const blob = new Blob([lines.join('\n')], { type: 'application/dxf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.toLowerCase().replace(/\s+/g, '-')}-L${currentLevel.levelNumber}.dxf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const gridCols = ['A', 'B', 'C', 'D', 'E', 'F'];
  const gridRows = ['1', '2', '3', '4', '5'];

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400 mr-1 shrink-0" />
          {project.levels.map((lvl, idx) => (
            <button
              key={lvl.levelNumber}
              type="button"
              onClick={() => {
                setLevelIdx(idx);
                setSelectedRoom(null);
              }}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                safeIdx === idx
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              L{String(lvl.levelNumber).padStart(2, '0')} · {lvl.name.split('—')[1]?.trim() || lvl.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setBlueprintMode('presentation')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                !isBlue ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Colored Plan
            </button>
            <button
              type="button"
              onClick={() => setBlueprintMode('blueprint')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                isBlue ? 'bg-blue-700 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Blueprint
            </button>
          </div>

          <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-700 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.15).toFixed(2)))}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Zoom out floor plan"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono tabular-nums px-1.5 text-slate-600 dark:text-slate-300">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Zoom in floor plan"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Reset zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportDXF}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-xs font-medium text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export DXF</span>
          </button>
          <button
            type="button"
            onClick={handleExportSVG}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export SVG</span>
          </button>
        </div>
      </div>

      {/* Main Blueprint Viewport + Room Schedule Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div
          className={`lg:col-span-8 rounded-xl border overflow-hidden relative ${
            isBlue
              ? 'bg-[#092147] border-blue-900 text-blue-100'
              : 'bg-[#FBF9F4] border-slate-200 dark:border-slate-800 text-slate-900'
          }`}
        >
          <div className="overflow-auto max-h-[580px]">
            <svg
              ref={svgRef}
              viewBox="0 0 960 640"
              className="h-auto min-h-[400px] sm:min-h-[480px] transition-all duration-150 block"
              style={{ width: `${Math.round(zoom * 100)}%`, minWidth: '100%' }}
            >
              <defs>
                <pattern id="archGridMinor" width={scale} height={scale} patternUnits="userSpaceOnUse">
                  <path
                    d={`M ${scale} 0 L 0 0 0 ${scale}`}
                    fill="none"
                    stroke={isBlue ? 'rgba(147, 197, 253, 0.14)' : 'rgba(148, 163, 184, 0.22)'}
                    strokeWidth="0.7"
                  />
                </pattern>
                <pattern id="archGridMajor" width={scale * 5} height={scale * 5} patternUnits="userSpaceOnUse">
                  <rect width={scale * 5} height={scale * 5} fill="url(#archGridMinor)" />
                  <path
                    d={`M ${scale * 5} 0 L 0 0 0 ${scale * 5}`}
                    fill="none"
                    stroke={isBlue ? 'rgba(147, 197, 253, 0.32)' : 'rgba(100, 116, 139, 0.32)'}
                    strokeWidth="1"
                  />
                </pattern>
              </defs>

              <rect width="960" height="640" fill={isBlue ? '#092147' : '#FBF9F4'} />
              <rect width="960" height="640" fill="url(#archGridMajor)" />

              {/* Structural Axis Lines */}
              {gridCols.map((lbl, i) => {
                const gx = toX(-12.5 + i * 5);
                return (
                  <g key={lbl}>
                    <line
                      x1={gx}
                      y1={42}
                      x2={gx}
                      y2={600}
                      stroke={isBlue ? 'rgba(191, 219, 254, 0.28)' : 'rgba(100, 116, 139, 0.32)'}
                      strokeDasharray="6 6"
                      strokeWidth="1"
                    />
                    <circle
                      cx={gx}
                      cy={26}
                      r={12}
                      fill={isBlue ? '#1E3A8A' : '#FFFFFF'}
                      stroke={isBlue ? '#93C5FD' : '#334155'}
                      strokeWidth="1.2"
                    />
                    <text
                      x={gx}
                      y={30}
                      textAnchor="middle"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                      fill={isBlue ? '#EFF6FF' : '#0F172A'}
                    >
                      {lbl}
                    </text>
                  </g>
                );
              })}

              {gridRows.map((lbl, i) => {
                const gy = toY(-9 + i * 4.5);
                return (
                  <g key={lbl}>
                    <line
                      x1={48}
                      y1={gy}
                      x2={920}
                      y2={gy}
                      stroke={isBlue ? 'rgba(191, 219, 254, 0.28)' : 'rgba(100, 116, 139, 0.32)'}
                      strokeDasharray="6 6"
                      strokeWidth="1"
                    />
                    <circle
                      cx={28}
                      cy={gy}
                      r={12}
                      fill={isBlue ? '#1E3A8A' : '#FFFFFF'}
                      stroke={isBlue ? '#93C5FD' : '#334155'}
                      strokeWidth="1.2"
                    />
                    <text
                      x={28}
                      y={gy + 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                      fill={isBlue ? '#EFF6FF' : '#0F172A'}
                    >
                      {lbl}
                    </text>
                  </g>
                );
              })}

              {/* Colored Rooms + CAD Furniture Graphics */}
              {currentLevel.rooms.map((room) => {
                const rx = toX(room.x);
                const ry = toY(room.y);
                const rw = room.width * scale;
                const rd = room.depth * scale;
                const isSelected = selectedRoom?.id === room.id;
                const palette = ZONE_FILL[room.zone] || ZONE_FILL.living;
                const area = (room.width * room.depth).toFixed(1);

                return (
                  <g
                    key={room.id}
                    onClick={() => setSelectedRoom(room)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={rx}
                      y={ry}
                      width={rw}
                      height={rd}
                      fill={
                        isBlue
                          ? isSelected
                            ? 'rgba(59, 130, 246, 0.38)'
                            : 'rgba(30, 64, 175, 0.26)'
                          : isSelected
                            ? '#BFDBFE'
                            : palette.bg
                      }
                      fillOpacity={isBlue ? 1 : 0.72}
                      stroke={isBlue ? '#E0F2FE' : isSelected ? '#1D4ED8' : palette.stroke}
                      strokeWidth={room.zone === 'outdoor' ? 1.8 : 4.5}
                      strokeDasharray={room.zone === 'outdoor' ? '6 4' : undefined}
                    />

                    {/* Subtle Architectural Furniture & Stair Symbols */}
                    {room.zone === 'living' && rw > 90 && rd > 70 && (
                      <g opacity={isBlue ? 0.35 : 0.4} stroke={isBlue ? '#93C5FD' : '#92400E'} fill="none" strokeWidth="1.2">
                        <rect x={rx + 18} y={ry + 18} width={54} height={24} rx="3" />
                        <rect x={rx + 28} y={ry + 48} width={34} height={14} rx="2" />
                      </g>
                    )}
                    {room.zone === 'private' && rw > 80 && rd > 70 && (
                      <g opacity={isBlue ? 0.35 : 0.4} stroke={isBlue ? '#93C5FD' : '#3730A3'} fill="none" strokeWidth="1.2">
                        <rect x={rx + rw - 64} y={ry + 18} width={44} height={52} rx="2" />
                        <rect x={rx + rw - 58} y={ry + 22} width={14} height={10} rx="1" />
                        <rect x={rx + rw - 40} y={ry + 22} width={14} height={10} rx="1" />
                      </g>
                    )}
                    {room.zone === 'circulation' && rw > 60 && rd > 60 && (
                      <g opacity={isBlue ? 0.4 : 0.45} stroke={isBlue ? '#93C5FD' : '#334155'} strokeWidth="1">
                        {[0, 1, 2, 3, 4].map((step) => (
                          <line
                            key={step}
                            x1={rx + 14}
                            y1={ry + 16 + step * 9}
                            x2={rx + 56}
                            y2={ry + 16 + step * 9}
                          />
                        ))}
                      </g>
                    )}

                    {/* Window Glazing Indicators */}
                    {room.windows?.map((win, wi) => {
                      const wLen = Math.min(win.width, win.wall === 'N' || win.wall === 'S' ? room.width : room.depth) * scale;
                      const off = win.offset * scale;
                      if (win.wall === 'N') {
                        return <line key={wi} x1={rx + off} y1={ry} x2={rx + off + wLen} y2={ry} stroke="#0284C7" strokeWidth="6" />;
                      }
                      if (win.wall === 'S') {
                        return <line key={wi} x1={rx + off} y1={ry + rd} x2={rx + off + wLen} y2={ry + rd} stroke="#0284C7" strokeWidth="6" />;
                      }
                      if (win.wall === 'W') {
                        return <line key={wi} x1={rx} y1={ry + off} x2={rx} y2={ry + off + wLen} stroke="#0284C7" strokeWidth="6" />;
                      }
                      return <line key={wi} x1={rx + rw} y1={ry + off} x2={rx + rw} y2={ry + off + wLen} stroke="#0284C7" strokeWidth="6" />;
                    })}

                    {/* Door Swings */}
                    {room.doors?.map((door, di) => {
                      const dPx = door.width * scale;
                      const off = door.offset * scale;
                      if (door.wall === 'E' || door.wall === 'W') {
                        const dx = door.wall === 'E' ? rx + rw : rx;
                        const dy = ry + off;
                        return (
                          <path
                            key={di}
                            d={`M ${dx} ${dy} A ${dPx} ${dPx} 0 0 1 ${dx + (door.wall === 'E' ? -dPx : dPx)} ${dy + dPx}`}
                            fill="none"
                            stroke={isBlue ? '#FBBF24' : '#D97706'}
                            strokeWidth="1.6"
                            strokeDasharray="3 2"
                          />
                        );
                      }
                      const dx = rx + off;
                      const dy = door.wall === 'N' ? ry : ry + rd;
                      return (
                        <path
                          key={di}
                          d={`M ${dx} ${dy} A ${dPx} ${dPx} 0 0 1 ${dx + dPx} ${dy + (door.wall === 'N' ? dPx : -dPx)}`}
                          fill="none"
                          stroke={isBlue ? '#FBBF24' : '#D97706'}
                          strokeWidth="1.6"
                          strokeDasharray="3 2"
                        />
                      );
                    })}

                    {/* Room Labels & Dimensions */}
                    <text
                      x={rx + rw / 2}
                      y={ry + rd / 2 - 4}
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fill={isBlue ? '#F8FAFC' : '#0F172A'}
                    >
                      {room.name}
                    </text>
                    <text
                      x={rx + rw / 2}
                      y={ry + rd / 2 + 12}
                      textAnchor="middle"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                      fill={isBlue ? '#93C5FD' : '#334155'}
                    >
                      {room.width.toFixed(1)}m × {room.depth.toFixed(1)}m · {area} m²
                    </text>
                  </g>
                );
              })}

              {/* Title Block */}
              <g transform="translate(56, 566)">
                <rect
                  x="0"
                  y="0"
                  width="370"
                  height="52"
                  fill={isBlue ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.94)'}
                  stroke={isBlue ? '#60A5FA' : '#CBD5E1'}
                  strokeWidth="1"
                />
                <text x="12" y="20" fontSize="11" fontWeight="700" fill={isBlue ? '#F8FAFC' : '#0F172A'}>
                  {project.title} — {currentLevel.name}
                </text>
                <text x="12" y="38" fontSize="10" fontFamily="JetBrains Mono, monospace" fill={isBlue ? '#93C5FD' : '#475569'}>
                  SCALE 1:100 · ELEV +{currentLevel.elevation.toFixed(1)}m · {project.primarySoftware}
                </text>
              </g>

              {/* Graphic Scale */}
              <g transform="translate(730, 586)">
                <line x1="0" y1="0" x2={scale * 5} y2="0" stroke={isBlue ? '#E0F2FE' : '#0F172A'} strokeWidth="2" />
                <line x1="0" y1="-6" x2="0" y2="6" stroke={isBlue ? '#E0F2FE' : '#0F172A'} strokeWidth="2" />
                <line x1={scale * 5} y1="-6" x2={scale * 5} y2="6" stroke={isBlue ? '#E0F2FE' : '#0F172A'} strokeWidth="2" />
                <text
                  x={(scale * 5) / 2}
                  y="-8"
                  textAnchor="middle"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  fill={isBlue ? '#E0F2FE' : '#0F172A'}
                >
                  5.0 m
                </text>
              </g>
            </svg>
          </div>

          <div className="px-4 py-2.5 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex items-center gap-1.5 opacity-80">
                <Compass className="w-3.5 h-3.5" />
                North Up · Click any zone to inspect
              </span>
              <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
                {Object.entries(ZONE_FILL).map(([zone, pal]) => (
                  <span key={zone} className="inline-flex items-center gap-1 capitalize opacity-90">
                    <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: pal.badge }} />
                    {zone}
                  </span>
                ))}
              </div>
            </div>
            <span className="font-mono tabular-nums opacity-90">
              {metrics.roomCount} Zones · {metrics.totalArea} m² Net Level Area
            </span>
          </div>
        </div>

        {/* Colored Room Schedule & Inspector Panel */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Room &amp; Area Schedule
              </h3>
              <span className="text-xs font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                Level {currentLevel.levelNumber}
              </span>
            </div>

            {selectedRoom ? (
              <div className="mt-3 p-3.5 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">{selectedRoom.name}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedRoom(null)}
                    className="text-xs text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    All Rooms
                  </button>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Dimensions</dt>
                    <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {selectedRoom.width.toFixed(1)}m × {selectedRoom.depth.toFixed(1)}m
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Net Area</dt>
                    <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {(selectedRoom.width * selectedRoom.depth).toFixed(1)} m²
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Ceiling Height</dt>
                    <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {selectedRoom.ceilingHeight.toFixed(2)} m
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Floor Finish</dt>
                    <dd className="capitalize text-slate-900 dark:text-slate-100">{selectedRoom.material}</dd>
                  </div>
                </dl>
              </div>
            ) : null}

            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800 max-h-[340px] overflow-y-auto">
              {currentLevel.rooms.map((room) => {
                const pal = ZONE_FILL[room.zone] || ZONE_FILL.living;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setSelectedRoom(room)}
                    className={`w-full min-h-[44px] py-2.5 px-2 flex items-center justify-between text-left transition-colors rounded-md cursor-pointer ${
                      selectedRoom?.id === room.id
                        ? 'bg-blue-50 dark:bg-blue-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 pr-2">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: pal.badge }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                          {room.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                          {room.zone} · {room.material}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300 shrink-0">
                      {(room.width * room.depth).toFixed(0)} m²
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Floor Height</span>
            <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200">
              {currentLevel.floorHeight.toFixed(1)} m · Overhang {currentLevel.slabOverhang.toFixed(1)} m
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
