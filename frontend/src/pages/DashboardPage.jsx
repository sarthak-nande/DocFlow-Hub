import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import WorkspaceLayout from '../components/WorkspaceLayout'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  File,
  FileImage,
  FileText,
  RefreshCw,
  Shield,
  Upload,
  User,
} from 'lucide-react'
import { fetchDashboardData } from '../features/documents/documentsSlice'

const REFRESH_INTERVAL = 30_000

const statusStyles = {
  APPROVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 ring-rose-200',
  PENDING_APPROVAL: 'bg-amber-50 text-amber-700 ring-amber-200',
}

const quickActions = [
  {
    to: '/upload',
    icon: Upload,
    label: 'Upload Document',
    description: 'Upload a new PDF, image or DOCX file',
    iconStyle: 'bg-[#fff1e7] text-[#e77825]',
  },
  {
    to: '/documents',
    icon: FileText,
    label: 'View Documents',
    description: 'Browse the read-only organization library',
    iconStyle: 'bg-[#edf5fc] text-[#2674b9]',
  },
  {
    to: '/register-users',
    icon: Shield,
    label: 'Admin Panel',
    description: 'Register organization users and manage access',
    iconStyle: 'bg-[#edf5fc] text-[#2674b9]',
  },
  {
    to: '/profile',
    icon: User,
    label: 'My Profile',
    description: 'View and update your account details',
    iconStyle: 'bg-[#edf5fc] text-[#2674b9]',
  },
]

function formatFileSize(bytes) {
  const size = Number(bytes)
  if (!Number.isFinite(size) || size <= 0) return '—'
  const units = ['Bytes', 'KB', 'MB', 'GB']
  const index = Math.min(Math.floor(Math.log(size) / Math.log(1024)), units.length - 1)
  return `${(size / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`
}

function formatDate(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function getFileIcon(type = '') {
  if (type.toLowerCase().startsWith('image/')) return FileImage
  if (type.toLowerCase().includes('pdf')) return FileText
  return File
}

function getStatusLabel(status = '') {
  if (status === 'PENDING_APPROVAL') return 'Pending'
  return status ? status.charAt(0) + status.slice(1).toLowerCase() : 'Pending'
}

export default function DashboardPage() {
  const dispatch = useDispatch()
  const { username } = useSelector((state) => state.auth || {})
  const {
    dashboardData,
    dashboardLoading,
    dashboardError,
  } = useSelector((state) => state.documents || {})

  useEffect(() => {
    dispatch(fetchDashboardData())
    const intervalId = window.setInterval(() => {
      dispatch(fetchDashboardData())
    }, REFRESH_INTERVAL)
    return () => window.clearInterval(intervalId)
  }, [dispatch])

  const greeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 18) return 'Good afternoon'
    return 'Good evening'
  }

  const stats = [
    { label: 'Total Documents', value: dashboardData?.total, icon: FileText, color: 'text-[#2674b9]', iconBg: 'bg-[#edf5fc]' },
    { label: 'Pending Approval', value: dashboardData?.pending, icon: Clock, color: 'text-amber-700', iconBg: 'bg-amber-50' },
    { label: 'Approved', value: dashboardData?.approved, icon: CheckCircle2, color: 'text-emerald-700', iconBg: 'bg-emerald-50' },
    { label: 'Rejected', value: dashboardData?.rejected, icon: AlertCircle, color: 'text-rose-700', iconBg: 'bg-rose-50' },
  ]

  const lastUpdated = dashboardData?.refreshedAt
    ? new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', second: '2-digit' })
      .format(new Date(dashboardData.refreshedAt))
    : null

  return (
    <WorkspaceLayout title="Dashboard">
      <main className="min-h-[calc(100vh-72px)] bg-[#f7fbff] px-4 py-6 text-slate-900 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl space-y-8">
        <div className="relative overflow-hidden rounded-[26px] border border-[#dbe8f3] bg-gradient-to-r from-[#12365c] to-[#2674b9] shadow-[0_18px_55px_rgba(18,54,92,0.12)]">
          <div className="absolute inset-0 opacity-15" aria-hidden="true">
            <div className="absolute -right-12 -top-20 size-72 rounded-full border-[36px] border-white" />
            <div className="absolute -bottom-36 right-40 size-72 rounded-full border-[28px] border-white" />
          </div>
          <div className="relative flex items-center justify-between p-6 sm:p-8">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-orange-200">{greeting()}</p>
              <h2 className="mb-2 text-3xl font-bold text-white">{username || 'User'} 👋</h2>
              <p className="max-w-md text-sm leading-6 text-white/80">
                Track your organization&apos;s documents and approval activity in real time.
              </p>
            </div>
            <div className="hidden size-20 items-center justify-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm lg:flex">
              <Activity className="size-10 text-white" />
            </div>
          </div>
        </div>

        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#e77825]">Live overview</h3>
              <p className="mt-1 text-xs text-slate-500">
                {lastUpdated ? `Last updated ${lastUpdated} · refreshes every 30 seconds` : 'Waiting for the latest organization data'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dispatch(fetchDashboardData())}
              disabled={dashboardLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-[#cfe0ee] bg-white px-3.5 py-2.5 text-xs font-bold text-[#2674b9] shadow-sm transition hover:border-[#2674b9] hover:bg-[#f2f8fd] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className={`size-3.5 ${dashboardLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {dashboardError && (
            <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {typeof dashboardError === 'string' ? dashboardError : 'Unable to refresh dashboard data.'}
              {dashboardData && ' Showing the last successfully loaded data.'}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {stats.map(({ label, value, icon: Icon, color, iconBg }) => (
              <div key={label} className="rounded-2xl border border-[#dbe8f3] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="mb-4 flex items-start justify-between">
                  <div className={`flex size-11 items-center justify-center rounded-xl ${iconBg}`}>
                    <Icon className={`size-5 ${color}`} />
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                    Live
                  </span>
                </div>
                <p className="text-2xl font-bold text-[#12365c]">
                  {value === undefined ? (dashboardLoading ? '…' : '—') : Number(value).toLocaleString()}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[26px] border border-[#dbe8f3] bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#e77825]">Recent documents</h3>
              <p className="mt-1 text-xs text-slate-500">Latest organization uploads</p>
            </div>
            <Link to="/documents" className="inline-flex items-center gap-1 text-xs font-bold text-[#2674b9] hover:text-[#1e609e]">
              View all <ArrowRight className="size-3.5" />
            </Link>
          </div>

          {!dashboardData && dashboardLoading ? (
            <div className="flex items-center justify-center py-10 text-sm text-slate-500">
              <RefreshCw className="mr-2 size-4 animate-spin" /> Loading recent documents...
            </div>
          ) : dashboardData?.recentDocuments?.length ? (
            <div className="divide-y divide-[#edf2f6]">
              {dashboardData.recentDocuments.map((doc) => {
                const id = doc.id || doc._id
                const FileIcon = getFileIcon(doc.documentType || doc.contentType)
                return (
                  <div key={id} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#edf5fc] text-[#2674b9]">
                      <FileIcon className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#12365c]">
                        {doc.documentName || doc.name || 'Untitled document'}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {doc.uploadBy || doc.uploadedBy || doc.createdBy || 'Unknown uploader'} · {formatFileSize(doc.fileSize)}
                      </p>
                    </div>
                    <div className="hidden shrink-0 text-right sm:block">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${statusStyles[doc.status] || statusStyles.PENDING_APPROVAL}`}>
                        {getStatusLabel(doc.status)}
                      </span>
                      <p className="mt-1 text-[11px] text-slate-400">{formatDate(doc.createdAt || doc.uploadedAt)}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-sm text-slate-500">
              {dashboardError ? 'Recent documents are unavailable.' : 'No documents have been uploaded yet.'}
            </div>
          )}
        </section>

        <section>
          <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-[#e77825]">Quick actions</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {quickActions.map(({ to, icon: Icon, label, description, iconStyle }) => (
              <Link
                key={to}
                to={to}
                className="group flex items-center gap-4 rounded-2xl border border-[#dbe8f3] bg-white p-5 shadow-sm transition hover:border-[#b8d5e9] hover:shadow-md"
              >
                <div className={`flex size-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${iconStyle}`}>
                  <Icon className="size-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[#12365c] transition-colors group-hover:text-[#2674b9]">{label}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{description}</p>
                </div>
                <ArrowRight className="size-4 text-slate-400 transition-all group-hover:translate-x-1 group-hover:text-[#2674b9]" />
              </Link>
            ))}
          </div>
        </section>
      </div>
      </main>
    </WorkspaceLayout>
  )
}
