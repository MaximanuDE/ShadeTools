/**
 * Open Graph images, rendered once at build time: Satori lays out the card
 * and turns all text into vector paths, sharp (already installed with Astro)
 * rasterizes that SVG into a small JPEG (mozjpeg, 4:4:4 so the orange text
 * stays crisp). Nothing runs at request time.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { languages, localizePath, t, type Lang } from '../../../i18n';
import { getTool, toolPath, tools, type ToolId } from '../../../data/tools';
import { OG_SIZE, ogPages, type OgPage } from '../../../data/og';

export const getStaticPaths = (() =>
  (Object.keys(languages) as Lang[]).flatMap((lang) => ogPages.map((page) => ({ params: { lang, page } })))) satisfies GetStaticPaths;

const fontDir = resolve('src/assets/og-fonts');
const fonts = Promise.all(
  (
    [
      ['Bricolage', 'BricolageGrotesque-ExtraBold.ttf', 800],
      ['Geist', 'Geist-Regular.ttf', 400],
      ['Geist', 'Geist-SemiBold.ttf', 600],
      ['Geist Mono', 'GeistMono-Medium.ttf', 500],
    ] as const
  ).map(async ([name, file, weight]) => ({ name, data: await readFile(resolve(fontDir, file)), weight, style: 'normal' as const })),
);

const C = { bg: '#0b0b0d', ink: '#f3f2ee', ink2: '#c9c7c0', muted: '#8d8b85', line: '#26252a', accent: '#ff5a24' };

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, ...children: unknown[]): Node => ({
  type,
  props: { style, children: children.length === 1 ? children[0] : children },
});

// Renders a @lucide/astro icon component to SVG markup (Satori takes it as an <img>).
const container = await AstroContainer.create();
const iconDataUri = async (id: ToolId, size: number) => {
  const Icon = getTool(id).icon as Parameters<typeof container.renderToString>[0];
  const svg = await container.renderToString(Icon, { props: { size, color: '#140904', 'stroke-width': 2.25 } });
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
};

function logo(size: number) {
  const tile = (size - 4) / 2;
  const cell = (color: string, opacity = 1) =>
    h('div', { width: tile, height: tile, borderRadius: tile * 0.27, backgroundColor: color, opacity });
  return h(
    'div',
    { display: 'flex', flexWrap: 'wrap', gap: 4, width: size, height: size },
    cell(C.accent),
    cell(C.accent, 0.66),
    cell(C.accent, 0.38),
    cell(C.ink),
  );
}

async function glyph(id: ToolId, size: number) {
  const tool = getTool(id);
  return h(
    'div',
    {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: size,
      height: size,
      borderRadius: size * 0.28,
      backgroundImage: `linear-gradient(135deg, ${tool.swatch[0]}, ${tool.swatch[1]})`,
    },
    { type: 'img', props: { src: await iconDataUri(id, size * 0.5), width: size * 0.5, height: size * 0.5 } },
  );
}

async function card(lang: Lang, page: OgPage) {
  const d = t(lang);
  const path = page === 'home' ? '/' : page === 'tools' ? '/tools/' : toolPath(page);
  const url = `shadetools.maximanu.de${localizePath(lang, path)}`;

  let visual: Node | null = null;
  let title: Node;
  let text: string;

  if (page === 'home') {
    title = h(
      'div',
      { display: 'flex', flexDirection: 'column' },
      h('span', {}, d.home.titleA),
      h('span', { color: C.accent }, d.home.titleB),
    );
    text = d.home.lead;
  } else if (page === 'tools') {
    visual = h('div', { display: 'flex', gap: 16 }, ...(await Promise.all(tools.map((tool) => glyph(tool.id, 76)))));
    title = h('span', {}, d.toolsPage.title);
    text = d.toolsPage.lead;
  } else {
    visual = await glyph(page, 112);
    title = h('span', {}, d.tools[page].name);
    text = d.tools[page].description;
  }

  return h(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      width: OG_SIZE.width,
      height: OG_SIZE.height,
      boxSizing: 'border-box',
      padding: '60px 72px 56px',
      backgroundColor: C.bg,
      backgroundImage: 'radial-gradient(circle at 92% 0%, rgba(255, 90, 36, 0.30), rgba(255, 90, 36, 0) 52%)',
      color: C.ink,
      fontFamily: 'Geist',
    },
    // Top bar: logo + wordmark, "runs locally" badge
    h(
      'div',
      { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
      h(
        'div',
        { display: 'flex', alignItems: 'center', gap: 16 },
        logo(44),
        h(
          'div',
          { display: 'flex', fontFamily: 'Bricolage', fontSize: 34, letterSpacing: -0.5 },
          h('span', {}, 'Shade'),
          h('span', { color: C.accent }, 'Tools'),
        ),
      ),
      h(
        'div',
        {
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 18px',
          border: `1.5px solid ${C.line}`,
          borderRadius: 999,
          fontFamily: 'Geist Mono',
          fontSize: 20,
          color: C.ink2,
          backgroundColor: 'rgba(11, 11, 13, 0.7)',
        },
        h('div', { width: 10, height: 10, borderRadius: 99, backgroundColor: '#3ecf8e' }),
        d.common.clientSide,
      ),
    ),
    // Main block
    h(
      'div',
      { display: 'flex', flexDirection: 'column', flexGrow: 1, justifyContent: 'center', gap: 26 },
      ...(visual ? [visual] : []),
      h(
        'div',
        {
          display: 'flex',
          fontFamily: 'Bricolage',
          fontSize: page === 'home' ? 104 : 80,
          lineHeight: 0.98,
          letterSpacing: page === 'home' ? -3.5 : -2.4,
          maxWidth: 1000,
        },
        title,
      ),
      h('div', { display: 'flex', fontSize: 30, lineHeight: 1.4, color: C.ink2, maxWidth: 940 }, text),
    ),
    // Footer: URL + shade ramp
    h(
      'div',
      { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 40 },
      h('div', { display: 'flex', fontFamily: 'Geist Mono', fontSize: 22, color: C.muted }, url),
      h(
        'div',
        { display: 'flex', gap: 6 },
        ...[1, 0.75, 0.5, 0.3, 0.15].map((opacity) =>
          h('div', { width: 34, height: 10, borderRadius: 99, backgroundColor: C.accent, opacity }),
        ),
      ),
    ),
  );
}

export const GET: APIRoute = async ({ params }) => {
  const lang = params.lang as Lang;
  const page = params.page as OgPage;
  const svg = await satori((await card(lang, page)) as Parameters<typeof satori>[0], { ...OG_SIZE, fonts: await fonts });
  const jpg = await sharp(Buffer.from(svg)).jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer();
  return new Response(new Uint8Array(jpg), { headers: { 'Content-Type': 'image/jpeg' } });
};
