import { KeyRound, Type, Fingerprint, Palette, Sparkles, type AstroComponent } from '@lucide/astro';
import type { Dictionary } from '../i18n';

export type ToolId = keyof Dictionary['tools'];
export type CategoryId = keyof Dictionary['categories'];

export interface Tool {
  id: ToolId;
  category: CategoryId;
  /** Lucide icon component (@lucide/astro). */
  icon: AstroComponent;
  /** Two colors used for the tool's card swatch. */
  swatch: [string, string];
}

export const tools: Tool[] = [
  { id: 'password-generator', category: 'general', icon: KeyRound, swatch: ['#ff6a3d', '#ffb347'] },
  { id: 'fancy-text-generator', category: 'general', icon: Type, swatch: ['#7c5cff', '#c06bff'] },
  { id: 'hash-uuid-generator', category: 'general', icon: Fingerprint, swatch: ['#ffd166', '#7be495'] },
  { id: 'minecraft-gradient-generator', category: 'minecraft', icon: Palette, swatch: ['#18c29c', '#3fa9f5'] },
  { id: 'minecraft-animated-gradient-generator', category: 'minecraft', icon: Sparkles, swatch: ['#3fa9f5', '#ff4fa3'] },
];

export const categories: CategoryId[] = ['general', 'minecraft'];

export function toolsByCategory(category: CategoryId): Tool[] {
  return tools.filter((tool) => tool.category === category);
}

export function toolPath(id: ToolId): string {
  return `/${id}/`;
}

export function getTool(id: ToolId): Tool {
  const tool = tools.find((entry) => entry.id === id);
  if (!tool) throw new Error(`Unknown tool: ${id}`);
  return tool;
}
