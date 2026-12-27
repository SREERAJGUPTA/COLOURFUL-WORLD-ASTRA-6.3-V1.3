const optical = [
  "SCHOTT · optical glass data",
  "https://media.schott.com/api/public/content/38cbbe876d324e03b1881d33f3d26635",
  "We solve Snell’s law at each face and weight transmitted light by Fresnel power. The lamp covers 400–700 nm. Camera highlights and the brightness of the drawn rays are for visibility.",
];
const drops = [
  "Met Office · rainbows",
  "https://weather.metoffice.gov.uk/learn-about/weather/optical-effects/rainbows",
  "The water model assumes a spherical drop. Reflected power follows the selected path. The apparent brightness of the bow depends on exposure. At 1× the interior angles are true. A larger teaching spread separates neighbouring colours on screen.",
];
const horizon = [
  "US Naval Observatory · rising and setting",
  "https://aa.usno.navy.mil/faq/RST_defs",
  "At sea level, first or last upper-limb contact uses a nominal 16′ radius and 34′ lift. Weather and latitude matter. The enlarged Earth section matches the observed tangent. Its curvature is schematic.",
];
const gradient = [
  "A. T. Young · mirages",
  "https://aty.sdsu.edu/mirages/mirintro.html",
  "The numerical ray paths use an idealised temperature profile. The section enlarges height. Tap a ray to select its direction. Wind and surface texture illustrate the environment.",
];
const night = [
  "NASA · stars and planets",
  "https://science.nasa.gov/solar-system/skywatching/whats-up-june-2024-skywatching-tips-from-nasa/",
  "A seeded air model changes the light entering the eye. Source power stays constant. The telescope uses a 154″ field. The unresolved point has a visible display footprint. The enlarged planet texture is illustrative.",
];
const books: Record<string, string[]> = {
  B1: optical,
  B2: optical,
  B3: optical,
  B4: drops,
  B5: drops,
  B6: [
    "University of Washington · Tyndall demonstration",
    "https://chem.washington.edu/lecture-demos/tyndal-effect",
    "The chamber uses exponential transmission and an approximate side detector. The larger-particle setting favours forward scattering. The visible particles and shafts are enlarged for teaching.",
  ],
  C1: horizon,
  C2: horizon,
  C3: gradient,
  C4: gradient,
  C5: night,
  C6: night,
  C7: [
    "Met Office · sky colour",
    "https://weather.metoffice.gov.uk/learn-about/weather/optical-effects/why-is-the-sky-blue",
    "The plots sample a spherical shell with single scattering. Haze is approximate. The cutaway enlarges the atmosphere and shows representative blue, green and red paths. The coastal colours include photographic lighting.",
  ],
};
export function reading(id: string) {
  const [title, url, scope] = books[id];
  return (
    "<details><summary>Model limits &amp; sources</summary><p>" +
    scope +
    '</p><a target="_blank" rel="noopener noreferrer" href="' +
    url +
    '">' +
    title +
    " ↗</a><p>Class 10 Science · NCERT, The Human Eye and the Colourful World. Check the lesson level for optional enrichment.</p></details>"
  );
}
