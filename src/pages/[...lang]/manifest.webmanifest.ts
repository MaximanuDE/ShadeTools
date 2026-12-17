/**
 * Web-App-Manifest: Name, Icons, Farben und Shortcuts, wenn ShadeTools als App
 * installiert oder „Zum Startbildschirm hinzugefügt“ wird. Eins pro Sprache
 * (/manifest.webmanifest, /de/manifest.webmanifest). Bewusst ohne Service Worker:
 * installierbar, aber kein Offline-Modus. Die Icons werden beim Build aus dem Logo erzeugt.
 */
import type { APIRoute } from 'astro';
import { getImage } from 'astro:assets';
import logo from '../../assets/logo.png';
import { languages, langStaticPaths, localizePath, t, type Lang } from '../../i18n';
import { tools, toolPath } from '../../data/tools';

export const getStaticPaths = langStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const lang = props.lang as Lang;
  const d = t(lang);

  const [icon96, ...appIcons] = await Promise.all(
    [96, 192, 512].map((size) => getImage({ src: logo, width: size, height: size, format: 'png' })),
  );
  const sizes = (image: Awaited<ReturnType<typeof getImage>>) => `${image.attributes.width}x${image.attributes.height}`;

  // Das Logo füllt das Quadrat randlos aus und die Kacheln liegen in der sicheren Mitte (80 %),
  // deshalb taugt dasselbe Bild auch als „maskable“ Icon für runde/abgerundete Android-Icons.
  const icons = (['any', 'maskable'] as const).flatMap((purpose) =>
    appIcons.map((image) => ({ src: image.src, sizes: sizes(image), type: 'image/png', purpose })),
  );

  const manifest = {
    // Gleiche id in beiden Sprachen: / und /de/ installieren dieselbe App.
    id: '/',
    name: d.meta.homeTitle,
    short_name: d.meta.siteName,
    description: d.meta.homeDescription,
    lang: languages[lang].htmlLang,
    dir: 'ltr',
    start_url: localizePath(lang, '/'),
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#0b0b0d',
    theme_color: '#0b0b0d',
    categories: ['utilities', 'productivity', 'developer tools'],
    icons,
    // Ist die App schon offen, wird dieses Fenster genutzt statt ein neues zu öffnen.
    launch_handler: { client_mode: ['navigate-existing', 'auto'] },
    // Rechtsklick bzw. langes Drücken auf das App-Icon: direkt zu einem Tool.
    shortcuts: tools.map((tool) => ({
      name: d.tools[tool.id].name,
      short_name: d.tools[tool.id].name,
      description: d.tools[tool.id].short,
      url: localizePath(lang, toolPath(tool.id)),
      icons: [{ src: icon96!.src, sizes: sizes(icon96!), type: 'image/png' }],
    })),
    prefer_related_applications: false,
  };

  return new Response(JSON.stringify(manifest), {
    headers: { 'Content-Type': 'application/manifest+json' },
  });
};
