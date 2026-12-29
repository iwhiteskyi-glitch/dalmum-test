import { memo, useId } from "react";

// 게임 그림을 "모양 목록"(rect·circle·ellipse·path·g, 색 띠 linear·radial)으로 받아 그려요. 비행기오락실 앱의 그림을 그대로
// 옮길 수 있게 앱과 같은 모양이에요: { t, …자리와 크기, fill, stroke, sw(선 굵기), opacity }

function draw(shape, key, id) {
  const paint = {
    fill: shape.fill ? shape.fill.replace("url(#", `url(#${id}`) : "none",
    stroke: shape.stroke,
    strokeWidth: shape.sw,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    opacity: shape.opacity,
  };
  switch (shape.t) {
    case "rect":
      return <rect key={key} x={shape.x} y={shape.y} width={shape.w} height={shape.h} rx={shape.r} {...paint} />;
    case "circle":
      return <circle key={key} cx={shape.cx} cy={shape.cy} r={shape.r} {...paint} />;
    case "ellipse":
      return <ellipse key={key} cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} {...paint} />;
    case "path":
      return <path key={key} d={shape.d} {...paint} />;
    case "g":
      return (
        <g key={key} transform={shape.transform} opacity={shape.opacity}>
          {shape.children.map((child, i) => draw(child, i, id))}
        </g>
      );
    default:
      return null;
  }
}

/** 모양 목록을 w×h 크기의 그림으로. 같은 목록이면 다시 그리지 않아요 */
export const Art = memo(function Art({ shapes, w = 100, h = 100, className }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gradients = shapes.filter((s) => s.t === "linear" || s.t === "radial");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} aria-hidden="true" focusable="false">
      {gradients.length > 0 && (
        <defs>
          {gradients.map((g) => {
            const stops = g.stops.map(([offset, color, opacity]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity ?? 1} />);
            return g.t === "linear" ? (
              <linearGradient key={g.id} id={`${id}${g.id}`} x1="0" y1="0" x2="0" y2="1">
                {stops}
              </linearGradient>
            ) : (
              <radialGradient key={g.id} id={`${id}${g.id}`} cx="0.5" cy="0.5" r="0.5">
                {stops}
              </radialGradient>
            );
          })}
        </defs>
      )}
      {shapes.map((shape, i) => draw(shape, i, id))}
    </svg>
  );
});
