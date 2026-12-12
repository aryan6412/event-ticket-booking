const ARTWORK_MAP = {
  concert: {
    bgClass: "art-concert",
    overlayClass: "",
    beams: true,
    glyph: "♪",
    glyphClass: "text-6xl sm:text-7xl",
  },
  conference: {
    bgClass: "art-conference",
    overlayClass: "art-conference-overlay",
    beams: false,
    glyph: "</>",
    glyphClass: "text-4xl sm:text-5xl tracking-tight",
  },
  sports: {
    bgClass: "art-sports",
    overlayClass: "art-sports-overlay",
    beams: false,
    glyph: "VS",
    glyphClass: "text-5xl sm:text-6xl",
  },
  theatre: {
    bgClass: "art-theatre",
    overlayClass: "art-theatre-overlay",
    beams: false,
    glyph: "ACT I",
    glyphClass: "text-3xl sm:text-4xl tracking-wider",
  },
};

export default function CategoryArtwork({
  category,
  className = "",
  glyphSize = "card",
  greyed = false,
  beams = false,
  children,
}) {
  const key = String(category || "").toLowerCase();
  const config = ARTWORK_MAP[key] || ARTWORK_MAP.concert;

  const glyphScale =
    glyphSize === "hero"
      ? "text-7xl sm:text-8xl"
      : glyphSize === "thumb"
        ? config.glyph.length > 2
          ? "text-[11px] tracking-tight"
          : "text-lg"
        : config.glyphClass;

  return (
    <div
      className={`relative overflow-hidden select-none ${config.bgClass} ${
        greyed ? "grayscale opacity-65" : ""
      } ${className}`}
    >
      {config.overlayClass && (
        <div aria-hidden="true" className={`absolute inset-0 ${config.overlayClass}`} />
      )}
      {(beams || config.beams) && (
        <>
          <div aria-hidden="true" className="stage-beam stage-beam-a" />
          <div aria-hidden="true" className="stage-beam stage-beam-b" />
        </>
      )}
      <div aria-hidden="true" className="art-veil absolute inset-0" />
      <span
        aria-hidden="true"
        className={`absolute bottom-2 right-3 font-extrabold italic leading-none text-white/92 pointer-events-none ${glyphScale}`}
      >
        {config.glyph}
      </span>
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
