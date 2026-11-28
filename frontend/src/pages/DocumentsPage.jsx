import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  File,
  FileImage,
  FileText,
  Filter,
  HardDrive,
  Loader2,
  Search,
  UserRound,
  X,
  XCircle,
} from 'lucide-react'
import WorkspaceLayout from '../components/WorkspaceLayout'
import { fetchOrgDocuments } from '../features/documents/documentsSlice'
import { getDocumentPreviewUrl } from '../features/auth/folderSlice'

const PAGE_SIZE = 12

const statusMeta = {
  APPROVED: {
    label: 'Approved',
    icon: CheckCircle2,
    className: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  },
  REJECTED: {
    label: 'Rejected',
    icon: XCircle,
    className: 'bg-rose-50 text-rose-700 ring-rose-200',
  },
  PENDING_APPROVAL: {
    label: 'Pending review',
    icon: Clock3,
    className: 'bg-amber-50 text-amber-700 ring-amber-200',
  },
}

function formatFileSize(bytes) {
  const size = Number(bytes)
  if (!Number.isFinite(size) || size <= 0) return '—'
  const units = ['Bytes', 'KB', 'MB', 'GB']
  const index = Math.min(Math.floor(Math.log(size) / Math.log(1024)), units.length - 1)
  return `${(size / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

function getFileIcon(type = '') {
  if (type.toLowerCase().startsWith('image/')) return FileImage
  if (type.toLowerCase().includes('pdf')) return FileText
  return File
}

function getDocumentType(doc) {
  return doc.documentType || doc.contentType || 'Unknown file type'
}

export default function DocumentsPage() {
  const dispatch = useDispatch()
  const {
    paginatedDocs = [],
    totalPages = 0,
    totalElements = 0,
    orgDocsLoading: loading,
    orgDocsError: error,
  } = useSelector((state) => state.documents || {})

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [page, setPage] = useState(0)
  const [previewDocument, setPreviewDocument] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState(false)
  const previewRequestRef = useRef(0)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(0)
    }, 350)
    return () => clearTimeout(handler)
  }, [search])

  useEffect(() => {
    dispatch(fetchOrgDocuments({
      page,
      size: PAGE_SIZE,
      search: debouncedSearch,
      status: statusFilter,
    }))
  }, [dispatch, page, debouncedSearch, statusFilter])

  const openPreview = async (doc) => {
    const requestId = ++previewRequestRef.current
    setPreviewDocument(doc)
    setPreviewUrl(null)
    setPreviewError(false)
    setPreviewLoading(true)

    try {
      const url = await getDocumentPreviewUrl(
        doc.id || doc._id,
        doc.documentType || doc.contentType || '',
      )
      if (requestId !== previewRequestRef.current) {
        window.URL.revokeObjectURL(url)
        return
      }
      setPreviewUrl(url)
    } catch {
      if (requestId === previewRequestRef.current) setPreviewError(true)
    } finally {
      if (requestId === previewRequestRef.current) setPreviewLoading(false)
    }
  }

  const closePreview = () => {
    previewRequestRef.current += 1
    if (previewUrl) window.URL.revokeObjectURL(previewUrl)
    setPreviewDocument(null)
    setPreviewUrl(null)
    setPreviewLoading(false)
    setPreviewError(false)
  }

  const pageCount = Math.max(totalPages, 1)
  const visibleStart = totalElements === 0 ? 0 : page * PAGE_SIZE + 1
  const visibleEnd = Math.min((page + 1) * PAGE_SIZE, totalElements)
  const previewType = previewDocument ? getDocumentType(previewDocument).toLowerCase() : ''

  return (
    <WorkspaceLayout title="Documents">
      <main className="min-h-[calc(100vh-72px)] bg-[#f7fbff] px-4 py-6 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <header className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#e77825]">Document library</p>
              <h1 className="text-3xl font-bold tracking-tight text-[#12365c]">All documents</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Browse organization documents and their details. This library is view-only; document records cannot be changed here.
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-[#dbe8f3] bg-white px-5 py-3.5 shadow-sm">
              <div className="flex size-10 items-center justify-center rounded-xl bg-[#edf5fc] text-[#2674b9]">
                <FileText className="size-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Documents</p>
                <p className="text-xl font-bold text-[#12365c]">{totalElements}</p>
              </div>
            </div>
          </header>

          <section className="overflow-hidden rounded-[26px] border border-[#dbe8f3] bg-white shadow-[0_18px_55px_rgba(18,54,92,0.08)]">
            <div className="flex flex-col gap-3 border-b border-[#e7eef5] p-5 sm:flex-row sm:items-center">
              <label className="relative min-w-0 flex-1">
                <span className="sr-only">Search documents</span>
                <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  aria-label="Search documents"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by name, ID, or uploader"
                  className="w-full rounded-xl border border-[#dbe8f3] bg-[#f8fbff] py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#2674b9] focus:ring-4 focus:ring-[#e7f2fb]"
                />
              </label>
              <label className="flex shrink-0 items-center gap-2">
                <Filter className="size-4 text-slate-400" />
                <span className="sr-only">Filter by status</span>
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value)
                    setPage(0)
                  }}
                  className="rounded-xl border border-[#dbe8f3] bg-[#f8fbff] px-3 py-3 text-sm font-medium text-slate-600 outline-none focus:border-[#2674b9]"
                >
                  <option value="ALL">All statuses</option>
                  <option value="PENDING_APPROVAL">Pending review</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </label>
            </div>

            {error && (
              <div role="alert" className="mx-5 mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {typeof error === 'string' ? error : error.message || 'Unable to load documents.'}
              </div>
            )}

            {loading ? (
              <div className="flex min-h-72 flex-col items-center justify-center text-[#2674b9]">
                <Loader2 className="size-8 animate-spin" />
                <p className="mt-3 text-sm font-medium text-slate-500">Loading documents...</p>
              </div>
            ) : paginatedDocs.length ? (
              <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-2">
                {paginatedDocs.map((doc) => {
                  const id = doc.id || doc._id
                  const type = getDocumentType(doc)
                  const FileIcon = getFileIcon(type)
                  const status = (doc.status || 'PENDING_APPROVAL').toUpperCase()
                  const meta = statusMeta[status] || statusMeta.PENDING_APPROVAL
                  const StatusIcon = meta.icon
                  const uploadedBy = doc.uploadBy || doc.uploadedBy || doc.createdBy || 'Unknown'
                  const folder = doc.folderName || (doc.folderId ? `Folder ${doc.folderId}` : 'Root folder')

                  return (
                    <article
                      key={id}
                      className="rounded-2xl border border-[#e3edf5] bg-white p-4 transition hover:border-[#c5dced] hover:shadow-[0_10px_28px_rgba(18,54,92,0.07)] sm:p-5"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#edf5fc] text-[#2674b9]">
                          <FileIcon className="size-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h2 className="break-words font-bold text-[#12365c]">
                            {doc.documentName || doc.name || 'Untitled document'}
                          </h2>
                          <p className="mt-1 break-all text-xs text-slate-400">ID: {id || '—'}</p>
                        </div>
                        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${meta.className}`}>
                          <StatusIcon className="size-3.5" />
                          {meta.label}
                        </span>
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-[#edf2f6] pt-4 text-sm">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">File type</p>
                          <p className="mt-1 truncate font-medium text-slate-700" title={type}>{type}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">File size</p>
                          <p className="mt-1 flex items-center gap-1.5 font-medium text-slate-700">
                            <HardDrive className="size-3.5 text-slate-400" />{formatFileSize(doc.fileSize)}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Uploaded by</p>
                          <p className="mt-1 flex items-center gap-1.5 truncate font-medium text-slate-700" title={uploadedBy}>
                            <UserRound className="size-3.5 shrink-0 text-slate-400" />{uploadedBy}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Uploaded</p>
                          <p className="mt-1 flex items-center gap-1.5 font-medium text-slate-700">
                            <CalendarDays className="size-3.5 text-slate-400" />{formatDate(doc.createdAt || doc.uploadedAt)}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Location</p>
                          <p className="mt-1 truncate font-medium text-slate-700" title={folder}>{folder}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Version</p>
                          <p className="mt-1 font-medium text-slate-700">{doc.documentVersion || '—'}</p>
                        </div>
                        {doc.updatedAt && (
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Last updated</p>
                            <p className="mt-1 font-medium text-slate-700">{formatDate(doc.updatedAt)}</p>
                          </div>
                        )}
                        {doc.updatedBy && (
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Updated by</p>
                            <p className="mt-1 truncate font-medium text-slate-700" title={doc.updatedBy}>{doc.updatedBy}</p>
                          </div>
                        )}
                      </div>

                      <div className="mt-5 flex justify-end border-t border-[#edf2f6] pt-4">
                        <button
                          type="button"
                          onClick={() => openPreview(doc)}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#2674b9] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#1e609e] focus:outline-none focus:ring-4 focus:ring-[#e7f2fb]"
                        >
                          <Eye className="size-4" />
                          Preview
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
                <div className="flex size-14 items-center justify-center rounded-2xl bg-[#edf5fc] text-[#2674b9]">
                  <FileText className="size-6" />
                </div>
                <h2 className="mt-4 font-bold text-[#12365c]">No documents found</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {debouncedSearch || statusFilter !== 'ALL'
                    ? 'Try adjusting your search or status filter.'
                    : 'There are no documents available in this organization yet.'}
                </p>
              </div>
            )}

            {!loading && totalElements > 0 && (
              <div className="flex flex-col gap-3 border-t border-[#e7eef5] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500">
                  Showing <strong className="text-slate-700">{visibleStart}–{visibleEnd}</strong> of{' '}
                  <strong className="text-slate-700">{totalElements}</strong> documents
                </p>
                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <button
                    type="button"
                    aria-label="Previous page"
                    onClick={() => setPage((current) => Math.max(0, current - 1))}
                    disabled={page <= 0}
                    className="rounded-lg border border-[#dbe8f3] p-2 text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <span className="px-2 text-sm text-slate-500">
                    Page <strong className="text-slate-700">{page + 1}</strong> of{' '}
                    <strong className="text-slate-700">{pageCount}</strong>
                  </span>
                  <button
                    type="button"
                    aria-label="Next page"
                    onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))}
                    disabled={page >= totalPages - 1}
                    className="rounded-lg border border-[#dbe8f3] p-2 text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {previewDocument && (
        <div
          role="presentation"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#12365c]/60 p-2 backdrop-blur-sm sm:p-4 md:p-8"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePreview()
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="document-preview-title"
            className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 sm:px-6 sm:py-4">
              <div className="min-w-0 pr-4">
                <h2 id="document-preview-title" className="truncate text-base font-bold text-[#12365c] sm:text-lg">
                  {previewDocument.documentName || previewDocument.name || 'Document preview'}
                </h2>
                <p className="truncate text-xs font-medium text-slate-500">{getDocumentType(previewDocument)}</p>
              </div>
              <button
                type="button"
                aria-label="Close document preview"
                onClick={closePreview}
                className="shrink-0 rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="size-5 sm:size-6" />
              </button>
            </div>

            <div className="flex flex-1 items-center justify-center overflow-hidden bg-slate-100">
              {previewLoading ? (
                <div className="flex flex-col items-center text-[#2674b9]">
                  <Loader2 className="size-8 animate-spin" />
                  <p className="mt-3 text-sm font-medium text-slate-500">Loading preview...</p>
                </div>
              ) : previewError ? (
                <p role="alert" className="text-sm text-rose-600">Could not load this document preview.</p>
              ) : previewUrl && previewType.includes('image') ? (
                <img
                  src={previewUrl}
                  alt={previewDocument.documentName || previewDocument.name || 'Document preview'}
                  className="max-h-full max-w-full object-contain p-2 sm:p-4"
                />
              ) : previewUrl && previewType.includes('pdf') ? (
                <iframe
                  src={`${previewUrl}#toolbar=0`}
                  className="h-full w-full border-none"
                  title={previewDocument.documentName || previewDocument.name || 'Document preview'}
                />
              ) : (
                <p className="px-6 text-center text-sm text-slate-500">
                  Preview is available for PDF and image files. This file type can be viewed from the document library details.
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </WorkspaceLayout>
  )
}
