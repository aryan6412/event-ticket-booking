export default function Logo({ dark = false, size = "md" }) {
  const textSize = size === "lg" ? "text-2xl" : "text-xl";
  return (
    <span
      className={`inline-flex items-baseline font-extrabold tracking-tight ${textSize} ${
        dark ? "text-white" : "text-[#0d2622]"
      }`}
    >
      <span>Stage</span>
      <span className="text-[#ff6b4a]">Pass</span>
      <span
        aria-hidden="true"
        className="ml-0.5 inline-block h-1.5 w-1.5 rounded-full bg-[#ff6b4a]"
      />
    </span>
  );
}
