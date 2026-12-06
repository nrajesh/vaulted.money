// Pan and zoom arithmetic for the full-screen viewer. A view is { scale, tx, ty }: content point p shows at p * scale + t.
const MIN = 0.2
const MAX = 8

export function zoomAt(s, factor, cx, cy) {
  const scale = Math.min(MAX, Math.max(MIN, s.scale * factor))
  const f = scale / s.scale
  return { scale, tx: cx - (cx - s.tx) * f, ty: cy - (cy - s.ty) * f }
}

export function fit(contentW, contentH, stageW, stageH, margin = 0.92) {
  const scale = Math.round(Math.min(stageW / contentW, stageH / contentH) * margin * 1e4) / 1e4
  return { scale, tx: (stageW - contentW * scale) / 2, ty: (stageH - contentH * scale) / 2 }
}
