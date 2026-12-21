/** Fonts tutors can use on slides. All are bundled, so slides never depend on a font CDN. */

export interface SlideFont {
  /** What tutors see in the font menu. */
  name: string;
  /** CSS font-family value. */
  family: string;
  category: "Sans serif" | "Serif" | "Display" | "Handwriting";
  load: () => Promise<unknown>;
}

const sans = "system-ui, sans-serif";
const serif = "Georgia, serif";

export const SLIDE_FONTS: SlideFont[] = [
  { name: "Inter", family: `'Inter Variable', ${sans}`, category: "Sans serif", load: () => Promise.all([import("@fontsource-variable/inter/wght.css"), import("@fontsource-variable/inter/wght-italic.css")]) },
  { name: "Plus Jakarta Sans", family: `'Plus Jakarta Sans Variable', ${sans}`, category: "Sans serif", load: () => Promise.all([import("@fontsource-variable/plus-jakarta-sans/wght.css"), import("@fontsource-variable/plus-jakarta-sans/wght-italic.css")]) },
  { name: "Montserrat", family: `'Montserrat Variable', ${sans}`, category: "Sans serif", load: () => Promise.all([import("@fontsource-variable/montserrat/wght.css"), import("@fontsource-variable/montserrat/wght-italic.css")]) },
  { name: "Poppins", family: `'Poppins', ${sans}`, category: "Sans serif", load: () => Promise.all([import("@fontsource/poppins/latin-400.css"), import("@fontsource/poppins/latin-400-italic.css"), import("@fontsource/poppins/latin-500.css"), import("@fontsource/poppins/latin-600.css"), import("@fontsource/poppins/latin-700.css"), import("@fontsource/poppins/latin-800.css")]) },
  { name: "Roboto", family: `'Roboto Variable', ${sans}`, category: "Sans serif", load: () => import("@fontsource-variable/roboto") },
  { name: "Open Sans", family: `'Open Sans Variable', ${sans}`, category: "Sans serif", load: () => import("@fontsource-variable/open-sans") },
  { name: "Lato", family: `'Lato', ${sans}`, category: "Sans serif", load: () => Promise.all([import("@fontsource/lato/latin-400.css"), import("@fontsource/lato/latin-400-italic.css"), import("@fontsource/lato/latin-700.css"), import("@fontsource/lato/latin-900.css")]) },
  { name: "Nunito", family: `'Nunito Variable', ${sans}`, category: "Sans serif", load: () => import("@fontsource-variable/nunito") },
  { name: "Raleway", family: `'Raleway Variable', ${sans}`, category: "Sans serif", load: () => import("@fontsource-variable/raleway") },
  { name: "DM Sans", family: `'DM Sans', ${sans}`, category: "Sans serif", load: () => Promise.all([import("@fontsource/dm-sans/latin-400.css"), import("@fontsource/dm-sans/latin-500.css"), import("@fontsource/dm-sans/latin-700.css")]) },
  { name: "Outfit", family: `'Outfit', ${sans}`, category: "Sans serif", load: () => Promise.all([import("@fontsource/outfit/latin-400.css"), import("@fontsource/outfit/latin-500.css"), import("@fontsource/outfit/latin-700.css")]) },
  { name: "Space Grotesk", family: `'Space Grotesk', ${sans}`, category: "Sans serif", load: () => Promise.all([import("@fontsource/space-grotesk/latin-400.css"), import("@fontsource/space-grotesk/latin-500.css"), import("@fontsource/space-grotesk/latin-700.css")]) },
  { name: "Bricolage Grotesque", family: `'Bricolage Grotesque Variable', ${sans}`, category: "Display", load: () => import("@fontsource-variable/bricolage-grotesque/wght.css") },
  { name: "Oswald", family: `'Oswald Variable', ${sans}`, category: "Display", load: () => import("@fontsource-variable/oswald") },
  { name: "Bebas Neue", family: `'Bebas Neue', ${sans}`, category: "Display", load: () => import("@fontsource/bebas-neue/latin-400.css") },
  { name: "Playfair Display", family: `'Playfair Display Variable', ${serif}`, category: "Serif", load: () => Promise.all([import("@fontsource-variable/playfair-display/wght.css"), import("@fontsource-variable/playfair-display/wght-italic.css")]) },
  { name: "Fraunces", family: `'Fraunces Variable', ${serif}`, category: "Serif", load: () => Promise.all([import("@fontsource-variable/fraunces/wght.css"), import("@fontsource-variable/fraunces/wght-italic.css")]) },
  { name: "Lora", family: `'Lora Variable', ${serif}`, category: "Serif", load: () => import("@fontsource-variable/lora") },
  { name: "Merriweather", family: `'Merriweather', ${serif}`, category: "Serif", load: () => Promise.all([import("@fontsource/merriweather/latin-400.css"), import("@fontsource/merriweather/latin-400-italic.css"), import("@fontsource/merriweather/latin-700.css")]) },
  { name: "Source Serif", family: `'Source Serif 4 Variable', ${serif}`, category: "Serif", load: () => Promise.all([import("@fontsource-variable/source-serif-4/wght.css"), import("@fontsource-variable/source-serif-4/wght-italic.css")]) },
  { name: "DM Serif Display", family: `'DM Serif Display', ${serif}`, category: "Serif", load: () => import("@fontsource/dm-serif-display/latin-400.css") },
  { name: "Caveat", family: `'Caveat Variable', cursive`, category: "Handwriting", load: () => import("@fontsource-variable/caveat") },
];

export const DEFAULT_FONT = SLIDE_FONTS[0].family;

export const fontByFamily = (family: string) => SLIDE_FONTS.find((f) => f.family === family);
export const fontByName = (name: string) => SLIDE_FONTS.find((f) => f.name === name)!;

const loaded = new Map<string, Promise<unknown>>();

export const loadFont = (family: string) => {
  const f = fontByFamily(family);
  if (!f) return Promise.resolve();
  if (!loaded.has(f.name)) loaded.set(f.name, f.load().catch(() => loaded.delete(f.name)));
  return loaded.get(f.name)!;
};

/** Loads every font a set of slides uses. */
export const loadFontsFor = (families: Iterable<string>) => Promise.all(Array.from(new Set(families)).map(loadFont));
