import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import gsap from 'gsap'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  rectSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import MagneticButton from './MagneticButton'
import ProcessingOverlay from './ProcessingOverlay'
import { saveOrganisedPdf, extractSelectedPdf } from '../tools/organisePdf'
import { useAppContext } from '../context/AppContext'

GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  const value = bytes / (1024 * 1024)
  return `${value.toFixed(value >= 10 ? 1 : 2)} MB`
}

function SortablePage({ page, deletePage, toggleSelect }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: page.id })

  return (
    <button
      ref={setNodeRef}
      type="button"
      {...attributes}
      {...listeners}
      onClick={() => toggleSelect(page.id)}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        scale: isDragging ? 1.05 : 1,
        rotate: isDragging ? '3deg' : '0deg',
        zIndex: isDragging ? 999 : 1,
        boxShadow: isDragging ? '0 20px 60px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.08)',
      }}
      className={`group relative overflow-hidden rounded-[1rem] bg-white text-left ${
        page.selected ? 'ring-2 ring-moss' : 'ring-1 ring-charcoal/8'
      }`}
    >
      {page.selected ? (
        <span className="absolute left-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-moss text-xs text-cream">
          ✓
        </span>
      ) : null}
      <span
        className="absolute right-3 top-3 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-clay text-sm text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        onClick={(event) => {
          event.stopPropagation()
          deletePage(page.id)
        }}
      >
        ×
      </span>
      <div className="relative aspect-[1/1.414] overflow-hidden">
        <img src={page.dataUrl} alt={`Page ${page.originalIndex + 1}`} className="h-full w-full object-cover" />
        <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-cream px-3 py-1 font-mono text-[11px] text-charcoal">
          {page.originalIndex + 1}
        </span>
      </div>
    </button>
  )
}

function OrganiseWorkspace() {
  const navigate = useNavigate()
  const { isProcessing, setIsProcessing } = useAppContext()
  const [file, setFile] = useState(null)
  const [fileBytes, setFileBytes] = useState(null)
  const [pages, setPages] = useState([])
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const panelRef = useRef(null)
  const stageOneRef = useRef(null)
  const stageTwoRef = useRef(null)
  const fileInputRef = useRef(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  useEffect(() => {
    const context = gsap.context(() => {
      gsap.fromTo(
        panelRef.current,
        { y: 80, opacity: 0, scale: 0.98 },
        { y: 0, opacity: 1, scale: 1, duration: 1.05, ease: 'power3.out' },
      )
    })
    return () => context.revert()
  }, [])

  const selectedCount = useMemo(() => pages.filter((page) => page.selected).length, [pages])

  const toggleSelect = useCallback((pageId) => {
    setPages((prev) =>
      prev.map((page) => (page.id === pageId ? { ...page, selected: !page.selected } : page)),
    )
  }, [])

  const deletePage = useCallback((pageId) => {
    setPages((prev) => prev.filter((page) => page.id !== pageId))
  }, [])

  const handleFile = useCallback(async (nextFile) => {
    if (!nextFile) return

    try {
      setErrorMessage('')
      setFile(nextFile)
      const ab = await nextFile.arrayBuffer()
      setFileBytes(ab.slice(0))
      setLoading(true)
      const loadingTask = getDocument({ data: ab })
      const pdfDoc = await loadingTask.promise
      const renderedPages = []

      for (let i = 1; i <= pdfDoc.numPages; i += 1) {
        const page = await pdfDoc.getPage(i)
        const viewport = page.getViewport({ scale: 1.5 })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        const ctx = canvas.getContext('2d')
        await page.render({ canvasContext: ctx, viewport }).promise
        renderedPages.push({
          id: `page-${i}-${Date.now()}`,
          originalIndex: i - 1,
          dataUrl: canvas.toDataURL('image/jpeg', 0.8),
          selected: false,
        })
      }

      setPages(renderedPages)
      setLoading(false)
      gsap.to(stageOneRef.current, {
        scale: 0.9,
        filter: 'blur(20px)',
        opacity: 0.5,
        duration: 0.55,
        ease: 'power3.out',
      })
      gsap.fromTo(
        stageTwoRef.current,
        { y: 50, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', delay: 0.15 },
      )
    } catch (error) {
      setLoading(false)
      setErrorMessage(error.message || 'Unable to render page thumbnails.')
    }
  }, [])

  const onDragEnd = ({ active, over }) => {
    if (active.id !== over?.id) {
      setPages((prev) => {
        const oldIndex = prev.findIndex((page) => page.id === active.id)
        const newIndex = prev.findIndex((page) => page.id === over.id)
        return arrayMove(prev, oldIndex, newIndex)
      })
    }
  }

  const handleSave = async () => {
    setIsProcessing(true)
    try {
      const pageOrder = pages.map((page) => page.originalIndex)
      await saveOrganisedPdf(fileBytes, pageOrder)
    } catch (error) {
      setErrorMessage(error.message)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleExtract = async () => {
    setIsProcessing(true)
    try {
      const selectedIndices = pages
        .filter((page) => page.selected)
        .map((page) => page.originalIndex)
      await extractSelectedPdf(fileBytes, selectedIndices)
    } catch (error) {
      setErrorMessage(error.message)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <main className="min-h-screen bg-cream px-4 pb-10 pt-[100px] md:px-8 md:pb-14">
      <div className="mx-auto max-w-6xl">
        <div ref={panelRef} className="relative overflow-hidden rounded-5xl border border-charcoal/8 bg-cream shadow-soft">
          {isProcessing && <ProcessingOverlay />}
          <div className="border-b border-charcoal/8 px-6 py-5 md:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-moss/8 text-moss transition-colors hover:bg-moss/14"
                  onClick={() => navigate('/')}
                >
                  <span aria-hidden="true" className="text-lg">
                    ←
                  </span>
                </button>
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-moss">
                    {pages.length} pages
                  </p>
                  <p className="mt-1 text-sm text-charcoal/55">
                    AllInOnePDF / <span className="text-charcoal">Organise PDF</span>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <MagneticButton
                  variant="secondary"
                  className="rounded-2xl"
                  onClick={() => setPages((prev) => prev.map((page) => ({ ...page, selected: true })))}
                >
                  Select All
                </MagneticButton>
                <MagneticButton
                  variant="secondary"
                  className="rounded-2xl"
                  onClick={() => setPages((prev) => prev.map((page) => ({ ...page, selected: false })))}
                >
                  Deselect All
                </MagneticButton>
              </div>
            </div>
          </div>

          <div className="p-6 md:p-8">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={async (event) => {
                const [nextFile] = Array.from(event.target.files || [])
                await handleFile(nextFile)
              }}
            />

            <div
              ref={stageOneRef}
              className="rounded-5xl border border-dashed border-charcoal/12 bg-charcoal/[0.02] p-6 md:p-8"
              onDragOver={(event) => event.preventDefault()}
              onDrop={async (event) => {
                event.preventDefault()
                const [nextFile] = Array.from(event.dataTransfer.files || [])
                await handleFile(nextFile)
              }}
            >
              <div
                className="flex min-h-[260px] flex-col items-center justify-center rounded-5xl border border-dashed border-charcoal/12 bg-cream px-6 text-center"
                onClick={() => fileInputRef.current?.click()}
              >
                <h1 className="text-4xl font-semibold tracking-[-0.05em] text-charcoal md:text-5xl">
                  Visually <span className="font-serif italic">rearrange</span> every page
                </h1>
                <p className="mt-4 max-w-xl text-sm leading-6 text-charcoal/60 md:text-base">
                  Drop a PDF to generate live thumbnails, reorder pages, select pages to extract,
                  and save a fresh organised document.
                </p>
                <div className="mt-8">
                  <MagneticButton>Choose PDF</MagneticButton>
                </div>
              </div>
            </div>

            <div
              ref={stageTwoRef}
              className={`mt-8 ${pages.length || loading ? 'pointer-events-auto' : 'pointer-events-none opacity-0'}`}
            >
              <div className="rounded-5xl border border-charcoal/8 bg-charcoal/[0.02] p-6 md:p-8">
                <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-charcoal/60">
                  <span>{file?.name || 'organise-workspace.pdf'}</span>
                  <span>{file ? formatBytes(file.size) : 'Unknown size'}</span>
                  <span>{pages.length} pages</span>
                </div>

                {loading ? (
                  <div className="mt-8">
                    <p className="font-mono text-sm text-clay">Rendering pages...</p>
                    <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-5">
                      {Array.from({ length: 8 }).map((_, index) => (
                        <div
                          key={index}
                          className="aspect-[1/1.414] rounded-[1rem] bg-cream opacity-70 animate-pulse"
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                    <SortableContext items={pages.map((page) => page.id)} strategy={rectSortingStrategy}>
                      <div className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-5">
                        {pages.map((page) => (
                          <SortablePage
                            key={page.id}
                            page={page}
                            deletePage={deletePage}
                            toggleSelect={toggleSelect}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                )}

                {errorMessage ? (
                  <p className="mt-6 rounded-[1.25rem] border border-clay/20 bg-clay/5 px-4 py-3 text-sm text-clay">
                    {errorMessage}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <div className="sticky bottom-0 border-t border-charcoal/8 bg-cream/95 px-6 py-5 backdrop-blur-md md:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-charcoal/45">
                {selectedCount} selected
              </div>
              <div className="flex flex-wrap gap-4">
                <MagneticButton
                  variant="secondary"
                  className="rounded-2xl"
                  disabled={selectedCount === 0}
                  onClick={handleExtract}
                >
                  Extract Selected ({selectedCount}) →
                </MagneticButton>
                <MagneticButton
                  disabled={pages.length === 0}
                  onClick={handleSave}
                >
                  Save PDF →
                </MagneticButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

export default OrganiseWorkspace
