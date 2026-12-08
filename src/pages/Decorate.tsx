import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Stage, Layer, Image as KImage, Text as KText, Line, Transformer } from 'react-konva'
import Konva from 'konva'
import { ArrowLeft, Brush, Check, Crop, Eraser, Frame as FrameIcon, Palette, Smile, Trash2, Type, Undo2 } from 'lucide-react'
import { useBooth, uid, type DecorItem } from '../store/booth'
import { getLayout, ornamentScale, shotAspect } from '../lib/layouts'
import { FRAMES } from '../lib/frames'
import { STICKERS, loadStickerImage, stickerUrl } from '../lib/stickers'
import { canvasToBlob, composeStrip, loadFonts } from '../lib/compose'
import { chime } from '../lib/sound'
import FilterPicker from '../components/FilterPicker'
import ThemePicker from '../components/ThemePicker'
import ShotThumb from '../components/ShotThumb'
import PhotoEditor from '../components/PhotoEditor'
import { isDefaultCrop } from '../lib/crop'
import { useDragScroll } from '../lib/dragScroll'

type Tab = 'photos' | 'frame' | 'filter' | 'stickers' | 'text' | 'draw'
const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'photos', label: 'Photos', icon: <Crop size={18} /> },
  { id: 'frame', label: 'Frame', icon: <FrameIcon size={18} /> },
  { id: 'filter', label: 'Filter', icon: <Palette size={18} /> },
  { id: 'stickers', label: 'Stickers', icon: <Smile size={18} /> },
  { id: 'text', label: 'Text', icon: <Type size={18} /> },
  { id: 'draw', label: 'Draw', icon: <Brush size={18} /> },
]
const INKS = ['#5A4A6B', '#FFFFFF', '#FF8FB3', '#B48CD0', '#6FB7F5', '#7DD3A8', '#FFD45C']

function useStickerImage(id: string) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    const st = STICKERS.find((s) => s.id === id)
    if (st) loadStickerImage(st).then(setImg)
  }, [id])
  return img
}

type NodeProps = {
  item: DecorItem
  draggable: boolean
  onSelect: () => void
  onChange: (patch: Partial<DecorItem>) => void
}

function StickerNode({ item, draggable, onSelect, onChange }: NodeProps & { item: Extract<DecorItem, { kind: 'sticker' }> }) {
  const img = useStickerImage(item.stickerId)
  return (
    <KImage
      id={item.id}
      image={img ?? undefined}
      x={item.x}
      y={item.y}
      width={item.size}
      height={item.size}
      offsetX={item.size / 2}
      offsetY={item.size / 2}
      rotation={item.rotation}
      scaleX={item.scale}
      scaleY={item.scale}
      draggable={draggable}
      onMouseDown={onSelect}
      onTouchStart={onSelect}
      onDragEnd={(e) => onChange({ x: e.target.x(), y: e.target.y() })}
      onTransformEnd={(e) => {
        const n = e.target
        onChange({ x: n.x(), y: n.y(), rotation: n.rotation(), scale: n.scaleX() })
      }}
    />
  )
}

function TextNode({ item, draggable, onSelect, onChange }: NodeProps & { item: Extract<DecorItem, { kind: 'text' }> }) {
  // Measure once per text/size so the node rotates and scales around its centre.
  const { w, h } = useMemo(() => {
    const t = new Konva.Text({ text: item.text, fontFamily: 'Gaegu', fontStyle: 'bold', fontSize: item.size })
    const size = { w: t.width(), h: t.height() }
    t.destroy()
    return size
  }, [item.text, item.size])
  return (
    <KText
      id={item.id}
      text={item.text}
      fontFamily="Gaegu"
      fontStyle="bold"
      fontSize={item.size}
      fill={item.color}
      stroke={item.color === '#FFFFFF' ? '#5A4A6B' : '#FFFFFF'}
      strokeWidth={item.size * 0.12}
      fillAfterStrokeEnabled
      lineJoin="round"
      x={item.x}
      y={item.y}
      offsetX={w / 2}
      offsetY={h / 2}
      rotation={item.rotation}
      scaleX={item.scale}
      scaleY={item.scale}
      draggable={draggable}
      onMouseDown={onSelect}
      onTouchStart={onSelect}
      onDragEnd={(e) => onChange({ x: e.target.x(), y: e.target.y() })}
      onTransformEnd={(e) => {
        const n = e.target
        onChange({ x: n.x(), y: n.y(), rotation: n.rotation(), scale: n.scaleX() })
      }}
    />
  )
}

export default function Decorate() {
  const st = useBooth()
  const { layoutId, shots, crops, filterId, filterStrength, frameId, caption, showDate, items, strokes, set, go, setResult } = st
  const layout = getLayout(layoutId)
  const k = ornamentScale(layout)
  // middle of the first strip, so stickers never straddle a double strip's cut line
  const centerX = (layout.cutLines?.[0] ?? layout.width) / 2

  const [tab, setTab] = useState<Tab>('stickers')
  const tabsRef = useDragScroll<HTMLDivElement>()
  const [base, setBase] = useState<HTMLCanvasElement | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [text, setText] = useState('')
  const [textColor, setTextColor] = useState(INKS[0])
  const [pen, setPen] = useState({ color: INKS[2], width: 14 })
  // Photo editor: `key` changes each time it opens, so its draft starts from the saved crop.
  const [editor, setEditor] = useState({ index: 0, open: false, key: 0 })
  const openEditor = (index: number) => setEditor((e) => ({ index, open: true, key: e.key + 1 }))
  const closeEditor = () => setEditor((e) => ({ ...e, open: false }))
  const drawing = useRef(false)

  const wrapRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const trRef = useRef<Konva.Transformer>(null)
  const [box, setBox] = useState({ w: 300, h: 600 })

  // Nothing to decorate (e.g. page reload or back button) -> start over.
  const complete = shots.length === layout.shots && shots.every(Boolean)
  useEffect(() => {
    if (!complete) go('layout')
  }, [complete, go])

  // Re-render the strip whenever its look changes.
  useEffect(() => {
    if (!complete) return
    let live = true
    composeStrip({
      layout,
      shots: shots as HTMLCanvasElement[],
      crops,
      filter: filterId,
      filterStrength,
      frame: frameId,
      caption,
      showDate,
    }).then((c) => live && setBase(c))
    return () => {
      live = false
    }
  }, [complete, layout, shots, crops, filterId, filterStrength, frameId, caption, showDate])

  useEffect(() => void loadFonts(), [])

  // Fit the stage into the available space.
  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const scale = Math.min(box.w / layout.width, box.h / layout.height)
  const stageW = Math.floor(layout.width * scale)
  const stageH = Math.floor(layout.height * scale)

  useEffect(() => {
    const tr = trRef.current
    const stage = stageRef.current
    if (!tr || !stage) return
    const node = selected ? stage.findOne(`#${selected}`) : null
    tr.nodes(node ? [node] : [])
    tr.getLayer()?.batchDraw()
  }, [selected, items])

  const update = (id: string, patch: Partial<DecorItem>) =>
    set({ items: useBooth.getState().items.map((it) => (it.id === id ? ({ ...it, ...patch } as DecorItem) : it)) })

  const addSticker = (stickerId: string) => {
    const id = uid()
    const jitter = () => (Math.random() - 0.5) * layout.width * 0.2
    set({
      items: [
        ...items,
        {
          kind: 'sticker',
          id,
          stickerId,
          x: centerX + jitter(),
          y: Math.min(layout.height * 0.5, layout.slots[0].y + layout.slots[0].h / 2) + jitter(),
          size: 288 * k,
          rotation: Math.round((Math.random() - 0.5) * 24),
          scale: 1,
        },
      ],
    })
    setSelected(id)
  }

  const addText = () => {
    if (!text.trim()) return
    const id = uid()
    set({
      items: [
        ...items,
        {
          kind: 'text',
          id,
          text: text.trim(),
          color: textColor,
          x: centerX,
          y: layout.slots[0].y + layout.slots[0].h * 0.8,
          size: 120 * k,
          rotation: -4,
          scale: 1,
        },
      ],
    })
    setText('')
    setSelected(id)
  }

  const removeSelected = () => {
    if (!selected) return
    set({ items: items.filter((i) => i.id !== selected) })
    setSelected(null)
  }

  const drawMode = tab === 'draw'
  const toBase = () => {
    const p = stageRef.current?.getPointerPosition()
    return p ? [p.x / scale, p.y / scale] : null
  }
  const onDown = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (drawMode) {
      const p = toBase()
      if (!p) return
      drawing.current = true
      set({
        strokes: [...strokes, { id: uid(), color: pen.color, width: pen.width * k, points: [...p, ...p] }],
      })
      return
    }
    // tap on empty space / the strip itself -> deselect
    const t = e.target
    if (t === t.getStage() || t.name() === 'base') setSelected(null)
  }
  const onMove = () => {
    if (!drawing.current) return
    const p = toBase()
    if (!p) return
    const all = useBooth.getState().strokes
    const last = all[all.length - 1]
    set({ strokes: [...all.slice(0, -1), { ...last, points: [...last.points, ...p] }] })
  }
  const onUp = () => (drawing.current = false)

  // Double-tap / double-click a photo on the strip to adjust it.
  const onPhotoDblTap = () => {
    if (drawMode) return
    const p = toBase()
    if (!p) return
    const [x, y] = p
    const slot = layout.slots.find((s) => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h)
    if (slot) openEditor(slot.shot)
  }

  const done = async () => {
    const stage = stageRef.current
    if (!stage) return
    setBusy(true)
    setSelected(null)
    trRef.current?.nodes([])
    await new Promise((r) => requestAnimationFrame(r))
    // Render at full size, then land on the exact layout size (the on-screen stage is rounded to whole pixels).
    const raw = stage.toCanvas({ pixelRatio: layout.width / stageW })
    const canvas = document.createElement('canvas')
    canvas.width = layout.width
    canvas.height = layout.height
    const ctx = canvas.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(raw, 0, 0, layout.width, layout.height)
    const blob = await canvasToBlob(canvas)
    setResult(blob)
    chime()
    setBusy(false)
    go('result')
  }

  const selItem = items.find((i) => i.id === selected)

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-4 px-4 pb-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:pt-2">
      {/* canvas */}
      <section className="relative flex min-h-[55dvh] min-w-0 flex-col lg:min-h-[75dvh]">
        <div ref={wrapRef} className="relative flex-1">
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="overflow-hidden rounded-2xl shadow-[var(--shadow-soft)]"
              style={{ width: stageW, height: stageH, touchAction: 'none' }}
            >
              <Stage
                ref={stageRef}
                width={stageW}
                height={stageH}
                scaleX={scale}
                scaleY={scale}
                onMouseDown={onDown}
                onTouchStart={onDown}
                onMouseMove={onMove}
                onTouchMove={onMove}
                onMouseUp={onUp}
                onTouchEnd={onUp}
                onMouseLeave={onUp}
              >
                <Layer listening>
                  {base && (
                    <KImage
                      name="base"
                      image={base}
                      width={layout.width}
                      height={layout.height}
                      onDblClick={onPhotoDblTap}
                      onDblTap={onPhotoDblTap}
                    />
                  )}
                </Layer>
                <Layer listening={!drawMode}>
                  {strokes.map((s) => (
                    <Line
                      key={s.id}
                      points={s.points}
                      stroke={s.color}
                      strokeWidth={s.width}
                      lineCap="round"
                      lineJoin="round"
                      tension={0.4}
                      listening={false}
                    />
                  ))}
                  {items.map((it) =>
                    it.kind === 'sticker' ? (
                      <StickerNode
                        key={it.id}
                        item={it}
                        draggable={!drawMode}
                        onSelect={() => setSelected(it.id)}
                        onChange={(p) => update(it.id, p)}
                      />
                    ) : (
                      <TextNode
                        key={it.id}
                        item={it}
                        draggable={!drawMode}
                        onSelect={() => setSelected(it.id)}
                        onChange={(p) => update(it.id, p)}
                      />
                    ),
                  )}
                  <Transformer
                    ref={trRef}
                    rotateEnabled
                    keepRatio
                    enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
                    anchorSize={14}
                    anchorCornerRadius={7}
                    anchorStroke="#5A4A6B"
                    anchorFill="#FFAFCC"
                    borderStroke="#5A4A6B"
                    borderDash={[6, 4]}
                    rotateAnchorOffset={28}
                    padding={4}
                    boundBoxFunc={(oldBox, newBox) => (newBox.width < 24 ? oldBox : newBox)}
                  />
                </Layer>
              </Stage>
            </div>
          </div>
        </div>
        {selItem && !drawMode && (
          <div className="mt-3 flex justify-center">
            <button className="btn btn-secondary py-2 text-base" onClick={removeSelected}>
              <Trash2 size={18} /> Remove {selItem.kind === 'text' ? 'text' : 'sticker'}
            </button>
          </div>
        )}
      </section>

      {/* tools */}
      <aside className="card flex min-w-0 flex-col gap-4 p-4 lg:max-h-[80dvh]">
        <div ref={tabsRef} className="no-scrollbar flex gap-1.5 overflow-x-auto" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              data-active={tab === t.id}
              className="chip flex items-center gap-1.5"
              onClick={() => {
                setTab(t.id)
                if (t.id === 'draw') setSelected(null)
              }}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {tab === 'frame' && (
            <div className="flex flex-col gap-4">
              <section>
                <h3 className="mb-2 font-display text-sm font-medium">Themes</h3>
                <ThemePicker layout={layout} value={frameId} onChange={(id) => set({ frameId: id })} />
              </section>
              <h3 className="-mb-2 font-display text-sm font-medium">Colours &amp; patterns</h3>
              <div className="grid grid-cols-6 gap-2 lg:grid-cols-4">
                {FRAMES.filter((f) => f.category === 'basic').map((f) => (
                  <button
                    key={f.id}
                    onClick={() => set({ frameId: f.id })}
                    className="flex flex-col items-center gap-1"
                    aria-pressed={frameId === f.id}
                  >
                    <span
                      className={`block aspect-square w-full rounded-2xl border-4 ${frameId === f.id ? 'border-ink' : 'border-white'}`}
                      style={{ background: f.swatch }}
                    />
                    <span className="text-xs">{f.name}</span>
                  </button>
                ))}
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-display text-sm font-medium">Caption</span>
                <input
                  value={caption}
                  maxLength={40}
                  onChange={(e) => set({ caption: e.target.value })}
                  placeholder="write something cute"
                  className="rounded-2xl border-2 border-lilac bg-white px-4 py-2 font-hand text-xl outline-none focus:border-blush"
                />
              </label>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={showDate}
                  onChange={(e) => set({ showDate: e.target.checked })}
                  className="size-5 accent-[#FFAFCC]"
                />
                <span>Show today’s date</span>
              </label>
            </div>
          )}

          {tab === 'photos' && (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-ink-soft">
                Tap a photo to move, zoom or flip it. You can also double-tap it on the strip.
              </p>
              <div className={`grid gap-2.5 ${layout.shots === 1 ? 'grid-cols-2' : 'grid-cols-3 lg:grid-cols-2'}`}>
                {shots.map(
                  (shot, i) =>
                    shot && (
                      <button
                        key={i}
                        onClick={() => openEditor(i)}
                        className="flex flex-col items-center gap-1 transition active:scale-95"
                        aria-label={`Adjust photo ${i + 1}`}
                      >
                        <span
                          className={`relative block w-full overflow-hidden rounded-xl border-4 ${isDefaultCrop(crops[i]) ? 'border-white' : 'border-blush'} bg-lilac/30 shadow-[var(--shadow-pop)]`}
                          style={{ aspectRatio: shotAspect(layout, i) }}
                        >
                          <ShotThumb
                            shot={shot}
                            filter={filterId}
                            strength={filterStrength}
                            aspect={shotAspect(layout, i)}
                            crop={crops[i]}
                            seed={i + 1}
                          />
                        </span>
                        <span className="text-xs">Photo {i + 1}</span>
                      </button>
                    ),
                )}
              </div>
            </div>
          )}

          {tab === 'filter' && (
            <FilterPicker
              value={filterId}
              strength={filterStrength}
              onChange={(id) => set({ filterId: id, filterStrength: 100 })}
              onStrength={(v) => set({ filterStrength: v })}
              sample={shots[0] ?? null}
            />
          )}

          {tab === 'stickers' && (
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-4">
              {STICKERS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => addSticker(s.id)}
                  className="grid aspect-square place-items-center rounded-2xl bg-white p-1.5 transition hover:scale-105 hover:bg-pink/40 active:scale-95"
                  title={s.name}
                  aria-label={`Add ${s.name} sticker`}
                >
                  <img src={stickerUrl(s)} alt="" className="size-full" draggable={false} />
                </button>
              ))}
            </div>
          )}

          {tab === 'text' && (
            <div className="flex flex-col gap-3">
              <input
                value={text}
                maxLength={30}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addText()}
                placeholder="type here…"
                className="rounded-2xl border-2 border-lilac bg-white px-4 py-2 font-hand text-2xl outline-none focus:border-blush"
              />
              <ColorRow value={textColor} onChange={setTextColor} />
              <button className="btn btn-lilac" onClick={addText} disabled={!text.trim()}>
                <Type size={18} /> Add text
              </button>
              <p className="text-xs text-ink-soft">Drag to move. Use the corners to resize and rotate.</p>
            </div>
          )}

          {tab === 'draw' && (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-ink-soft">Draw right on your strip with your finger or mouse.</p>
              <ColorRow value={pen.color} onChange={(color) => setPen({ ...pen, color })} />
              <label className="flex items-center gap-3">
                <span className="text-sm">Size</span>
                <input
                  type="range"
                  min={4}
                  max={40}
                  value={pen.width}
                  onChange={(e) => setPen({ ...pen, width: Number(e.target.value) })}
                  className="flex-1 accent-[#FFAFCC]"
                />
              </label>
              <div className="flex gap-2">
                <button
                  className="btn btn-secondary flex-1 py-2 text-base"
                  onClick={() => set({ strokes: strokes.slice(0, -1) })}
                  disabled={!strokes.length}
                >
                  <Undo2 size={18} /> Undo
                </button>
                <button
                  className="btn btn-secondary flex-1 py-2 text-base"
                  onClick={() => set({ strokes: [] })}
                  disabled={!strokes.length}
                >
                  <Eraser size={18} /> Clear
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button className="btn btn-secondary" onClick={() => go('booth')} aria-label="Back to camera">
            <ArrowLeft size={20} />
          </button>
          <button className="btn btn-primary flex-1" onClick={done} disabled={busy || !base}>
            <Check size={20} /> {busy ? 'Making it cute…' : 'Done'}
          </button>
        </div>
      </aside>

      <PhotoEditor
        key={editor.key}
        open={editor.open}
        index={editor.index}
        shot={shots[editor.index] ?? null}
        aspect={shotAspect(layout, editor.index)}
        filter={filterId}
        strength={filterStrength}
        crop={crops[editor.index] ?? null}
        onSave={(crop) => {
          const next = Array.from({ length: layout.shots }, (_, i) => crops[i] ?? null)
          next[editor.index] = isDefaultCrop(crop) ? null : crop
          set({ crops: next })
          closeEditor()
        }}
        onClose={closeEditor}
      />
    </div>
  )
}

function ColorRow({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Colour">
      {INKS.map((c) => (
        <button
          key={c}
          role="radio"
          aria-checked={value === c}
          onClick={() => onChange(c)}
          className={`size-9 rounded-full border-4 ${value === c ? 'border-ink' : 'border-white'} shadow-[var(--shadow-pop)]`}
          style={{ background: c }}
          aria-label={c}
        />
      ))}
    </div>
  )
}
