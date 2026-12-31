const COLOURS = [
  "bg-mustard text-ink",
  "bg-teal text-card",
  "bg-red text-card",
  "bg-ink text-card",
];
const SIZES = {
  small: "size-9 text-sm",
  medium: "size-14 text-xl",
  large: "size-28 text-4xl",
};

function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const letters =
    words.length > 1 ? [words[0], words[words.length - 1]] : [words[0]];
  // Not name[0]: that would cut some letters and every emoji in half.
  return letters.map((word) => [...word][0] ?? "").join("");
}

/** The name is always written next to it, so nothing here is read aloud. */
export function Avatar({
  name,
  url,
  size = "medium",
}: {
  name: string;
  url: string | null;
  size?: keyof typeof SIZES;
}) {
  const box = `${SIZES[size]} shrink-0 border-2 border-ink`;
  if (url) {
    // Not next/image: pictures come in the right size already, and Vercel counts every resize.
    // biome-ignore lint/performance/noImgElement: see above
    return <img src={url} alt="" className={`${box} object-cover`} />;
  }
  const colour =
    COLOURS[
      [...name].reduce((sum, one) => sum + (one.codePointAt(0) ?? 0), 0) % 4
    ];
  return (
    <span
      aria-hidden="true"
      className={`${box} ${colour} flex items-center justify-center font-loud`}
    >
      {initials(name)}
    </span>
  );
}
