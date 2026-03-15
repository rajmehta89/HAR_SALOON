import React from "react";
import { View, StyleSheet, Dimensions } from "react-native";
import Svg, { G, Path } from "react-native-svg";

const { width } = Dimensions.get("window");
const SIZE = Math.min(width * 0.45, 160);
const RADIUS = SIZE / 2;
const CENTER = SIZE / 2;

export interface PieSlice {
  label: string;
  value: number;
  color: string;
}

interface PieChartProps {
  data: PieSlice[];
  size?: number;
}

function getPath(percent: number, startAngle: number): string {
  const angle = (percent / 100) * 360 + startAngle;
  const start = polarToCartesian(CENTER, RADIUS, startAngle);
  const end = polarToCartesian(CENTER, RADIUS, angle);
  const largeArc = percent > 50 ? 1 : 0;
  return [
    "M", CENTER, CENTER,
    "L", start.x, start.y,
    "A", RADIUS, RADIUS, 0, largeArc, 1, end.x, end.y,
    "Z",
  ].join(" ");
}

function polarToCartesian(cx: number, r: number, angleDeg: number) {
  const a = (angleDeg - 90) * (Math.PI / 180);
  return {
    x: cx + r * Math.cos(a),
    y: cx + r * Math.sin(a),
  };
}

export function PieChart({ data, size = SIZE }: PieChartProps) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) {
    return <View style={[styles.wrapper, { width: size, height: size }]} />;
  }
  const r = size / 2;
  const c = size / 2;
  let currentAngle = 0;

  return (
    <View style={[styles.wrapper, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <G transform={`translate(${c}, ${c})`}>
          {data.map((slice, i) => {
            const percent = (slice.value / total) * 100;
            const start = currentAngle;
            currentAngle += percent * 3.6; // 360/100
            const angle = (percent / 100) * 360;
            const startPt = polarToCartesian(0, r, start);
            const endPt = polarToCartesian(0, r, start + angle);
            const largeArc = angle > 180 ? 1 : 0;
            const path = [
              "M", 0, 0,
              "L", startPt.x, startPt.y,
              "A", r, r, 0, largeArc, 1, endPt.x, endPt.y,
              "Z",
            ].join(" ");
            return <Path key={i} d={path} fill={slice.color} />;
          })}
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignSelf: "center",
  },
});
