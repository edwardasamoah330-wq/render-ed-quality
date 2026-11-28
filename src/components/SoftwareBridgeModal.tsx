import React, { useEffect, useState } from 'react';
import { X, Users, FileUp, Layers, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { ARCHITECTURAL_SOFTWARE_CATALOG } from '../data/softwareCatalog';
import type { ArchitecturalProject, DisciplineRole } from '../types/architecture';

interface SoftwareBridgeModalProps {
  open: boolean;
  initialTab?: 'join' | 'import' | 'software';
  onClose: () => void;
  onProjectJoinedOrCreated: (project: ArchitecturalProject) => void;
  activeProject: ArchitecturalProject;
  projects: ArchitecturalProject[];
}

const DISCIPLINE_ROLES: DisciplineRole[] = [
  'Lead Architect',
  'BIM Coordinator',
  'Structural Engineer',
  'MEP Engineer',
  'Computational Designer',
  'Visualization Artist',
];

export const SoftwareBridgeModal: React.FC<SoftwareBridgeModalProps> = ({
  open,
  initialTab = 'join',
  onClose,
  onProjectJoinedOrCreated,
  activeProject,
  projects,
}) => {
  const [tab, setTab] = useState<'join' | 'import' | 'software'>(initialTab);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setError(null);
    }
  }, [open, initialTab]);
  const [inviteCode, setInviteCode] = useState('RVT-2026');
  const [memberName, setMemberName] = useState('');
  const [role, setRole] = useState<DisciplineRole>('BIM Coordinator');
  const [software, setSoftware] = useState('Autodesk Revit');
  const [location, setLocation] = useState('London, UK');

  const [importTitle, setImportTitle] = useState('');
  const [importSoftware, setImportSoftware] = useState('Autodesk Revit');
  const [targetSoftware, setTargetSoftware] = useState('Rhino 3D + Grasshopper');
  const [fileName, setFileName] = useState('');
  const [filePreview, setFilePreview] = useState('');
  const [translationResult, setTranslationResult] = useState<{
    compatibilityScore?: string;
    recommendedFormat?: string;
    layerMappings?: Array<{ sourceLayer: string; targetElement: string; notes: string }>;
    shaderNotes?: string;
    coordinateCheck?: string;
  } | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/projects/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteCode, memberName, role, software, location }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not join project.');
      onProjectJoinedOrCreated(data.project as ArchitecturalProject);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join project.');
    } finally {
      setBusy(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    if (!importTitle) {
      setImportTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (ext === 'rvt' || ext === 'rfa') setImportSoftware('Autodesk Revit');
    else if (ext === 'dwg' || ext === 'dxf') setImportSoftware('Autodesk AutoCAD');
    else if (ext === '3dm' || ext === 'gh') setImportSoftware('Rhino 3D + Grasshopper');
    else if (ext === 'pln' || ext === 'bimx') setImportSoftware('Graphisoft ArchiCAD');
    else if (ext === 'skp') setImportSoftware('Trimble SketchUp Pro');
    else if (ext === 'max' || ext === 'fbx') setImportSoftware('Autodesk 3ds Max');
    else if (ext === 'vwx') setImportSoftware('Vectorworks Architect');
    else if (ext === 'dgn') setImportSoftware('Bentley MicroStation');
    else if (ext === 'blend' || ext === 'glb' || ext === 'gltf') setImportSoftware('Blender + Bonsai BIM');

    try {
      const slice = file.slice(0, 4096);
      const text = await slice.text();
      setFilePreview(text.replace(/[^\x20-\x7E\n\r]/g, ' ').slice(0, 1200));
    } catch {
      setFilePreview(`Binary BIM/CAD file: ${file.name} (${Math.round(file.size / 1024)} KB)`);
    }
  };

  const handleAnalyzeAndImport = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/architect/convert-software', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectTitle: importTitle || activeProject.title,
          sourceSoftware: importSoftware,
          targetSoftware,
          fileName: fileName || 'Building_Central.ifc',
          filePreview,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not analyze software file.');
      setTranslationResult(data.translation);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Interoperability analysis failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateFromImport = async () => {
    setBusy(true);
    setError(null);
    try {
      const lowerSw = importSoftware.toLowerCase();
      const heroRenderUrl = lowerSw.includes('autocad') || lowerSw.includes('3ds') || lowerSw.includes('maya')
        ? '/src/assets/images/arch_autodesk_tower_1795815102711.jpg'
        : lowerSw.includes('archicad')
          ? '/src/assets/images/arch_archicad_pavilion_1795815102731.jpg'
          : lowerSw.includes('rhino') || lowerSw.includes('blender')
            ? '/src/assets/images/arch_rhino_museum_1795815102957.jpg'
            : lowerSw.includes('sketchup') || lowerSw.includes('chief')
              ? '/src/assets/images/arch_courtyard_residence_1795815103505.jpg'
              : '/src/assets/images/arch_revit_villa_1795815102025.jpg';

      const roofType = lowerSw.includes('rhino')
        ? 'parametric_shell'
        : lowerSw.includes('archicad')
          ? 'gable_nordic'
          : lowerSw.includes('autocad')
            ? 'stepped_podium'
            : lowerSw.includes('sketchup')
              ? 'courtyard_atrium'
              : 'flat_cantilever';

      const primaryMaterial = lowerSw.includes('archicad')
        ? 'timber'
        : lowerSw.includes('rhino')
          ? 'white_gfrc'
          : lowerSw.includes('autocad')
            ? 'glass_bronze'
            : lowerSw.includes('sketchup')
              ? 'concrete'
              : 'travertine';

      const mappedSchedule = (translationResult?.layerMappings || []).map((m, idx) => ({
        id: `imp-bim-${Date.now()}-${idx}`,
        ifcClass: 'IfcBuildingElement',
        familyName: `${m.sourceLayer} → ${m.targetElement}`,
        material: m.notes || 'Synced PBR Assembly',
        quantity: '1 Assembly',
        level: 'All Levels',
        sourceSoftware: importSoftware,
      }));

      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: importTitle || `${importSoftware.replace('Autodesk ', '')} Studio Model`,
          primarySoftware: importSoftware,
          connectedSoftware: [importSoftware, targetSoftware, 'Three.js PBR Studio'],
          heroRenderUrl,
          roofType,
          primaryMaterial,
          bimSchedule: mappedSchedule,
          summary: `Imported from ${fileName || importSoftware} and synchronized with ${targetSoftware} for unified 3D PBR rendering.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create studio project.');
      onProjectJoinedOrCreated(data.project as ArchitecturalProject);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-3xl max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Join Project &amp; Architectural Software Bridge
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Connect Revit, Autodesk, Rhino, ArchiCAD, SketchUp, Vectorworks, Blender &amp; render engines
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => { setTab('join'); setError(null); }}
              className={`flex-1 min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === 'join' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Join Project</span>
            </button>
            <button
              type="button"
              onClick={() => { setTab('import'); setError(null); }}
              className={`flex-1 min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === 'import' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <FileUp className="w-3.5 h-3.5" />
              <span>Import CAD / BIM</span>
            </button>
            <button
              type="button"
              onClick={() => { setTab('software'); setError(null); }}
              className={`flex-1 min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === 'software' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>All Software (18)</span>
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {tab === 'join' && (
            <form onSubmit={handleJoinSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="join-code" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Project Invite Code
                  </label>
                  <input
                    id="join-code"
                    type="text"
                    required
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="e.g. RVT-2026"
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm uppercase text-slate-900 dark:text-white"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {projects.slice(0, 6).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setInviteCode(p.inviteCode)}
                        className={`px-2 py-1 rounded text-[11px] font-mono transition-colors cursor-pointer ${
                          inviteCode.trim().toUpperCase() === p.inviteCode.toUpperCase()
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                        title={p.title}
                      >
                        {p.inviteCode}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="join-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Your Name &amp; Credentials
                  </label>
                  <input
                    id="join-name"
                    type="text"
                    required
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="e.g. Nadia Rossi, AIA"
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label htmlFor="join-role" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Discipline Role
                  </label>
                  <select
                    id="join-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as DisciplineRole)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  >
                    {DISCIPLINE_ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="join-sw" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Your Architectural Software
                  </label>
                  <select
                    id="join-sw"
                    value={software}
                    onChange={(e) => setSoftware(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  >
                    {ARCHITECTURAL_SOFTWARE_CATALOG.map((sw) => (
                      <option key={sw.id} value={sw.name}>{sw.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="join-loc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Studio City
                </label>
                <input
                  id="join-loc"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
                >
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Join Studio Project</span>
                </button>
              </div>
            </form>
          )}

          {tab === 'import' && (
            <div className="space-y-4">
              <label className="block border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-5 text-center hover:border-blue-600 transition-colors cursor-pointer">
                <input
                  type="file"
                  accept=".rvt,.rfa,.dwg,.dxf,.ifc,.3dm,.gh,.pln,.bimx,.skp,.vwx,.dgn,.max,.fbx,.obj,.blend,.glb,.gltf,.json"
                  onChange={handleFileSelect}
                  className="sr-only"
                />
                <FileUp className="w-6 h-6 mx-auto text-slate-500 mb-2" />
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {fileName ? `Selected: ${fileName}` : 'Upload Revit (.rvt), AutoCAD (.dwg/.dxf), Rhino (.3dm), SketchUp (.skp), ArchiCAD (.pln), IFC, or OBJ'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Automatically detects CAD/BIM platform and builds cross-software layer &amp; PBR shader mappings
                </p>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Project Name</label>
                  <input
                    type="text"
                    value={importTitle}
                    onChange={(e) => setImportTitle(e.target.value)}
                    placeholder="Tower Central Model"
                    className="w-full min-h-[42px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Source Software</label>
                  <select
                    value={importSoftware}
                    onChange={(e) => setImportSoftware(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  >
                    {ARCHITECTURAL_SOFTWARE_CATALOG.map((sw) => (
                      <option key={sw.id} value={sw.name}>{sw.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Target Sync</label>
                  <select
                    value={targetSoftware}
                    onChange={(e) => setTargetSoftware(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  >
                    {ARCHITECTURAL_SOFTWARE_CATALOG.map((sw) => (
                      <option key={sw.id} value={sw.name}>{sw.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleAnalyzeAndImport}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-2 cursor-pointer"
                >
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Analyze Interoperability</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCreateFromImport}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Mount in 3D Studio</span>
                </button>
              </div>

              {translationResult && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Bridge Mapping Ready ({translationResult.recommendedFormat || 'IFC 4.3'})
                    </span>
                    <span className="font-mono text-slate-600 dark:text-slate-300">
                      Parity: {translationResult.compatibilityScore || '98%'}
                    </span>
                  </div>
                  {translationResult.shaderNotes && (
                    <p className="text-slate-600 dark:text-slate-300">{translationResult.shaderNotes}</p>
                  )}
                  {translationResult.layerMappings && translationResult.layerMappings.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                            <th className="py-1.5 pr-3">Source Layer</th>
                            <th className="py-1.5 pr-3">Target Element</th>
                            <th className="py-1.5">Notes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/60 dark:divide-slate-700/60">
                          {translationResult.layerMappings.map((m, i) => (
                            <tr key={i}>
                              <td className="py-1.5 pr-3 font-mono">{m.sourceLayer}</td>
                              <td className="py-1.5 pr-3 font-medium text-slate-900 dark:text-white">{m.targetElement}</td>
                              <td className="py-1.5 text-slate-600 dark:text-slate-300">{m.notes}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'software' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ARCHITECTURAL_SOFTWARE_CATALOG.map((sw) => (
                <div
                  key={sw.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <span
                        className="w-3 h-3 rounded-sm mt-1 shrink-0"
                        style={{ backgroundColor: sw.accentColor }}
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">{sw.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {sw.vendor} · {sw.category}
                        </p>
                      </div>
                    </div>
                    <span
                      className="text-[11px] font-mono font-medium shrink-0"
                      style={{ color: sw.accentColor }}
                    >
                      {sw.primaryFormat}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 pl-5">
                    {sw.capabilities.join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
