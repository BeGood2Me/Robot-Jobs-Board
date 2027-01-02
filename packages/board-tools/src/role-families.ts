export type RoleFamily = {
  slug: string;
  label: string;
  /** Job title patterns (case-insensitive substring or regex string). Checked in order; first match wins. */
  patterns: RegExp[];
};

export const ROBOTICS_ROLE_FAMILIES: RoleFamily[] = [
  {
    slug: 'robotics-software-engineer',
    label: 'Robotics software engineer',
    patterns: [
      /robotics software/i,
      /software engineer.*robot/i,
      /robot.*software engineer/i,
      /roboticist.*software/i,
      /\b(?:ros|planner|navigation)\b.*engineer/i,
    ],
  },
  {
    slug: 'software-engineer',
    label: 'Software engineer',
    patterns: [/software engineer/i, /software developer/i, /full[\s-]?stack/i, /backend engineer/i, /platform engineer/i],
  },
  {
    slug: 'controls-engineer',
    label: 'Controls engineer',
    patterns: [/controls engineer/i, /control systems/i, /motion control/i, /gnc engineer/i],
  },
  {
    slug: 'perception-engineer',
    label: 'Perception engineer',
    patterns: [/perception engineer/i, /computer vision engineer/i, /cv engineer/i, /vision engineer/i],
  },
  {
    slug: 'machine-learning-engineer',
    label: 'Machine learning engineer',
    patterns: [/machine learning engineer/i, /\bml engineer\b/i, /deep learning engineer/i, /ai engineer/i],
  },
  {
    slug: 'mechanical-engineer',
    label: 'Mechanical engineer',
    patterns: [/mechanical engineer/i, /mechatronics engineer/i, /design engineer.*mechanical/i],
  },
  {
    slug: 'electrical-engineer',
    label: 'Electrical engineer',
    patterns: [/electrical engineer/i, /electronics engineer/i, /pcb engineer/i],
  },
  {
    slug: 'systems-engineer',
    label: 'Systems engineer',
    patterns: [/systems engineer/i, /system engineer/i],
  },
  {
    slug: 'field-service',
    label: 'Field service / deployment',
    patterns: [/field service/i, /field engineer/i, /deployment engineer/i, /applications engineer/i],
  },
  {
    slug: 'program-manager',
    label: 'Program / project manager',
    patterns: [/program manager/i, /project manager/i, /technical program manager/i, /\btpm\b/i],
  },
];

export function classifyRoleFamily(title: string): RoleFamily | null {
  const t = title.trim();
  if (!t) return null;
  for (const family of ROBOTICS_ROLE_FAMILIES) {
    if (family.patterns.some((p) => p.test(t))) return family;
  }
  return null;
}

export function getRoleFamilyBySlug(slug: string): RoleFamily | undefined {
  return ROBOTICS_ROLE_FAMILIES.find((f) => f.slug === slug);
}