import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Check,
  Compass,
  Copy,
  Download,
  FileUp,
  Image as ImageIcon,
  Layers,
  Maximize2,
  MessageSquarePlus,
  Moon,
  Plus,
  Send,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { SEED_PROJECTS } from './data/seedProjects';
import { ARCHITECTURAL_SOFTWARE_CATALOG, getSoftwareAccent } from './data/softwareCatalog';
import type { ArchitecturalProject, DisciplineRole } from './types/architecture';
import { Viewport3D } from './components/Viewport3D';
import { FloorPlanCanvas } from './components/FloorPlanCanvas';
import { AIPlanStudio } from './components/AIPlanStudio';
import { SoftwareBridgeModal } from './components/SoftwareBridgeModal';
import { BottomInstallFooter } from './components/InstallAppBar';

type StudioTab = 'viewport3d' | 'floorplan' | 'builder' | 'gallery';

export default function App() {
  const [projects, setProjects] = useState<ArchitecturalProject[]>(SEED_PROJECTS);
  const [activeProjectId, setActiveProjectId] = useState<string>(SEED_PROJECTS[0].id);
  const [activeTab, setActiveTab] = useState<StudioTab>('viewport3d');
  const [softwareFilter, setSoftwareFilter] = useState<string>('All');
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [bridgeModal, setBridgeModal] = useState<{ open: boolean; tab: 'join' | 'import' | 'software' }>({
    open: false,
    tab: 'join',
  });
  const [capturedRenders, setCapturedRenders] = useState<Array<{ id: string; title: string; url: string; software: string }>>([]);
  const [lightboxImage, setLightboxImage] = useState<{ title: string; url: string; subtitle: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [commentAuthor, setCommentAuthor] = useState('Studio Architect');
  const [commentRole, setCommentRole] = useState<DisciplineRole>('Lead Architect');
  const [commentNote, setCommentNote] = useState('');
  const [commentSaving, setCommentSaving] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  useEffect(() => {
    fetch('/api/projects')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.projects && Array.isArray(data.projects) && data.projects.length > 0) {
          setProjects(data.projects);
          setActiveProjectId((prev) =>
            data.projects.some((p: ArchitecturalProject) => p.id === prev) ? prev : data.projects[0].id
          );
        }
      })
      .catch(() => {
        // Fallback smoothly to seeded projects offline
      });
  }, []);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0],
    [projects, activeProjectId]
  );

  const filteredProjects = useMemo(() => {
    if (softwareFilter === 'All') return projects;
    return projects.filter(
      (p) =>
        p.primarySoftware.toLowerCase().includes(softwareFilter.toLowerCase()) ||
        p.connectedSoftware.some((s) => s.toLowerCase().includes(softwareFilter.toLowerCase()))
    );
  }, [projects, softwareFilter]);

  const handleUpsertProject = (proj: ArchitecturalProject) => {
    setProjects((prev) => {
      const exists = prev.some((p) => p.id === proj.id);
      if (exists) {
        return prev.map((p) => (p.id === proj.id ? proj : p));
      }
      return [proj, ...prev];
    });
    setActiveProjectId(proj.id);
  };

  const handlePlanCreated = (proj: ArchitecturalProject) => {
    handleUpsertProject(proj);
    setActiveTab('viewport3d');
  };

  const handleCaptureSnapshot = (dataUrl: string) => {
    setCapturedRenders((prev) => [
      {
        id: `snap-${Date.now()}`,
        title: `${activeProject.title} — 3D PBR Capture`,
        url: dataUrl,
        software: activeProject.renderEngine,
      },
      ...prev,
    ]);
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentNote.trim()) return;
    setCommentSaving(true);
    try {
      const res = await fetch(`/api/projects/${activeProject.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: commentAuthor,
          role: commentRole,
          software: activeProject.primarySoftware,
          level: activeProject.levels[0]?.name || 'Level 01',
          note: commentNote,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        handleUpsertProject(data.project);
        setCommentNote('');
      }
    } finally {
      setCommentSaving(false);
    }
  };

  const handleCopyInviteCode = async () => {
    try {
      await navigator.clipboard.writeText(activeProject.inviteCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(false);
    }
  };

  const handleDownloadRender = (url: string, title: string) => {
    const link = document.createElement('a');
    link.href = url;
    const ext = url.startsWith('data:image/png') ? 'png' : 'jpg';
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${ext}`;
    link.click();
  };

  const filterChips = ['All', 'Revit', 'AutoCAD', 'Rhino', 'ArchiCAD', 'SketchUp'];
  const activeAccent = getSoftwareAccent(activeProject.primarySoftware);

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F1F3F8] dark:bg-[#090D16] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Rich Dark Slate Top Bar Contract (PC Workstation Header) */}
      <header className="sticky top-0 z-30 bg-slate-950 text-white border-b border-slate-800 px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
        <a
          href="#studio"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('viewport3d');
          }}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          Atelier BIM
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <button
            type="button"
            onClick={() => setActiveTab('viewport3d')}
            className={`py-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeTab === 'viewport3d' ? 'border-sky-400 text-white' : 'border-transparent'
            }`}
          >
            3D Render
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('floorplan')}
            className={`py-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeTab === 'floorplan' ? 'border-amber-400 text-white' : 'border-transparent'
            }`}
          >
            Floor Plan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('builder')}
            className={`py-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeTab === 'builder' ? 'border-emerald-400 text-white' : 'border-transparent'
            }`}
          >
            Plan Builder
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('gallery')}
            className={`py-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeTab === 'gallery' ? 'border-violet-400 text-white' : 'border-transparent'
            }`}
          >
            Render Gallery
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setBridgeModal({ open: true, tab: 'join' })}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            Join Project
          </button>
        </div>
      </header>

      {/* Full-Width PC Workstation Layout (adapts cleanly to Android touch) */}
      <div className="flex-1 w-full px-3 sm:px-5 lg:px-6 py-4 sm:py-5 flex flex-col lg:flex-row gap-5">
        {/* Left Project & Software Explorer Rail */}
        <aside className="w-full lg:w-[304px] shrink-0 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Architectural Projects
              </h2>
              <button
                type="button"
                onClick={() => setBridgeModal({ open: true, tab: 'import' })}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileUp className="w-3.5 h-3.5" />
                <span>Import CAD</span>
              </button>
            </div>

            {/* Interactive Software Filter Controls */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              {filterChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setSoftwareFilter(chip)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    softwareFilter === chip
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Visual Project List with Photorealistic Thumbnails */}
            <div className="flex lg:flex-col gap-2.5 overflow-x-auto lg:overflow-x-visible pb-1 lg:pb-0">
              {filteredProjects.length === 0 ? (
                <div className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-center space-y-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No active projects match {softwareFilter}.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSoftwareFilter('All')}
                    className="text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    Show all studio projects
                  </button>
                </div>
              ) : (
                filteredProjects.map((proj) => {
                  const isActive = proj.id === activeProject.id;
                  const accent = getSoftwareAccent(proj.primarySoftware);
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => setActiveProjectId(proj.id)}
                      className={`min-w-[250px] lg:min-w-0 w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer shrink-0 flex items-center gap-3 ${
                        isActive
                          ? 'bg-slate-900 text-white border-blue-500 shadow-sm dark:bg-slate-800'
                          : 'bg-slate-50/90 hover:bg-slate-100 text-slate-900 border-slate-200/80 dark:bg-slate-950/60 dark:hover:bg-slate-800/80 dark:text-slate-100 dark:border-slate-800'
                      }`}
                    >
                      <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 bg-slate-800">
                        <img
                          src={proj.heroRenderUrl}
                          alt={proj.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate">{proj.title}</p>
                        <div className="flex items-center gap-1.5 mt-1 text-[11px] truncate">
                          <span
                            className="w-2 h-2 rounded-sm shrink-0"
                            style={{ backgroundColor: accent }}
                          />
                          <span className={isActive ? 'text-slate-200 truncate' : 'text-slate-600 dark:text-slate-400 truncate'}>
                            {proj.primarySoftware}
                          </span>
                        </div>
                        <p
                          className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                            isActive ? 'text-sky-300' : 'text-slate-500 dark:text-slate-500'
                          }`}
                        >
                          {proj.inviteCode} · {proj.totalAreaSqm.toLocaleString()} m²
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Colored Software Ecosystem + Theme Switch */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                Connected CAD &amp; Render Tools
              </h3>
              <button
                type="button"
                onClick={() => setBridgeModal({ open: true, tab: 'software' })}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                All 18 platforms
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {ARCHITECTURAL_SOFTWARE_CATALOG.slice(0, 6).map((sw) => (
                <div
                  key={sw.id}
                  className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 truncate"
                >
                  <span
                    className="w-2 h-2 rounded-sm shrink-0"
                    style={{ backgroundColor: sw.accentColor }}
                  />
                  <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                    {sw.name.replace('Autodesk ', '').replace('Graphisoft ', '').replace('Trimble ', '')}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('builder')}
                className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Create Building Plan</span>
              </button>
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                aria-label="Toggle studio theme"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </aside>

        {/* Main Studio Viewport */}
        <main className="flex-1 min-w-0 space-y-4">
          {/* Active Project Context Bar */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:px-5 sm:py-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 shadow-xs">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: activeAccent }}
                />
                <span className="font-medium text-slate-800 dark:text-slate-200">{activeProject.primarySoftware}</span>
                <span aria-hidden="true">·</span>
                <span>{activeProject.typology}</span>
                <span aria-hidden="true">·</span>
                <span>{activeProject.location}</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={handleCopyInviteCode}
                  className="inline-flex items-center gap-1 font-mono font-medium text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
                  title="Copy project invite code"
                >
                  <span>Invite {activeProject.inviteCode}</span>
                  {copiedCode ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
                {activeProject.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-4xl">
                {activeProject.summary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveTab('viewport3d')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                    activeTab === 'viewport3d'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>3D Render</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('floorplan')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                    activeTab === 'floorplan'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>2D Plan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('builder')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                    activeTab === 'builder'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>AI Plan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('gallery')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                    activeTab === 'gallery'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Gallery &amp; BIM</span>
                </button>
              </div>
            </div>
          </section>

          {/* Active Workspace Content */}
          {activeTab === 'viewport3d' && (
            <div className="space-y-4">
              <Viewport3D
                project={activeProject}
                onCaptureSnapshot={handleCaptureSnapshot}
                onOpenGallery={() => setActiveTab('gallery')}
              />

              {/* Photorealistic Studio Reference + Joined Disciplines */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-xs">
                  <div className="relative h-56 sm:h-64 bg-gradient-to-br from-slate-800 to-slate-950">
                    <img
                      src={activeProject.heroRenderUrl}
                      alt={`${activeProject.title} architectural render`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4 text-white">
                      <p className="text-xs text-amber-300 font-medium">{activeProject.renderEngine}</p>
                      <p className="text-sm font-semibold">Photorealistic Reference Render</p>
                    </div>
                  </div>
                  <div className="p-3.5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span className="truncate">Tools: {activeProject.connectedSoftware.join(' · ')}</span>
                  </div>
                </div>

                <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow-xs">
                  <div>
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                        <Users className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                        <span>Joined Architects &amp; BIM Disciplines</span>
                      </h2>
                      <button
                        type="button"
                        onClick={() => setBridgeModal({ open: true, tab: 'join' })}
                        className="text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        + Join with Invite Code
                      </button>
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-2">
                      {activeProject.members.map((m) => (
                        <div key={m.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: getSoftwareAccent(m.software) }}
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 dark:text-white truncate">{m.name}</p>
                              <p className="text-slate-500 dark:text-slate-400 truncate">
                                {m.role} · {m.location}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-slate-700 dark:text-slate-300 shrink-0">
                            {m.software}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      Invite Code: <strong className="font-mono text-blue-700 dark:text-sky-400">{activeProject.inviteCode}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('floorplan')}
                      className="text-amber-700 dark:text-amber-400 font-semibold hover:underline cursor-pointer"
                    >
                      Open 2D Colored Floor Plan &rarr;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'floorplan' && <FloorPlanCanvas project={activeProject} />}

          {activeTab === 'builder' && <AIPlanStudio onProjectCreated={handlePlanCreated} />}

          {activeTab === 'gallery' && (
            <div className="space-y-5">
              {/* Photorealistic Render Showcase Grid */}
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      High-Resolution Architectural Render Gallery
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Photorealistic visualizations across Revit, 3ds Max, ArchiCAD, Rhino, SketchUp, V-Ray, Corona, Twinmotion, Enscape &amp; Lumion
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-violet-700 dark:text-violet-400 font-medium">
                    {projects.length + capturedRenders.length} Studio Renders
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {capturedRenders.map((snap) => (
                    <article
                      key={snap.id}
                      className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col"
                    >
                      <div className="aspect-[4/3] bg-slate-900 relative group">
                        <img
                          src={snap.url}
                          alt={snap.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxImage({ title: snap.title, url: snap.url, subtitle: snap.software })
                          }
                          className="absolute top-2.5 right-2.5 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-slate-950/75 text-white hover:bg-blue-600 transition-colors cursor-pointer"
                          aria-label={`Inspect ${snap.title}`}
                        >
                          <Maximize2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="p-3.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{snap.title}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{snap.software}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadRender(snap.url, snap.title)}
                          className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-800 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </button>
                      </div>
                    </article>
                  ))}

                  {projects.map((proj) => (
                    <article
                      key={proj.id}
                      className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-blue-600 transition-colors flex flex-col"
                    >
                      <div className="aspect-[4/3] bg-gradient-to-br from-slate-800 to-slate-950 relative">
                        <img
                          src={proj.heroRenderUrl}
                          alt={`${proj.title} render`}
                          referrerPolicy="no-referrer"
                          onClick={() =>
                            setLightboxImage({
                              title: proj.title,
                              url: proj.heroRenderUrl,
                              subtitle: `${proj.primarySoftware} · ${proj.renderEngine}`,
                            })
                          }
                          className="w-full h-full object-cover cursor-pointer"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxImage({
                              title: proj.title,
                              url: proj.heroRenderUrl,
                              subtitle: `${proj.primarySoftware} · ${proj.renderEngine}`,
                            })
                          }
                          className="absolute top-2.5 right-2.5 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-slate-950/75 text-white hover:bg-blue-600 transition-colors cursor-pointer"
                          aria-label={`Inspect ${proj.title}`}
                        >
                          <Maximize2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="p-3.5 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveProjectId(proj.id);
                            setActiveTab('viewport3d');
                          }}
                          className="min-w-0 text-left cursor-pointer"
                        >
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate hover:text-blue-600 dark:hover:text-sky-400">
                            {proj.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {proj.primarySoftware} · {proj.renderEngine}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadRender(proj.heroRenderUrl, proj.title)}
                          className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-800 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              {/* BIM Element Schedule & Team Review Coordination */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      BIM Element &amp; Material Schedule
                    </h3>
                    <span className="text-xs font-mono text-blue-700 dark:text-sky-400">OpenIFC 4.3</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                          <th className="py-2 pr-3 font-medium">IFC Class</th>
                          <th className="py-2 pr-3 font-medium">Family / Assembly</th>
                          <th className="py-2 pr-3 font-medium">Material</th>
                          <th className="py-2 pr-3 font-medium text-right">Quantity</th>
                          <th className="py-2 font-medium text-right">Source</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {activeProject.bimSchedule.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-6 text-center text-slate-500">
                              No BIM element items logged yet.
                            </td>
                          </tr>
                        ) : (
                          activeProject.bimSchedule.map((item) => (
                            <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                              <td className="py-2.5 pr-3 font-mono font-medium text-blue-700 dark:text-sky-400">{item.ifcClass}</td>
                              <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-white">{item.familyName}</td>
                              <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{item.material}</td>
                              <td className="py-2.5 pr-3 font-mono tabular-nums text-right text-slate-900 dark:text-slate-100">
                                {item.quantity}
                              </td>
                              <td className="py-2.5 text-right text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                {item.sourceSoftware}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-xs">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <MessageSquarePlus className="w-4 h-4 text-emerald-600" />
                    <span>Design Review &amp; BIM Coordination Notes</span>
                  </h3>

                  <form onSubmit={handleAddComment} className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={commentAuthor}
                        onChange={(e) => setCommentAuthor(e.target.value)}
                        placeholder="Architect Name"
                        className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                      />
                      <select
                        value={commentRole}
                        onChange={(e) => setCommentRole(e.target.value as DisciplineRole)}
                        className="min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                      >
                        <option value="Lead Architect">Lead Architect</option>
                        <option value="BIM Coordinator">BIM Coordinator</option>
                        <option value="Structural Engineer">Structural Engineer</option>
                        <option value="Visualization Artist">Visualization Artist</option>
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={commentNote}
                        onChange={(e) => setCommentNote(e.target.value)}
                        placeholder="Add Revit / AutoCAD markup or render review note..."
                        className="flex-1 min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                      />
                      <button
                        type="submit"
                        disabled={commentSaving}
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Post</span>
                      </button>
                    </div>
                  </form>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
                    {activeProject.comments.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4 text-center">
                        No review notes yet. Post a coordination note above.
                      </p>
                    ) : (
                      activeProject.comments.map((c) => (
                        <div key={c.id} className="py-2.5 space-y-1 text-xs">
                          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {c.author} · {c.role}
                            </span>
                            <span>{c.createdAt}</span>
                          </div>
                          <p className="text-slate-700 dark:text-slate-300">{c.note}</p>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>

              {/* Colored Supported Software Directory */}
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Supported Architectural &amp; Visualization Software
                  </h3>
                  <button
                    type="button"
                    onClick={() => setBridgeModal({ open: true, tab: 'import' })}
                    className="text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    Import Model File &rarr;
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {ARCHITECTURAL_SOFTWARE_CATALOG.map((sw) => (
                    <div
                      key={sw.id}
                      className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex items-start gap-2"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-sm mt-1 shrink-0"
                        style={{ backgroundColor: sw.accentColor }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{sw.name}</p>
                        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {sw.primaryFormat}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Android Thumb-Zone Bottom Tab Bar (compact 56px) */}
      <nav
        aria-label="Mobile studio navigation"
        className="md:hidden sticky bottom-0 z-20 bg-slate-950/95 text-slate-300 border-t border-slate-800 grid grid-cols-4 h-14"
      >
        <button
          type="button"
          onClick={() => setActiveTab('viewport3d')}
          className={`flex flex-col items-center justify-center text-[11px] font-medium ${
            activeTab === 'viewport3d' ? 'text-sky-400' : 'text-slate-400'
          }`}
        >
          <Box className="w-4 h-4 mb-0.5" />
          <span>3D Render</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('floorplan')}
          className={`flex flex-col items-center justify-center text-[11px] font-medium ${
            activeTab === 'floorplan' ? 'text-amber-400' : 'text-slate-400'
          }`}
        >
          <Compass className="w-4 h-4 mb-0.5" />
          <span>2D Plan</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('builder')}
          className={`flex flex-col items-center justify-center text-[11px] font-medium ${
            activeTab === 'builder' ? 'text-emerald-400' : 'text-slate-400'
          }`}
        >
          <Layers className="w-4 h-4 mb-0.5" />
          <span>AI Plan</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('gallery')}
          className={`flex flex-col items-center justify-center text-[11px] font-medium ${
            activeTab === 'gallery' ? 'text-violet-400' : 'text-slate-400'
          }`}
        >
          <ImageIcon className="w-4 h-4 mb-0.5" />
          <span>Gallery</span>
        </button>
      </nav>

      {/* Bottom Install Bar for PC & Android */}
      <BottomInstallFooter />

      <SoftwareBridgeModal
        open={bridgeModal.open}
        initialTab={bridgeModal.tab}
        onClose={() => setBridgeModal((prev) => ({ ...prev, open: false }))}
        onProjectJoinedOrCreated={handleUpsertProject}
        activeProject={activeProject}
        projects={projects}
      />

      {/* Full-Screen Render Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-5xl w-full bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 text-white">
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{lightboxImage.title}</p>
                <p className="text-xs text-slate-400 truncate">{lightboxImage.subtitle}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownloadRender(lightboxImage.url, lightboxImage.title)}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 cursor-pointer"
                  aria-label="Close render preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[78vh]">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.title}
                referrerPolicy="no-referrer"
                className="max-h-[78vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
