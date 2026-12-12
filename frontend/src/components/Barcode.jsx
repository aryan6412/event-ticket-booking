import { generateBarcodeBars } from "../lib/barcode";

export default function Barcode({ eventCode, height = 28 }) {
  const bars = generateBarcodeBars(eventCode);

  return (
    <div
      aria-label={`Ticket barcode for ${eventCode}`}
      className="inline-flex items-end"
      style={{ height: `${height}px` }}
    >
      {bars.map((bar, index) => (
        <span
          key={`${eventCode}-${index}`}
          aria-hidden="true"
          className="inline-block bg-[#0d2622]/85 rounded-[0.5px]"
          style={{
            width: `${bar.width}px`,
            height: `${index % 4 === 0 ? height : Math.max(14, height - 4)}px`,
            marginRight: `${bar.gap}px`,
          }}
        />
      ))}
    </div>
  );
}
