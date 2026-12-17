// Lets plain `tsc` (npm run check) resolve `.astro` imports inside .ts files,
// e.g. @lucide/astro, which ships TypeScript sources that import Icon.astro.
declare module '*.astro' {
  const Component: (props: Record<string, unknown>) => unknown;
  export default Component;
}
