import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { EncryptedPDFError, PDFDocument } from 'pdf-lib'
import { saveAs } from 'file-saver'
import gsap from 'gsap'
import {
  closestCenter,
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Eye, EyeOff } from 'lucide-react'
import MagneticButton from './MagneticButton'
import ProcessingOverlay from './ProcessingOverlay'
import { useAppContext } from '../context/AppContext'
import { mergePdf } from '../tools/mergePdf'
import { splitPdf } from '../tools/splitPdf'
import { rotatePdf } from '../tools/rotatePdf'
import { protectPdf } from '../tools/protectPdf'
import { unlockPdf } from '../tools/unlockPdf'
import { addPageNumbers } from '../tools/pageNumbers'
import { pdfToImage } from '../tools/pdfToImage'
import { imageToPdf } from '../tools/imageToPdf'
import { watermarkPdf } from '../tools/watermarkPdf'
import { flattenPdf } from '../tools/flattenPdf'
import { repairPdf } from '../tools/repairPdf'
import { grayscalePdf } from '../tools/grayscalePdf'
import { cropPdf } from '../tools/cropPdf'
import { pdfToWord } from '../tools/pdfToWord'
import { pdfToPpt } from '../tools/pdfToPpt'
import { wordToPdf } from '../tools/wordToPdf'
import { excelToPdf } from '../tools/excelToPdf'
import { pptToPdf } from '../tools/pptToPdf'

const supportedTools = new Set([
  'merge-pdf',
  'split-pdf',
  'rotate-pdf',
  'protect-pdf',
  'unlock-pdf',
  'add-page-numbers',
  'pdf-to-image',
  'image-to-pdf',
  'add-watermark',
  'flatten-pdf',
  'repair-pdf',
  'grayscale-pdf',
  'crop-pdf',
  'pdf-to-word',
  'pdf-to-powerpoint',
  'word-to-pdf',
  'excel-to-pdf',
  'powerpoint-to-pdf',
])

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return 'Unknown size'
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let unitIndex = 0
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex += 1
  }
  return `${value.toFixed(value >= 10 ? 1 : 2)} ${units[unitIndex]}`
}

function baseName(filename) {
  return filename.replace(/\.[^.]+$/u, '')
}

function fileId(file) {
  return `${file.name}-${file.size}-${file.lastModified}`
}

function acceptedInput(slug) {
  switch (slug) {
    case 'image-to-pdf':
      return 'image/png,image/jpeg'
    case 'word-to-pdf':
      return '.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    case 'excel-to-pdf':
      return '.xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    case 'powerpoint-to-pdf':
      return '.ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation'
    default:
      return '.pdf,application/pdf'
  }
}

function filterIncomingFiles(slug, files) {
  switch (slug) {
    case 'image-to-pdf':
      return files.filter(
        (file) => /image\/(png|jpeg)/u.test(file.type) || /\.(png|jpe?g)$/iu.test(file.name),
      )
    case 'word-to-pdf':
      return files.filter((file) => /\.(docx?|DOCX?)$/u.test(file.name))
    case 'excel-to-pdf':
      return files.filter((file) => /\.(xlsx?|XLSX?)$/u.test(file.name))
    case 'powerpoint-to-pdf':
      return files.filter((file) => /\.(pptx?|PPTX?)$/u.test(file.name))
    default:
      return files.filter((file) => /\.pdf$/iu.test(file.name) || file.type === 'application/pdf')
  }
}

async function getPdfPageCount(fileOrBytes) {
  const bytes = fileOrBytes instanceof ArrayBuffer ? fileOrBytes : await fileOrBytes.arrayBuffer()
  const pdfDoc = await PDFDocument.load(bytes)
  return pdfDoc.getPageCount()
}

async function getSheetCount(file) {
  const XLSX = await import('xlsx')
  const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' })
  return workbook.SheetNames.length
}

async function getSlideCount(file) {
  const JSZip = (await import('jszip')).default
  const zip = await JSZip.loadAsync(await file.arrayBuffer())
  return Object.keys(zip.files).filter((path) => /^ppt\/slides\/slide[0-9]+\.xml$/u.test(path)).length
}

async function buildMetadata(slug, files) {
  if (slug === 'merge-pdf' || slug === 'image-to-pdf') {
    const totalBytes = files.reduce((sum, file) => sum + file.size, 0)
    const pages =
      slug === 'merge-pdf'
        ? await files.reduce(async (sumPromise, file) => (await sumPromise) + await getPdfPageCount(file), Promise.resolve(0))
        : files.length

    return {
      name: `${files.length} files selected`,
      size: formatBytes(totalBytes),
      pages: `${pages} pages`,
      details: files.map((file) => ({ id: fileId(file), name: file.name, size: formatBytes(file.size) })),
    }
  }

  const [file] = files

  if (slug === 'excel-to-pdf') {
    const sheetCount = await getSheetCount(file)
    return { name: file.name, size: formatBytes(file.size), pages: `${sheetCount} sheets`, details: [] }
  }

  if (slug === 'powerpoint-to-pdf') {
    const slideCount = await getSlideCount(file)
    return { name: file.name, size: formatBytes(file.size), pages: `${slideCount} slides`, details: [] }
  }

  if (slug === 'word-to-pdf') {
    return { name: file.name, size: formatBytes(file.size), pages: 'Word document', details: [] }
  }

  try {
    const pageCount = await getPdfPageCount(file)
    return {
      name: file.name,
      size: formatBytes(file.size),
      pages: `${pageCount} pages`,
      details: [],
    }
  } catch (error) {
    if (slug === 'repair-pdf') {
      return { name: file.name, size: formatBytes(file.size), pages: 'Unknown pages', details: [] }
    }
    if (error instanceof EncryptedPDFError) {
      return { name: file.name, size: formatBytes(file.size), pages: 'Encrypted PDF', details: [] }
    }
    throw error
  }
}

function getUploadLabel(slug) {
  const labels = {
    'merge-pdf': 'Drop PDFs to merge them into a single document.',
    'split-pdf': 'Drop one PDF and define how to split the page ranges.',
    'rotate-pdf': 'Drop one PDF and rotate all pages or a selected range.',
    'protect-pdf': 'Drop one PDF and protect it with a password and permissions.',
    'unlock-pdf': 'Drop one protected PDF and enter its password.',
    'add-page-numbers': 'Drop one PDF and place clean page numbers anywhere on the page.',
    'pdf-to-image': 'Drop one PDF and export pages as JPG or PNG images.',
    'image-to-pdf': 'Drop multiple PNG or JPG images and arrange their order before export.',
    'add-watermark': 'Drop one PDF and add a text or image watermark to every page.',
    'flatten-pdf': 'Drop one PDF and flatten form fields and annotations into page artwork.',
    'repair-pdf': 'Drop one PDF and attempt a recovery pass with safe parser settings.',
    'grayscale-pdf': 'Drop one PDF and convert every page to grayscale.',
    'crop-pdf': 'Drop one PDF and crop page margins with precise millimeter inputs.',
    'pdf-to-word': 'Drop one PDF and extract its text into a Word document.',
    'pdf-to-powerpoint': 'Drop one PDF and convert each page into a slide.',
    'word-to-pdf': 'Drop a Word document and render it into a PDF.',
    'excel-to-pdf': 'Drop an Excel file and render each sheet into a PDF.',
    'powerpoint-to-pdf': 'Drop a PowerPoint file and render slides into a PDF.',
  }

  return labels[slug] || 'Drop a file to preview the interface shell for this tool.'
}

function FieldLabel({ children }) {
  return (
    <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-charcoal/45">
      {children}
    </label>
  )
}

function ToggleSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex items-center justify-between rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 text-left"
    >
      <span className="text-sm text-charcoal">{label}</span>
      <span className={`relative h-6 w-11 rounded-full transition-colors ${checked ? 'bg-moss' : 'bg-charcoal/10'}`}>
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-cream transition-all ${checked ? 'left-6' : 'left-1'}`}
        />
      </span>
    </button>
  )
}

function SortableImageItem({ file, index }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: fileId(file),
  })

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center justify-between rounded-[1.5rem] border border-charcoal/8 bg-charcoal/[0.02] px-4 py-3 ${
        isDragging ? 'scale-[1.02] shadow-float' : ''
      }`}
    >
      <div>
        <p className="text-sm font-medium text-charcoal">{file.name}</p>
        <p className="mt-1 font-mono text-xs text-charcoal/50">{formatBytes(file.size)}</p>
      </div>
      <span className="font-mono text-xs text-charcoal/35">#{index + 1}</span>
    </div>
  )
}

function ToolWorkspace({ tool }) {
  const { isProcessing, setIsProcessing } = useAppContext()
  const [hasFile, setHasFile] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState([])
  const [fileMeta, setFileMeta] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [watermarkImageFile, setWatermarkImageFile] = useState(null)
  const [showProtectPassword, setShowProtectPassword] = useState(false)
  const [showProtectConfirm, setShowProtectConfirm] = useState(false)
  const [controls, setControls] = useState({
    splitMode: 'ranges',
    rangeText: '1-2',
    rotateAngle: '90',
    rotatePages: 'all',
    protectPassword: '',
    protectConfirmPassword: '',
    unlockPassword: '',
    protectAllowPrinting: true,
    protectAllowCopying: false,
    protectAllowEditing: false,
    pageNumberStart: '1',
    pageNumberPosition: 'bottom-center',
    pageNumberPrefix: '',
    pdfToImageFormat: 'png',
    pdfToImageQuality: '90',
    pdfToImageDpi: '150',
    pdfToImageRange: 'all',
    imageToPdfPageSize: 'A4',
    imageToPdfMargin: '10',
    watermarkMode: 'text',
    watermarkText: 'CONFIDENTIAL',
    watermarkFontSize: '42',
    watermarkOpacity: '0.18',
    watermarkColor: '#1A1A1A',
    watermarkPosition: 'center-diagonal',
    cropTop: '0',
    cropRight: '0',
    cropBottom: '0',
    cropLeft: '0',
    cropApplyToAll: true,
    cropPageNumber: '1',
  })
  const panelRef = useRef(null)
  const stageOneRef = useRef(null)
  const stageTwoRef = useRef(null)
  const fileInputRef = useRef(null)
  const watermarkInputRef = useRef(null)
  const navigate = useNavigate()
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const isInteractiveTool = supportedTools.has(tool.slug)
  const requiresMultipleFiles = tool.slug === 'merge-pdf' || tool.slug === 'image-to-pdf'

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

  const transitionToWorkspace = () => {
    if (hasFile) return
    setHasFile(true)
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
  }

  const handleFilesSelected = async (files) => {
    if (!files.length) return
    try {
      setErrorMessage('')
      setStatusMessage('')
      const nextFiles = requiresMultipleFiles ? files : [files[0]]
      const metadata = await buildMetadata(tool.slug, nextFiles)
      setUploadedFiles(nextFiles)
      setFileMeta(metadata)
      if (tool.slug !== 'add-watermark') {
        setWatermarkImageFile(null)
      }
      transitionToWorkspace()
    } catch (error) {
      setErrorMessage(error.message || 'Unable to read that file.')
    }
  }

  const handleDrop = async (event) => {
    event.preventDefault()
    const files = filterIncomingFiles(tool.slug, Array.from(event.dataTransfer.files || []))
    await handleFilesSelected(files)
  }

  const handleProcess = async () => {
    setErrorMessage('')
    setStatusMessage('')

    try {
      if (!uploadedFiles.length) {
        throw new Error('Upload a file before processing.')
      }

      const primaryFile = uploadedFiles[0]
      const primaryBytes = await primaryFile.arrayBuffer()

      if (tool.slug === 'protect-pdf' && controls.protectPassword !== controls.protectConfirmPassword) {
        throw new Error('Passwords do not match.')
      }

      setIsProcessing(true)

      let result

      switch (tool.slug) {
        case 'merge-pdf':
          result = await mergePdf({ files: uploadedFiles })
          break
        case 'split-pdf':
          result = await splitPdf({ file: primaryFile, mode: controls.splitMode, rangeText: controls.rangeText })
          break
        case 'rotate-pdf':
          result = await rotatePdf({ file: primaryFile, angle: controls.rotateAngle, pageText: controls.rotatePages })
          break
        case 'protect-pdf': {
          const fileBytes = primaryBytes.slice(0)
          const passwordValue = String(controls.protectPassword)
          console.log('protect-pdf passwordValue:', passwordValue)
          await protectPdf(fileBytes, passwordValue)
          setStatusMessage('PDF protected successfully')
          break
        }
        case 'unlock-pdf':
          result = await unlockPdf({ file: primaryFile, password: controls.unlockPassword })
          break
        case 'add-page-numbers':
          result = await addPageNumbers({
            file: primaryFile,
            startNumber: controls.pageNumberStart,
            position: controls.pageNumberPosition,
            prefix: controls.pageNumberPrefix,
          })
          break
        case 'pdf-to-image':
          result = await pdfToImage({
            file: primaryFile,
            format: controls.pdfToImageFormat,
            quality: controls.pdfToImageQuality,
            dpi: controls.pdfToImageDpi,
            rangeText: controls.pdfToImageRange,
          })
          break
        case 'image-to-pdf':
          result = await imageToPdf({
            files: uploadedFiles,
            pageSize: controls.imageToPdfPageSize,
            margin: controls.imageToPdfMargin,
          })
          break
        case 'add-watermark':
          result = await watermarkPdf({
            file: primaryFile,
            mode: controls.watermarkMode,
            text: controls.watermarkText,
            fontSize: controls.watermarkFontSize,
            opacity: controls.watermarkOpacity,
            color: controls.watermarkColor,
            position: controls.watermarkPosition,
            imageFile: watermarkImageFile,
          })
          break
        case 'flatten-pdf':
          result = await flattenPdf({ file: primaryFile })
          break
        case 'repair-pdf':
          result = await repairPdf({ file: primaryFile })
          break
        case 'grayscale-pdf':
          await grayscalePdf(primaryBytes)
          setStatusMessage('Download started: grayscale.pdf')
          break
        case 'crop-pdf':
          await cropPdf(
            primaryBytes,
            {
              top: Number(controls.cropTop),
              right: Number(controls.cropRight),
              bottom: Number(controls.cropBottom),
              left: Number(controls.cropLeft),
            },
            controls.cropApplyToAll,
            Math.max(Number(controls.cropPageNumber) - 1, 0),
          )
          setStatusMessage('Download started: cropped.pdf')
          break
        case 'pdf-to-word':
          await pdfToWord(primaryBytes, primaryFile.name)
          setStatusMessage(`Download started: ${baseName(primaryFile.name)}.docx`)
          break
        case 'pdf-to-powerpoint':
          await pdfToPpt(primaryBytes, primaryFile.name)
          setStatusMessage(`Download started: ${baseName(primaryFile.name)}.pptx`)
          break
        case 'word-to-pdf':
          await wordToPdf(primaryBytes, primaryFile.name)
          setStatusMessage(`Download started: ${baseName(primaryFile.name)}.pdf`)
          break
        case 'excel-to-pdf':
          await excelToPdf(primaryBytes, primaryFile.name)
          setStatusMessage(`Download started: ${baseName(primaryFile.name)}.pdf`)
          break
        case 'powerpoint-to-pdf':
          await pptToPdf(primaryBytes, primaryFile.name)
          setStatusMessage(`Download started: ${baseName(primaryFile.name)}.pdf`)
          break
        default:
          throw new Error('This tool is not ready yet.')
      }

      if (result?.bytes) {
        saveAs(new Blob([result.bytes], { type: result.mimeType }), result.filename)
        setStatusMessage(result.message || `Download started: ${result.filename}`)
      }
    } catch (error) {
      setErrorMessage(error.message || 'Something went wrong while processing the file.')
    } finally {
      setIsProcessing(false)
    }
  }

  const canProcess = useMemo(() => {
    if (!uploadedFiles.length) return false
    if (tool.slug === 'merge-pdf') return uploadedFiles.length >= 2
    if (tool.slug === 'add-watermark' && controls.watermarkMode === 'image') return !!watermarkImageFile
    return true
  }, [controls.watermarkMode, tool.slug, uploadedFiles.length, watermarkImageFile])

  const onImageOrderChange = ({ active, over }) => {
    if (!over || active.id === over.id) return
    setUploadedFiles((current) => {
      const oldIndex = current.findIndex((file) => fileId(file) === active.id)
      const newIndex = current.findIndex((file) => fileId(file) === over.id)
      return arrayMove(current, oldIndex, newIndex)
    })
  }

  const renderProtectFields = () => (
    <div className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
          <FieldLabel>Password</FieldLabel>
          <div className="flex items-center rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3">
            <input
              type={showProtectPassword ? 'text' : 'password'}
              value={controls.protectPassword}
              onChange={(event) => setControls((current) => ({ ...current, protectPassword: event.target.value }))}
              className="w-full bg-transparent text-sm text-charcoal outline-none"
              placeholder="Enter password"
            />
            <button type="button" className="text-moss" onClick={() => setShowProtectPassword((value) => !value)}>
              {showProtectPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
          <FieldLabel>Confirm password</FieldLabel>
          <div className="flex items-center rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3">
            <input
              type={showProtectConfirm ? 'text' : 'password'}
              value={controls.protectConfirmPassword}
              onChange={(event) =>
                setControls((current) => ({ ...current, protectConfirmPassword: event.target.value }))
              }
              className="w-full bg-transparent text-sm text-charcoal outline-none"
              placeholder="Confirm password"
            />
            <button type="button" className="text-moss" onClick={() => setShowProtectConfirm((value) => !value)}>
              {showProtectConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <ToggleSwitch
          checked={controls.protectAllowPrinting}
          onChange={(value) => setControls((current) => ({ ...current, protectAllowPrinting: value }))}
          label="Allow Printing"
        />
        <ToggleSwitch
          checked={controls.protectAllowCopying}
          onChange={(value) => setControls((current) => ({ ...current, protectAllowCopying: value }))}
          label="Allow Copying"
        />
        <ToggleSwitch
          checked={controls.protectAllowEditing}
          onChange={(value) => setControls((current) => ({ ...current, protectAllowEditing: value }))}
          label="Allow Editing"
        />
      </div>
    </div>
  )

  const renderControls = () => {
    switch (tool.slug) {
      case 'merge-pdf':
        return (
          <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-charcoal/45">Merge queue</p>
            <div className="mt-4 space-y-3">
              {fileMeta?.details?.map((entry, index) => (
                <div key={entry.id} className="flex items-center justify-between rounded-[1.5rem] border border-charcoal/8 bg-charcoal/[0.02] px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-charcoal">{entry.name}</p>
                    <p className="mt-1 font-mono text-xs text-charcoal/50">{entry.size}</p>
                  </div>
                  <span className="font-mono text-xs text-charcoal/35">#{index + 1}</span>
                </div>
              ))}
            </div>
          </div>
        )
      case 'split-pdf':
        return (
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
              <FieldLabel>Split mode</FieldLabel>
              <select
                value={controls.splitMode}
                onChange={(event) => setControls((current) => ({ ...current, splitMode: event.target.value }))}
                className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 text-sm text-charcoal outline-none"
              >
                <option value="ranges">Page ranges</option>
                <option value="all-pages">Every page separately</option>
              </select>
            </div>
            <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
              <FieldLabel>Ranges</FieldLabel>
              <input
                value={controls.rangeText}
                onChange={(event) => setControls((current) => ({ ...current, rangeText: event.target.value }))}
                disabled={controls.splitMode === 'all-pages'}
                className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 text-sm text-charcoal outline-none disabled:opacity-40"
                placeholder="1-3, 4-6"
              />
            </div>
          </div>
        )
      case 'rotate-pdf':
        return (
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
              <FieldLabel>Rotation</FieldLabel>
              <select
                value={controls.rotateAngle}
                onChange={(event) => setControls((current) => ({ ...current, rotateAngle: event.target.value }))}
                className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 text-sm text-charcoal outline-none"
              >
                <option value="90">90 degrees clockwise</option>
                <option value="180">180 degrees</option>
                <option value="270">270 degrees clockwise</option>
              </select>
            </div>
            <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
              <FieldLabel>Pages</FieldLabel>
              <input
                value={controls.rotatePages}
                onChange={(event) => setControls((current) => ({ ...current, rotatePages: event.target.value }))}
                className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 text-sm text-charcoal outline-none"
                placeholder="all or 1,3,5"
              />
            </div>
          </div>
        )
      case 'protect-pdf':
        return renderProtectFields()
      case 'unlock-pdf':
        return (
          <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
            <FieldLabel>Password</FieldLabel>
            <input
              type="password"
              value={controls.unlockPassword}
              onChange={(event) => setControls((current) => ({ ...current, unlockPassword: event.target.value }))}
              className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 text-sm text-charcoal outline-none"
              placeholder="Enter document password"
            />
          </div>
        )
      case 'add-page-numbers':
        return (
          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
              <FieldLabel>Start number</FieldLabel>
              <input
                type="number"
                min="1"
                value={controls.pageNumberStart}
                onChange={(event) => setControls((current) => ({ ...current, pageNumberStart: event.target.value }))}
                className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 text-sm text-charcoal outline-none"
              />
            </div>
            <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
              <FieldLabel>Position</FieldLabel>
              <select
                value={controls.pageNumberPosition}
                onChange={(event) =>
                  setControls((current) => ({ ...current, pageNumberPosition: event.target.value }))
                }
                className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 text-sm text-charcoal outline-none"
              >
                <option value="bottom-left">Bottom left</option>
                <option value="bottom-center">Bottom center</option>
                <option value="bottom-right">Bottom right</option>
                <option value="top-left">Top left</option>
                <option value="top-center">Top center</option>
                <option value="top-right">Top right</option>
              </select>
            </div>
            <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
              <FieldLabel>Prefix</FieldLabel>
              <input
                value={controls.pageNumberPrefix}
                onChange={(event) => setControls((current) => ({ ...current, pageNumberPrefix: event.target.value }))}
                className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 text-sm text-charcoal outline-none"
                placeholder="Page "
              />
            </div>
          </div>
        )
      case 'pdf-to-image':
        return (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
              <FieldLabel>Format</FieldLabel>
              <div className="grid grid-cols-2 gap-2 rounded-[1rem] bg-charcoal/[0.03] p-1">
                {['png', 'jpg'].map((format) => (
                  <button
                    key={format}
                    type="button"
                    onClick={() => setControls((current) => ({ ...current, pdfToImageFormat: format }))}
                    className={`rounded-[0.9rem] px-3 py-2 text-sm font-medium uppercase ${
                      controls.pdfToImageFormat === format ? 'bg-moss text-cream' : 'text-charcoal/65'
                    }`}
                  >
                    {format}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
              <FieldLabel>Quality</FieldLabel>
              <input
                type="range"
                min="60"
                max="100"
                value={controls.pdfToImageQuality}
                onChange={(event) => setControls((current) => ({ ...current, pdfToImageQuality: event.target.value }))}
                disabled={controls.pdfToImageFormat !== 'jpg'}
                className="w-full accent-moss disabled:opacity-40"
              />
              <p className="mt-2 font-mono text-xs text-charcoal/50">{controls.pdfToImageQuality}%</p>
            </div>
            <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
              <FieldLabel>DPI</FieldLabel>
              <select
                value={controls.pdfToImageDpi}
                onChange={(event) => setControls((current) => ({ ...current, pdfToImageDpi: event.target.value }))}
                className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 text-sm text-charcoal outline-none"
              >
                <option value="72">72 DPI</option>
                <option value="150">150 DPI</option>
                <option value="300">300 DPI</option>
              </select>
            </div>
            <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
              <FieldLabel>Pages</FieldLabel>
              <input
                value={controls.pdfToImageRange}
                onChange={(event) => setControls((current) => ({ ...current, pdfToImageRange: event.target.value }))}
                className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 text-sm text-charcoal outline-none"
                placeholder="all or 1-3,5"
              />
            </div>
          </div>
        )
      case 'image-to-pdf':
        return (
          <div className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
                <FieldLabel>Page size</FieldLabel>
                <select
                  value={controls.imageToPdfPageSize}
                  onChange={(event) =>
                    setControls((current) => ({ ...current, imageToPdfPageSize: event.target.value }))
                  }
                  className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 text-sm text-charcoal outline-none"
                >
                  <option value="A4">A4</option>
                  <option value="Letter">Letter</option>
                  <option value="fit">Fit to image</option>
                </select>
              </div>
              <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
                <FieldLabel>Margin</FieldLabel>
                <input
                  type="range"
                  min="0"
                  max="25"
                  value={controls.imageToPdfMargin}
                  onChange={(event) =>
                    setControls((current) => ({ ...current, imageToPdfMargin: event.target.value }))
                  }
                  className="w-full accent-moss"
                />
                <p className="mt-2 font-mono text-xs text-charcoal/50">{controls.imageToPdfMargin} mm</p>
              </div>
            </div>
            <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-charcoal/45">Page order</p>
              <div className="mt-4">
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onImageOrderChange}>
                  <SortableContext items={uploadedFiles.map((file) => fileId(file))} strategy={rectSortingStrategy}>
                    <div className="space-y-3">
                      {uploadedFiles.map((file, index) => (
                        <SortableImageItem key={fileId(file)} file={file} index={index} />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              </div>
            </div>
          </div>
        )
      case 'add-watermark':
        return (
          <div className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
              <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
                <FieldLabel>Mode</FieldLabel>
                <div className="grid grid-cols-2 gap-2 rounded-[1rem] bg-charcoal/[0.03] p-1">
                  {['text', 'image'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setControls((current) => ({ ...current, watermarkMode: mode }))}
                      className={`rounded-[0.9rem] px-3 py-2 text-sm font-medium capitalize ${
                        controls.watermarkMode === mode ? 'bg-moss text-cream' : 'text-charcoal/65'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
                <FieldLabel>Opacity</FieldLabel>
                <input
                  type="range"
                  min="0.05"
                  max="1"
                  step="0.05"
                  value={controls.watermarkOpacity}
                  onChange={(event) => setControls((current) => ({ ...current, watermarkOpacity: event.target.value }))}
                  className="w-full accent-moss"
                />
                <p className="mt-2 font-mono text-xs text-charcoal/50">
                  {Math.round(Number(controls.watermarkOpacity) * 100)}%
                </p>
              </div>
              <div className="rounded-4xl border border-charcoal/8 bg-cream p-5 md:col-span-2">
                <FieldLabel>Position</FieldLabel>
                <select
                  value={controls.watermarkPosition}
                  onChange={(event) =>
                    setControls((current) => ({ ...current, watermarkPosition: event.target.value }))
                  }
                  className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 text-sm text-charcoal outline-none"
                >
                  <option value="center-diagonal">Center diagonal</option>
                  <option value="top-left">Top left</option>
                  <option value="top-right">Top right</option>
                  <option value="bottom-left">Bottom left</option>
                  <option value="bottom-right">Bottom right</option>
                </select>
              </div>
              {controls.watermarkMode === 'text' ? (
                <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
                  <FieldLabel>Color</FieldLabel>
                  <input
                    type="color"
                    value={controls.watermarkColor}
                    onChange={(event) => setControls((current) => ({ ...current, watermarkColor: event.target.value }))}
                    className="h-11 w-full rounded-[1rem] border border-charcoal/10 bg-cream p-1"
                  />
                </div>
              ) : (
                <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
                  <FieldLabel>Watermark image</FieldLabel>
                  <button
                    type="button"
                    onClick={() => watermarkInputRef.current?.click()}
                    className="w-full rounded-[1rem] border border-charcoal/10 px-4 py-3 text-left text-sm text-charcoal/70"
                  >
                    {watermarkImageFile ? watermarkImageFile.name : 'Choose PNG or JPG'}
                  </button>
                </div>
              )}
            </div>
            {controls.watermarkMode === 'text' ? (
              <div className="grid gap-5 md:grid-cols-2">
                <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
                  <FieldLabel>Text</FieldLabel>
                  <input
                    value={controls.watermarkText}
                    onChange={(event) => setControls((current) => ({ ...current, watermarkText: event.target.value }))}
                    className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 text-sm text-charcoal outline-none"
                    placeholder="CONFIDENTIAL"
                  />
                </div>
                <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
                  <FieldLabel>Font size</FieldLabel>
                  <input
                    type="range"
                    min="16"
                    max="96"
                    value={controls.watermarkFontSize}
                    onChange={(event) =>
                      setControls((current) => ({ ...current, watermarkFontSize: event.target.value }))
                    }
                    className="w-full accent-moss"
                  />
                  <p className="mt-2 font-mono text-xs text-charcoal/50">{controls.watermarkFontSize} pt</p>
                </div>
              </div>
            ) : null}
          </div>
        )
      case 'flatten-pdf':
      case 'repair-pdf':
      case 'grayscale-pdf':
        return (
          <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
            <p className="text-sm leading-6 text-charcoal/60">
              {tool.slug === 'flatten-pdf'
                ? 'This workspace rasterizes each page and rebuilds a fresh PDF to flatten fields and annotations.'
                : tool.slug === 'repair-pdf'
                  ? 'A safe parser pass attempts to recover readable pages and resave the document.'
                  : 'This conversion rebuilds the PDF from grayscale-rendered page images.'}
            </p>
          </div>
        )
      case 'crop-pdf':
        return (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div />
              <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
                <FieldLabel>Top (mm)</FieldLabel>
                <input
                  type="number"
                  value={controls.cropTop}
                  onChange={(event) => setControls((current) => ({ ...current, cropTop: event.target.value }))}
                  className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 font-mono text-sm text-charcoal outline-none"
                />
              </div>
              <div />
              <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
                <FieldLabel>Left (mm)</FieldLabel>
                <input
                  type="number"
                  value={controls.cropLeft}
                  onChange={(event) => setControls((current) => ({ ...current, cropLeft: event.target.value }))}
                  className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 font-mono text-sm text-charcoal outline-none"
                />
              </div>
              <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
                <FieldLabel>Right (mm)</FieldLabel>
                <input
                  type="number"
                  value={controls.cropRight}
                  onChange={(event) => setControls((current) => ({ ...current, cropRight: event.target.value }))}
                  className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 font-mono text-sm text-charcoal outline-none"
                />
              </div>
              <div className="rounded-4xl border border-charcoal/8 bg-cream p-5 sm:col-start-2">
                <FieldLabel>Bottom (mm)</FieldLabel>
                <input
                  type="number"
                  value={controls.cropBottom}
                  onChange={(event) => setControls((current) => ({ ...current, cropBottom: event.target.value }))}
                  className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 font-mono text-sm text-charcoal outline-none"
                />
              </div>
            </div>
            <div className="space-y-3">
              <ToggleSwitch
                checked={controls.cropApplyToAll}
                onChange={(value) => setControls((current) => ({ ...current, cropApplyToAll: value }))}
                label="Apply to all pages"
              />
              {!controls.cropApplyToAll ? (
                <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
                  <FieldLabel>Page number</FieldLabel>
                  <input
                    type="number"
                    min="1"
                    value={controls.cropPageNumber}
                    onChange={(event) =>
                      setControls((current) => ({ ...current, cropPageNumber: event.target.value }))
                    }
                    className="w-full rounded-[1rem] border border-charcoal/10 bg-cream px-4 py-3 font-mono text-sm text-charcoal outline-none"
                  />
                </div>
              ) : null}
            </div>
          </div>
        )
      case 'pdf-to-word':
        return (
          <div className="space-y-5">
            <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
              <p className="text-sm leading-6 text-charcoal/60">Text extraction only — complex layouts and images may not transfer perfectly</p>
            </div>
          </div>
        )
      case 'pdf-to-powerpoint':
        return (
          <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
            <p className="text-sm leading-6 text-charcoal/60">Each PDF page becomes one slide</p>
          </div>
        )
      case 'word-to-pdf':
        return (
          <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
            <p className="text-sm leading-6 text-clay">Basic formatting is preserved. Complex layouts may vary</p>
          </div>
        )
      case 'excel-to-pdf':
        return (
          <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
            <p className="text-sm leading-6 text-charcoal/60">Each sheet is rendered into the PDF as its own page.</p>
          </div>
        )
      case 'powerpoint-to-pdf':
        return (
          <div className="rounded-4xl border border-charcoal/8 bg-cream p-5">
            <p className="text-sm leading-6 text-clay">Text content is preserved. Images and complex formatting may not transfer</p>
          </div>
        )
      default:
        return (
          <div className="logic-placeholder flex min-h-[220px] items-center justify-center rounded-5xl border border-dashed border-clay/20 bg-cream/70 px-6">
            <span className="font-mono text-base text-clay/40">// {tool.name} - logic pending</span>
          </div>
        )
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
                  <span aria-hidden="true" className="text-lg">←</span>
                </button>
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-charcoal/45">Workspace</p>
                  <p className="mt-1 text-sm text-charcoal/55">
                    AllInOnePDF / <span className="text-charcoal">{tool.name}</span>
                  </p>
                </div>
              </div>
              <Link to="/" className="text-sm text-charcoal/55 transition-colors hover:text-charcoal">
                Back to tools
              </Link>
            </div>
          </div>

          <div className="p-6 md:p-8">
            <input
              ref={fileInputRef}
              type="file"
              multiple={requiresMultipleFiles}
              accept={acceptedInput(tool.slug)}
              className="hidden"
              onChange={async (event) => {
                const files = filterIncomingFiles(tool.slug, Array.from(event.target.files || []))
                await handleFilesSelected(files)
              }}
            />
            <input
              ref={watermarkInputRef}
              type="file"
              accept="image/png,image/jpeg"
              className="hidden"
              onChange={(event) => {
                const [nextFile] = Array.from(event.target.files || [])
                if (nextFile) setWatermarkImageFile(nextFile)
              }}
            />

            <div
              ref={stageOneRef}
              className="rounded-5xl border border-dashed border-charcoal/12 bg-charcoal/[0.02] p-6 transition-all duration-500 ease-flourish md:p-8"
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
            >
              <div
                className="flex min-h-[300px] flex-col items-center justify-center rounded-5xl border border-dashed border-charcoal/12 bg-cream px-6 text-center"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="inline-flex rounded-full border border-charcoal/10 bg-charcoal/[0.03] p-4">
                  <svg width="46" height="46" viewBox="0 0 46 46" fill="none" className="text-charcoal">
                    <rect x="6" y="6" width="34" height="34" rx="13" stroke="currentColor" strokeOpacity="0.18" />
                    <path d="M23 30V16M23 16l-5 5M23 16l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M16 33h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
                <h1 className="mt-8 text-4xl font-semibold tracking-[-0.05em] text-charcoal md:text-5xl">
                  Prepare your <span className="font-serif italic">{tool.name}</span> workspace
                </h1>
                <p className="mt-4 max-w-xl text-sm leading-6 text-charcoal/60 md:text-base">
                  {isInteractiveTool ? getUploadLabel(tool.slug) : 'Drop a file to preview the interface shell for this tool. The actual processing engine lands next.'}
                </p>
                <div className="mt-8">
                  <MagneticButton>{requiresMultipleFiles ? 'Choose Files' : 'Choose File'}</MagneticButton>
                </div>
              </div>
            </div>

            <div ref={stageTwoRef} className={`mt-8 ${hasFile ? 'pointer-events-auto' : 'pointer-events-none opacity-0'}`}>
              <div className="rounded-5xl border border-charcoal/8 bg-charcoal/[0.02] p-6 md:p-8">
                <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-charcoal/60">
                  <span>{fileMeta?.name || `${baseName(tool.name)}.pdf`}</span>
                  <span>{fileMeta?.size || 'Unknown size'}</span>
                  <span>{fileMeta?.pages || 'Unknown pages'}</span>
                </div>

                <div className="mt-8">{isInteractiveTool ? renderControls() : null}</div>

                {errorMessage ? (
                  <p className="mt-6 rounded-[1.25rem] border border-clay/20 bg-clay/5 px-4 py-3 text-sm text-clay">
                    {errorMessage}
                  </p>
                ) : null}

                {statusMessage ? (
                  <p className="mt-6 rounded-[1.25rem] border border-moss/20 bg-moss/5 px-4 py-3 text-sm text-moss">
                    {statusMessage}
                  </p>
                ) : null}

                <div className="mt-8 flex flex-wrap gap-4">
                  <MagneticButton disabled={!canProcess || isProcessing} className="min-w-[188px]" onClick={handleProcess}>
                    {tool.slug === 'protect-pdf'
                      ? 'Protect PDF →'
                      : tool.slug === 'grayscale-pdf'
                        ? 'Convert to Grayscale →'
                        : tool.slug === 'crop-pdf'
                          ? 'Crop PDF →'
                          : tool.slug === 'pdf-to-word'
                            ? 'Convert to Word →'
                            : tool.slug === 'pdf-to-powerpoint'
                              ? 'Convert to PowerPoint →'
                              : tool.slug === 'word-to-pdf' || tool.slug === 'excel-to-pdf' || tool.slug === 'powerpoint-to-pdf'
                                ? 'Convert to PDF →'
                                : 'Process PDF →'}
                  </MagneticButton>
                  <MagneticButton variant="secondary" className="rounded-2xl" onClick={() => fileInputRef.current?.click()}>
                    Replace file
                  </MagneticButton>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

export default ToolWorkspace
