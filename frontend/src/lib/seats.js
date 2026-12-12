export function getSeatStatus(seatsAvailable, capacity = 100) {
  const count = Math.max(0, Math.trunc(Number(seatsAvailable) || 0));
  if (count === 0) {
    return {
      tone: "empty",
      percent: 0,
      label: "House full",
      barClass: "seat-bar-empty",
      textClass: "text-[#5f7a73]",
    };
  }

  const ratioPct = (count / capacity) * 100;
  const percent = Math.min(100, Math.max(6, Math.round(ratioPct)));

  if (ratioPct < 15) {
    return {
      tone: "critical",
      percent,
      label: `${count} left · Selling fast`,
      barClass: "seat-bar-red",
      textClass: "text-[#b3261e]",
    };
  }

  if (ratioPct < 40) {
    return {
      tone: "warn",
      percent,
      label: `${count} seats left`,
      barClass: "seat-bar-amber",
      textClass: "text-[#b7791f]",
    };
  }

  return {
    tone: "healthy",
    percent,
    label: `${count} seats left`,
    barClass: "seat-bar-teal",
    textClass: "text-[#0f766e]",
  };
}
