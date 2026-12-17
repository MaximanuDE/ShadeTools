import { getImage } from 'astro:assets';
import logo from '../assets/logo.png';

/**
 * App icons, resized from the logo at build time. The logo's dark square
 * fills the whole canvas and the tiles sit inside the central 80 %, so the
 * same file also works as a maskable icon (Android crops it to a shape).
 */
const resize = (size: number) => getImage({ src: logo, width: size, height: size, format: 'png' }).then((image) => image.src);

let icons: Promise<{ icon192: string; icon512: string; appleTouch: string }> | undefined;

export function appIcons() {
  icons ??= Promise.all([resize(192), resize(512), resize(180)]).then(([icon192, icon512, appleTouch]) => ({
    icon192,
    icon512,
    appleTouch,
  }));
  return icons;
}
