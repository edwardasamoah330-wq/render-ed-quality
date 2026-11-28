export type SoftwareCategory = 'BIM & Parametric' | 'CAD & Drafting' | '3D Modeling' | 'Render Engine';

export interface ArchitecturalSoftware {
  id: string;
  name: string;
  vendor: string;
  category: SoftwareCategory;
  accentColor: string;
  extensions: string[];
  primaryFormat: string;
  capabilities: string[];
  syncProtocol: string;
}

export type DisciplineRole =
  | 'Lead Architect'
  | 'BIM Coordinator'
  | 'Structural Engineer'
  | 'MEP Engineer'
  | 'Computational Designer'
  | 'Visualization Artist';

export interface TeamMember {
  id: string;
  name: string;
  role: DisciplineRole;
  software: string;
  location: string;
  joinedAt: string;
}

export type RoomZone =
  | 'living'
  | 'private'
  | 'service'
  | 'circulation'
  | 'outdoor'
  | 'cultural'
  | 'workspace';

export interface FloorPlanRoom {
  id: string;
  name: string;
  zone: RoomZone;
  x: number; // meters from origin
  y: number; // meters from origin
  width: number; // meters
  depth: number; // meters
  ceilingHeight: number; // meters
  material: 'travertine' | 'concrete' | 'oak' | 'terrazzo' | 'cedar' | 'glass' | 'water';
  doors?: Array<{ wall: 'N' | 'S' | 'E' | 'W'; offset: number; width: number }>;
  windows?: Array<{ wall: 'N' | 'S' | 'E' | 'W'; offset: number; width: number }>;
}

export interface BuildingLevel {
  levelNumber: number;
  name: string; // e.g. "Level 01 — Ground Terrace"
  elevation: number; // meters
  floorHeight: number; // meters
  slabOverhang: number; // meters cantilever
  rooms: FloorPlanRoom[];
}

export interface MassingFeature {
  id: string;
  type: 'pool' | 'skylight' | 'pergola' | 'core' | 'cantilever' | 'courtyard_water' | 'stair_atrium';
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  material: 'water' | 'steel' | 'timber' | 'concrete' | 'glass' | 'bronze';
}

export interface BIMElementItem {
  id: string;
  ifcClass: string;
  familyName: string;
  material: string;
  quantity: string;
  level: string;
  sourceSoftware: string;
}

export interface ReviewComment {
  id: string;
  author: string;
  role: DisciplineRole;
  software: string;
  level: string;
  note: string;
  createdAt: string;
}

export interface ArchitecturalProject {
  id: string;
  inviteCode: string;
  title: string;
  typology: string;
  location: string;
  primarySoftware: string;
  connectedSoftware: string[];
  renderEngine: string;
  totalAreaSqm: number;
  footprintWidth: number; // meters
  footprintDepth: number; // meters
  roofType: 'flat_cantilever' | 'gable_nordic' | 'parametric_shell' | 'stepped_podium' | 'courtyard_atrium';
  primaryMaterial: 'travertine' | 'concrete' | 'timber' | 'glass_bronze' | 'white_gfrc';
  heroRenderUrl: string;
  summary: string;
  updatedAt: string;
  members: TeamMember[];
  levels: BuildingLevel[];
  features: MassingFeature[];
  bimSchedule: BIMElementItem[];
  comments: ReviewComment[];
}

export type LightingPreset = 'golden_hour' | 'nordic_daylight' | 'blue_hour' | 'clay_study' | 'blueprint_wire';
export type CameraPreset = 'hero' | 'aerial' | 'street' | 'courtyard' | 'plan';
