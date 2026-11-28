import React, { useState } from 'react';
import { Sparkles, Loader2, ArrowRight, AlertCircle } from 'lucide-react';
import { ARCHITECTURAL_SOFTWARE_CATALOG } from '../data/softwareCatalog';
import type { ArchitecturalProject } from '../types/architecture';

interface AIPlanStudioProps {
  onProjectCreated: (project: ArchitecturalProject) => void;
}

const TYPOLOGIES = [
  'Cliffside Cantilever Villa',
  'Mixed-Use Urban Tower',
  'Nordic Cultural Pavilion',
  'Courtyard Sanctuary Residence',
  'Parametric Art Museum',
  'Sustainable Timber Office',
];

const STYLE_PRESETS = [
  'Travertine stone, blackened steel & floor-to-ceiling low-iron glass',
  'Cross-laminated Nordic spruce timber with deep cantilevered eaves',
  'Sculptural white GFRC precast concrete with daylight roof oculi',
  'Board-formed concrete, charred cedar rainscreen & reflective water court',
  'Double-skin anodized bronze curtain wall with landscaped podium',
];

export const AIPlanStudio: React.FC<AIPlanStudioProps> = ({ onProjectCreated }) => {
  const [title, setTitle] = useState('Alpine Glass Horizon Residence');
  const [typology, setTypology] = useState(TYPOLOGIES[0]);
  const [location, setLocation] = useState('Lake Como, Italy');
  const [targetAreaSqm, setTargetAreaSqm] = useState(580);
  const [stories, setStories] = useState(2);
  const [style, setStyle] = useState(STYLE_PRESETS[0]);
  const [primarySoftware, setPrimarySoftware] = useState('Autodesk Revit');
  const [renderEngine, setRenderEngine] = useState('Chaos V-Ray');
  const [brief, setBrief] = useState(
    'Design an indoor-outdoor floor plan with a double-height great salon, infinity terrace, structural grid alignment, and daylight atrium.'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cadOptions = ARCHITECTURAL_SOFTWARE_CATALOG.filter((s) => s.category !== 'Render Engine');
  const renderOptions = ARCHITECTURAL_SOFTWARE_CATALOG.filter((s) => s.category === 'Render Engine');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/architect/generate-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          typology,
          location,
          targetAreaSqm,
          stories,
          style,
          primarySoftware,
          renderEngine,
          brief,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not synthesize building plan.');
      }
      onProjectCreated(data.project as ArchitecturalProject);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate architectural plan.');
    } finally {
      setLoading(false);
    }
  };

  const applyQuickTemplate = (preset: 'villa' | 'tower' | 'museum') => {
    if (preset === 'villa') {
      setTitle('Alpine Glass Horizon Residence');
      setTypology('Cliffside Cantilever Villa');
      setLocation('Lake Como, Italy');
      setTargetAreaSqm(580);
      setStories(2);
      setStyle(STYLE_PRESETS[0]);
      setPrimarySoftware('Autodesk Revit');
      setRenderEngine('Chaos V-Ray');
      setBrief('Design an indoor-outdoor floor plan with a double-height great salon, infinity terrace, structural grid alignment, and daylight atrium.');
    } else if (preset === 'tower') {
      setTitle('Meridian Mixed-Use Sky Podium');
      setTypology('Mixed-Use Urban Tower');
      setLocation('Singapore');
      setTargetAreaSqm(2800);
      setStories(4);
      setStyle(STYLE_PRESETS[4]);
      setPrimarySoftware('Autodesk AutoCAD');
      setRenderEngine('Lumion Pro');
      setBrief('Design a 4-level stepped urban podium with a double-height civic lobby, timber co-working mezzanine, landscaped sky terrace, and glazed curtain wall.');
    } else {
      setTitle('Fjord Timber & Light Pavilion');
      setTypology('Parametric Art Museum');
      setLocation('Oslo, Norway');
      setTargetAreaSqm(1250);
      setStories(2);
      setStyle(STYLE_PRESETS[2]);
      setPrimarySoftware('Rhino 3D + Grasshopper');
      setRenderEngine('Epic Twinmotion');
      setBrief('Create an open sculpture gallery wing with north-facing clerestory daylighting, acoustic timber auditorium, and reflective courtyard water basin.');
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Building Plan &amp; 3D Massing Synthesizer
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Generate a coordinated multi-level 2D CAD floor plan, BIM element schedule, and interactive 3D PBR building model.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => applyQuickTemplate('villa')}
            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800 text-xs font-medium hover:bg-amber-100 cursor-pointer"
          >
            Cliffside Villa
          </button>
          <button
            type="button"
            onClick={() => applyQuickTemplate('tower')}
            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 border border-blue-200 dark:border-blue-800 text-xs font-medium hover:bg-blue-100 cursor-pointer"
          >
            Urban Podium Tower
          </button>
          <button
            type="button"
            onClick={() => applyQuickTemplate('museum')}
            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 text-xs font-medium hover:bg-emerald-100 cursor-pointer"
          >
            Parametric Museum
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="plan-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Project Name
            </label>
            <input
              id="plan-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label htmlFor="plan-typology" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Building Typology
            </label>
            <select
              id="plan-typology"
              value={typology}
              onChange={(e) => setTypology(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {TYPOLOGIES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="plan-location" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Site Location
            </label>
            <input
              id="plan-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label htmlFor="plan-area" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Total Floor Area (m²)
            </label>
            <input
              id="plan-area"
              type="number"
              min={120}
              max={12000}
              value={targetAreaSqm}
              onChange={(e) => setTargetAreaSqm(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label htmlFor="plan-stories" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Building Levels
            </label>
            <select
              id="plan-stories"
              value={stories}
              onChange={(e) => setStories(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value={1}>1 Story (Single Level)</option>
              <option value={2}>2 Stories</option>
              <option value={3}>3 Stories</option>
              <option value={4}>4 Stories (Multi-Level Podium)</option>
            </select>
          </div>

          <div>
            <label htmlFor="plan-software" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Target BIM / CAD Software
            </label>
            <select
              id="plan-software"
              value={primarySoftware}
              onChange={(e) => setPrimarySoftware(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {cadOptions.map((sw) => (
                <option key={sw.id} value={sw.name}>{sw.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="plan-style" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Materiality &amp; Structural Language
            </label>
            <select
              id="plan-style"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {STYLE_PRESETS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="plan-render" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Visualization Pipeline
            </label>
            <select
              id="plan-render"
              value={renderEngine}
              onChange={(e) => setRenderEngine(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {renderOptions.map((sw) => (
                <option key={sw.id} value={sw.name}>{sw.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="plan-brief" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Spatial Program &amp; Architectural Brief
          </label>
          <textarea
            id="plan-brief"
            rows={3}
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            placeholder="Describe room hierarchy, courtyard orientation, daylighting, cantilevers, or structural grid..."
          />
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-start gap-2.5 text-sm text-red-800 dark:text-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Generates live 3D PBR building massing + exportable DXF / SVG floor plan.
          </p>
          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Synthesizing Plan &amp; 3D Model...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Create Building Plan &amp; Render 3D</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
