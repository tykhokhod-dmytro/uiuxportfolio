import { getCollection, type CollectionEntry } from 'astro:content';

export type Project = CollectionEntry<'projects'>;
export type Tab = 'game' | 'web';

export const TABS: { id: Tab; label: string; path: string }[] = [
    { id: 'game', label: 'Game UI', path: '' },
    { id: 'web', label: 'Web', path: 'web/' },
];

export const PROFILE = {
    name: 'Dmytro Tykhokhod',
    role: 'UI/UX Designer · Games & Web',
    telegram: 'https://t.me/dimatyk',
    linkedin: 'https://www.linkedin.com/in/dmytro-tykhokhod-5a72621b6/',
    cv: 'https://drive.google.com/file/d/1KQ-A8HuBuYhqAQ2YOmH59eBYQNU2JqgN/view?usp=sharing',
};

/** A path inside the site, with the GitHub Pages base prefixed. */
export function url(path = ''): string {
    const base = import.meta.env.BASE_URL.replace(/\/$/, '');
    return `${base}/${path.replace(/^\//, '')}`;
}

export function isExternal(href: string): boolean {
    return /^https?:\/\//i.test(href);
}

export function hasPage(project: Project): boolean {
    return Boolean(project.body && project.body.trim());
}

/** A card that opens its pictures or video in the viewer instead of leaving the page. */
export function opensViewer(project: Project): boolean {
    return !hasPage(project) && Boolean(project.data.gallery?.length || project.data.video);
}

/** Where a project's card leads: its own case page, or its link. */
export function projectHref(project: Project): string {
    if (hasPage(project)) return url(`work/${project.id}/`);
    const link = project.data.link ?? '';
    return isExternal(link) ? link : url(link);
}

export async function getProjects(): Promise<Project[]> {
    const all = await getCollection('projects', ({ data }) => import.meta.env.DEV || !data.draft);
    return all.sort((a, b) => a.data.order - b.data.order);
}

export function inTab(projects: Project[], tab: Tab): Project[] {
    return projects.filter((p) => p.data.tabs.includes(tab));
}
