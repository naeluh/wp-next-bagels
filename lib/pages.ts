import type { NavItem, Page, SitePage } from './types';

const files = import.meta.glob('/content/pages/*.json', {
  eager: true,
}) as Record<string, { default: Page }>;

export const pages: SitePage[] = Object.entries(files)
  .map(([path, file]) => ({
    ...(file.default as SitePage),
    slug: path.split('/').pop()!.replace('.json', ''),
  }))
  .filter(page => page.published)
  .sort((a, b) => (a.menuOrder ?? 99) - (b.menuOrder ?? 99));

export const navItems: NavItem[] = pages
  .filter(page => page.showInMenu)
  .map(page => ({ label: page.menuLabel || page.title, url: page.slug }));
