import { useReducedMotion } from "motion/react";
import RubberSegment, { type RubberSegmentItem } from "./RubberSegment";
import GlideSelect from "./GlideSelect";
type Base = { label: string; value: string; set: (s: string) => void };
export function Segments({ label, items, value, set }: Base & { items: RubberSegmentItem[] }) {
  return (
    <RubberSegment
      aria-label={label}
      items={items}
      value={value}
      onChange={set}
      trackColor="var(--wash)"
      thumbColor="var(--raised)"
      textColor="var(--sub)"
      activeTextColor="var(--ink)"
      stretch={27}
      squash={1}
      radius={8}
      glide={55}
      speed={1.2}
      equalSlots={false}
    />
  );
}
export function Select4({ label, items, value, set }: Base & { items: string[] }) {
  const reduce = useReducedMotion();
  return (
    <GlideSelect
      ariaLabel={label + ", " + value}
      options={items}
      value={value}
      onChange={set}
      menuWidth={166}
      radius={8}
      showTags={false}
      accentColor="var(--accent)"
      surfaceColor="var(--raised)"
      textColor="var(--ink)"
      highlightColor="var(--wash)"
      glideDuration={reduce ? 1 : 145}
    />
  );
}
