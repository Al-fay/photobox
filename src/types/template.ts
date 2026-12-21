export type TemplateAccess = "free" | "premium" | "soon";
export type TemplateLayout = "strip" | "grid";

export interface PhotoTemplate {
  slug: string;
  name: string;
  description: string;
  frames: number;
  layout: TemplateLayout;
  bg: string;
  accent: string;
  access: TemplateAccess;
}

export type PublicTemplate = PhotoTemplate & { usable: boolean };
