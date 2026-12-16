/**
 * 7 种脸型的示意轮廓（viewBox 0 0 200 260）。
 * 测验分享卡（Satori 出图）和测验页上的脸型图示共用这一份，改一处两边一致。
 */
export type FaceShapeKey = "oval" | "round" | "square" | "heart" | "oblong" | "diamond" | "triangle";

export const FACE_SHAPE_KEYS: FaceShapeKey[] = ["oval", "round", "square", "heart", "oblong", "diamond", "triangle"];

export const FACE_PATHS: Record<FaceShapeKey, string> = {
  oval: "M100 14 C145 14 172 60 172 130 C172 200 140 246 100 246 C60 246 28 200 28 130 C28 60 55 14 100 14Z",
  round: "M100 40 C152 40 184 82 184 140 C184 198 148 232 100 232 C52 232 16 198 16 140 C16 82 48 40 100 40Z",
  square: "M44 28 H156 Q176 28 176 50 V176 Q176 200 156 214 Q128 238 100 238 Q72 238 44 214 Q24 200 24 176 V50 Q24 28 44 28Z",
  heart: "M26 92 C26 42 62 16 100 16 C138 16 174 42 174 92 C174 146 138 204 100 246 C62 204 26 146 26 92Z",
  oblong: "M100 6 C142 6 160 44 160 96 L160 170 C160 220 134 254 100 254 C66 254 40 220 40 170 L40 96 C40 44 58 6 100 6Z",
  diamond: "M100 12 C118 40 176 92 176 130 C176 166 132 208 100 248 C68 208 24 166 24 130 C24 92 82 40 100 12Z",
  triangle: "M100 18 C128 18 142 50 148 92 C154 132 180 166 170 202 C160 238 130 248 100 248 C70 248 40 238 30 202 C20 166 46 132 52 92 C58 50 72 18 100 18Z",
};
