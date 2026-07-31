"use client";

interface SkeletonProps {
  width?: string;
  height?: string;
  borderRadius?: string;
  style?: React.CSSProperties;
}

export default function Skeleton({
  width = "100%",
  height = "20px",
  borderRadius = "6px",
  style,
}: SkeletonProps) {
  return (
    <div
      style={{
        width,
        height,
        borderRadius,
        backgroundColor: "var(--bg-card-high)",
        backgroundImage:
          "linear-gradient(90deg, var(--bg-card-high) 0px, var(--bg-card-highest) 50px, var(--bg-card-high) 100px)",
        backgroundSize: "200px 100%",
        animation: "shimmer 1.5s infinite linear",
        ...style,
      }}
    />
  );
}
