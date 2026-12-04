import { Platform } from "react-native";

export const colors = {
  background: "#0e100f",
  panel: "#151816",
  elevated: "#1b1f1c",
  hover: "#232824",
  text: "#f3f5f2",
  muted: "#9da69f",
  subtle: "#707a72",
  line: "rgba(232, 241, 233, 0.09)",
  accent: "#c4ee76",
  forest: "#244838",
  lilac: "#4b3b58",
  amber: "#59452a",
  danger: "#ef8f82",
} as const;

export const serifFont =
  Platform.OS === "ios" ? "Georgia" : Platform.OS === "android" ? "serif" : "Georgia";
