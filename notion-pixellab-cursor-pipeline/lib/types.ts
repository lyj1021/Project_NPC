export type ProjectConfig = {
  id: string;
  name: string;
  notionPageUrl: string;
  godotRootPath: string;
  /** Relative folder under Godot root for pipeline outputs; default `pipeline`. */
  defaultPipelineDir: string;
  createdAt: string;
  updatedAt: string;
};

export type ArtBible = {
  projectName: string;
  style: string;
  palette: string[];
  pixelRules: string[];
  lightingRules: string[];
  forbidden: string[];
  negativePrompt: string;
};

export type AssetStatus =
  | "pending"
  | "generated"
  | "approved"
  | "rework"
  | "rejected";

export type AssetType =
  | "icon"
  | "ui_9slice"
  | "ui_panel"
  | "background"
  | "character"
  | "other";

export type AssetItem = {
  id: string;
  filename: string;
  savePath: string;
  fullResPath: string;
  size: { width: number; height: number };
  type: AssetType;
  usage: string;
  status: AssetStatus;
  version: number;
  prompt: string;
  finalPrompt?: string;
  validation?: ValidationResult;
};

export type ValidationResult = {
  passed: boolean;
  errors: string[];
  warnings: string[];
  checks: {
    filenameMatched: boolean;
    sizeMatched: boolean;
    isPng: boolean;
    hasAlpha: boolean;
    pathValid: boolean;
  };
};

export type ParsedNotionPage = {
  artBible: ArtBible;
  assets: AssetItem[];
  uiLayoutRaw?: string;
  /** Parsed from ```json``` in UI Layout section when present. */
  uiLayoutJson?: Record<string, unknown>;
  sections: Record<string, string>;
};

export type StoredProject = ProjectConfig & {
  lastParsed?: ParsedNotionPage;
  notionLastFetchedAt?: string;
};
