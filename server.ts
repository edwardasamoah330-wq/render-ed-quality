import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { SEED_PROJECTS } from './src/data/seedProjects.ts';
import type { ArchitecturalProject, DisciplineRole } from './src/types/architecture.ts';

dotenv.config();

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const PROJECTS_FILE = path.join(DATA_DIR, 'projects.json');

function loadProjects(): ArchitecturalProject[] {
  try {
    if (fs.existsSync(PROJECTS_FILE)) {
      const raw = fs.readFileSync(PROJECTS_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as ArchitecturalProject[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not read persisted projects, falling back to seed:', err);
  }
  return structuredClone(SEED_PROJECTS);
}

function saveProjects(projects: ArchitecturalProject[]) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(PROJECTS_FILE, JSON.stringify(projects, null, 2));
  } catch (err) {
    console.warn('Could not persist projects to disk:', err);
  }
}

let projectsStore: ArchitecturalProject[] = loadProjects();

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function generateInviteCode(software: string): string {
  const prefix = software.toLowerCase().includes('revit')
    ? 'RVT'
    : software.toLowerCase().includes('rhino')
      ? 'RNO'
      : software.toLowerCase().includes('archicad')
        ? 'ARC'
        : software.toLowerCase().includes('sketchup')
          ? 'SKP'
          : 'CAD';
  const num = Math.floor(1000 + Math.random() * 8999);
  return `${prefix}-${num}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/projects', (_req, res) => {
    res.json({ projects: projectsStore });
  });

  app.post('/api/projects', (req, res) => {
    const body = req.body as Partial<ArchitecturalProject>;
    if (!body.title || !body.primarySoftware) {
      res.status(400).json({ error: 'Project title and primary software are required.' });
      return;
    }

    const created: ArchitecturalProject = {
      id: body.id || `proj-${Date.now()}`,
      inviteCode: body.inviteCode || generateInviteCode(body.primarySoftware),
      title: body.title.trim(),
      typology: body.typology || 'Contemporary Mixed-Use',
      location: body.location || 'Zurich, Switzerland',
      primarySoftware: body.primarySoftware,
      connectedSoftware:
        Array.isArray(body.connectedSoftware) && body.connectedSoftware.length > 0
          ? body.connectedSoftware
          : [body.primarySoftware, 'Autodesk AutoCAD'],
      renderEngine: body.renderEngine || 'Three.js PBR Studio',
      totalAreaSqm: Number(body.totalAreaSqm) || 480,
      footprintWidth: Number(body.footprintWidth) || 24,
      footprintDepth: Number(body.footprintDepth) || 18,
      roofType: body.roofType || 'flat_cantilever',
      primaryMaterial: body.primaryMaterial || 'travertine',
      heroRenderUrl: body.heroRenderUrl || '/src/assets/images/arch_revit_villa_1795815102025.jpg',
      summary: body.summary || 'Custom multi-software architectural project synchronized for 3D PBR rendering and BIM coordination.',
      updatedAt: 'Just now',
      members: body.members || [
        {
          id: `mem-${Date.now()}`,
          name: 'Studio Architect',
          role: 'Lead Architect',
          software: body.primarySoftware,
          location: body.location || 'Remote Studio',
          joinedAt: new Date().toISOString().slice(0, 10),
        },
      ],
      levels: body.levels && body.levels.length > 0 ? body.levels : structuredClone(SEED_PROJECTS[0].levels),
      features: body.features || [],
      bimSchedule: body.bimSchedule || [],
      comments: body.comments || [],
    };

    projectsStore = [created, ...projectsStore];
    saveProjects(projectsStore);
    res.status(201).json({ project: created });
  });

  app.post('/api/projects/join', (req, res) => {
    const { inviteCode, memberName, role, software, location } = req.body as {
      inviteCode?: string;
      memberName?: string;
      role?: DisciplineRole;
      software?: string;
      location?: string;
    };

    if (!inviteCode || !memberName) {
      res.status(400).json({ error: 'Invite code and architect name are required.' });
      return;
    }

    const normalized = inviteCode.trim().toUpperCase();
    const idx = projectsStore.findIndex((p) => p.inviteCode.toUpperCase() === normalized);
    if (idx === -1) {
      res.status(404).json({ error: `No studio project found with invite code "${normalized}". Try RVT-2026, CAD-8840, ARC-5501, RNO-4120, or SKP-7730.` });
      return;
    }

    const project = projectsStore[idx];
    const chosenSoftware = software || project.primarySoftware;
    const newMember = {
      id: `mem-${Date.now()}`,
      name: memberName.trim(),
      role: role || 'BIM Coordinator',
      software: chosenSoftware,
      location: location?.trim() || 'Remote Studio',
      joinedAt: new Date().toISOString().slice(0, 10),
    };

    const updatedConnected = project.connectedSoftware.includes(chosenSoftware)
      ? project.connectedSoftware
      : [...project.connectedSoftware, chosenSoftware];

    const updatedProject: ArchitecturalProject = {
      ...project,
      updatedAt: 'Joined just now',
      connectedSoftware: updatedConnected,
      members: [...project.members, newMember],
    };

    projectsStore[idx] = updatedProject;
    saveProjects(projectsStore);
    res.json({ project: updatedProject });
  });

  app.post('/api/projects/:id/comments', (req, res) => {
    const { id } = req.params;
    const { author, role, software, level, note } = req.body as {
      author?: string;
      role?: DisciplineRole;
      software?: string;
      level?: string;
      note?: string;
    };

    if (!note?.trim()) {
      res.status(400).json({ error: 'Review note text is required.' });
      return;
    }

    const idx = projectsStore.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const project = projectsStore[idx];
    const comment = {
      id: `cmt-${Date.now()}`,
      author: author?.trim() || 'Studio Architect',
      role: role || 'Lead Architect',
      software: software || project.primarySoftware,
      level: level || 'Level 01',
      note: note.trim(),
      createdAt: 'Just now',
    };

    const updatedProject: ArchitecturalProject = {
      ...project,
      updatedAt: 'Commented just now',
      comments: [comment, ...project.comments],
    };

    projectsStore[idx] = updatedProject;
    saveProjects(projectsStore);
    res.status(201).json({ project: updatedProject });
  });

  app.post('/api/architect/generate-plan', async (req, res) => {
    const {
      title,
      typology,
      location,
      targetAreaSqm,
      stories,
      style,
      primarySoftware,
      renderEngine,
      brief,
    } = req.body as {
      title?: string;
      typology?: string;
      location?: string;
      targetAreaSqm?: number;
      stories?: number;
      style?: string;
      primarySoftware?: string;
      renderEngine?: string;
      brief?: string;
    };

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in the environment. Please add your Gemini API key in Settings > Secrets.',
      });
      return;
    }

    const storyCount = Math.max(1, Math.min(4, Number(stories) || 2));
    const areaSqm = Math.max(120, Math.min(12000, Number(targetAreaSqm) || 540));

    try {
      const prompt = `Design a complete, spatially coherent architectural building plan and 3D massing specification.
Project Title: ${title || 'Studio Horizon Residence'}
Typology: ${typology || 'Contemporary Residence'}
Site Location: ${location || 'Alpine Slope'}
Target Total Area: ${areaSqm} sqm across ${storyCount} levels
Architectural Style & Materiality: ${style || 'Cantilevered travertine, blackened steel, and warm timber'}
Primary BIM/CAD Software: ${primarySoftware || 'Autodesk Revit'}
Render Engine: ${renderEngine || 'Chaos V-Ray'}
Architect Brief: ${brief || 'Maximize daylight, clean circulation core, indoor-outdoor terrace, and structural grid alignment.'}

Coordinate system rules (CRITICAL for 2D CAD plan and 3D Three.js builder):
- Plan origin (0, 0) is center of the building footprint.
- Rooms on each level must fit inside x in [-13, 13] and y in [-10, 10] meters, packed cleanly next to each other WITHOUT overlapping boxes!
- Adjacent rooms should share edges so the plan forms a realistic cohesive building mass.
- Provide doors and windows along room walls (N, S, E, W) with offset (meters from top/left of wall) and width (meters).
- Include 1–3 architectural features (e.g. pool, skylight, pergola, courtyard_water, core) that complement the plan.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a Principal Computational Architect and BIM Director. Return strictly structured spatial JSON with non-overlapping room coordinates in meters and realistic architectural proportions.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              roofType: {
                type: Type.STRING,
                description: 'One of: flat_cantilever, gable_nordic, parametric_shell, stepped_podium, courtyard_atrium',
              },
              primaryMaterial: {
                type: Type.STRING,
                description: 'One of: travertine, concrete, timber, glass_bronze, white_gfrc',
              },
              footprintWidth: { type: Type.NUMBER },
              footprintDepth: { type: Type.NUMBER },
              levels: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    levelNumber: { type: Type.INTEGER },
                    name: { type: Type.STRING },
                    elevation: { type: Type.NUMBER },
                    floorHeight: { type: Type.NUMBER },
                    slabOverhang: { type: Type.NUMBER },
                    rooms: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          name: { type: Type.STRING },
                          zone: { type: Type.STRING },
                          x: { type: Type.NUMBER },
                          y: { type: Type.NUMBER },
                          width: { type: Type.NUMBER },
                          depth: { type: Type.NUMBER },
                          ceilingHeight: { type: Type.NUMBER },
                          material: { type: Type.STRING },
                          doors: {
                            type: Type.ARRAY,
                            items: {
                              type: Type.OBJECT,
                              properties: {
                                wall: { type: Type.STRING },
                                offset: { type: Type.NUMBER },
                                width: { type: Type.NUMBER },
                              },
                            },
                          },
                          windows: {
                            type: Type.ARRAY,
                            items: {
                              type: Type.OBJECT,
                              properties: {
                                wall: { type: Type.STRING },
                                offset: { type: Type.NUMBER },
                                width: { type: Type.NUMBER },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
              features: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    type: { type: Type.STRING },
                    x: { type: Type.NUMBER },
                    y: { type: Type.NUMBER },
                    z: { type: Type.NUMBER },
                    width: { type: Type.NUMBER },
                    height: { type: Type.NUMBER },
                    depth: { type: Type.NUMBER },
                    material: { type: Type.STRING },
                  },
                },
              },
              bimSchedule: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    ifcClass: { type: Type.STRING },
                    familyName: { type: Type.STRING },
                    material: { type: Type.STRING },
                    quantity: { type: Type.STRING },
                    level: { type: Type.STRING },
                    sourceSoftware: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const generated = JSON.parse(rawText);

      const heroImageByMaterial: Record<string, string> = {
        travertine: '/src/assets/images/arch_revit_villa_1795815102025.jpg',
        glass_bronze: '/src/assets/images/arch_autodesk_tower_1795815102711.jpg',
        timber: '/src/assets/images/arch_archicad_pavilion_1795815102731.jpg',
        white_gfrc: '/src/assets/images/arch_rhino_museum_1795815102957.jpg',
        concrete: '/src/assets/images/arch_courtyard_residence_1795815103505.jpg',
      };

      const chosenMat = generated.primaryMaterial || 'travertine';
      const newProject: ArchitecturalProject = {
        id: `proj-ai-${Date.now()}`,
        inviteCode: generateInviteCode(primarySoftware || 'Autodesk Revit'),
        title: generated.title || title || 'AI Architectural Plan',
        typology: typology || 'Contemporary Building',
        location: location || 'International Site',
        primarySoftware: primarySoftware || 'Autodesk Revit',
        connectedSoftware: [primarySoftware || 'Autodesk Revit', 'Autodesk AutoCAD', renderEngine || 'Chaos V-Ray'],
        renderEngine: `${renderEngine || 'Chaos V-Ray'} + Three.js PBR`,
        totalAreaSqm: areaSqm,
        footprintWidth: Math.max(14, Math.min(36, Number(generated.footprintWidth) || 24)),
        footprintDepth: Math.max(12, Math.min(28, Number(generated.footprintDepth) || 18)),
        roofType: generated.roofType || 'flat_cantilever',
        primaryMaterial: chosenMat,
        heroRenderUrl: heroImageByMaterial[chosenMat] || heroImageByMaterial.travertine,
        summary: generated.summary || 'AI-synthesized multi-level architectural plan with parametric BIM schedule.',
        updatedAt: 'Generated just now',
        members: [
          {
            id: `mem-${Date.now()}`,
            name: 'Lead Architect',
            role: 'Lead Architect',
            software: primarySoftware || 'Autodesk Revit',
            location: location || 'Studio',
            joinedAt: new Date().toISOString().slice(0, 10),
          },
        ],
        levels: Array.isArray(generated.levels) && generated.levels.length > 0 ? generated.levels : structuredClone(SEED_PROJECTS[0].levels),
        features: Array.isArray(generated.features) ? generated.features : [],
        bimSchedule: Array.isArray(generated.bimSchedule) ? generated.bimSchedule : [],
        comments: [],
      };

      projectsStore = [newProject, ...projectsStore];
      saveProjects(projectsStore);
      res.json({ project: newProject });
    } catch (err) {
      console.error('Gemini plan generation error:', err);
      const message = err instanceof Error ? err.message : 'Failed to generate building plan.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/architect/convert-software', async (req, res) => {
    const { projectTitle, sourceSoftware, targetSoftware, fileName, filePreview } = req.body as {
      projectTitle?: string;
      sourceSoftware?: string;
      targetSoftware?: string;
      fileName?: string;
      filePreview?: string;
    };

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please verify your API key in Settings > Secrets.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Translate architectural BIM/CAD interoperability pipeline:
Project: ${projectTitle || 'Untitled Model'}
Source Software: ${sourceSoftware || 'Autodesk Revit (.rvt)'}
Target Software: ${targetSoftware || 'Rhino 3D + Grasshopper (.3dm)'}
File Name: ${fileName || 'Model_Central.ifc'}
File Header / Snippet: ${(filePreview || '').slice(0, 1500)}

Provide concise, actionable technical mapping covering:
1. Geometry & Layer/Family Translation
2. Material & PBR Shader Parity (for V-Ray / Lumion / Enscape / Three.js)
3. Coordinate Origin & Unit Calibration`,
        config: {
          systemInstruction: 'You are a BIM Interoperability Specialist across Autodesk Revit, AutoCAD, Rhino, ArchiCAD, SketchUp, Vectorworks, MicroStation, and Blender.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              compatibilityScore: { type: Type.STRING },
              recommendedFormat: { type: Type.STRING },
              layerMappings: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sourceLayer: { type: Type.STRING },
                    targetElement: { type: Type.STRING },
                    notes: { type: Type.STRING },
                  },
                },
              },
              shaderNotes: { type: Type.STRING },
              coordinateCheck: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ translation: parsed });
    } catch (err) {
      console.error('Software bridge conversion error:', err);
      res.status(500).json({ error: err instanceof Error ? err.message : 'Conversion analysis failed.' });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Atelier BIM server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
