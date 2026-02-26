'use client'

import React, { useState, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  HiOutlineServerStack,
  HiOutlinePlayCircle,
  HiOutlineXCircle,
  HiOutlineCheckCircle,
  HiOutlineChevronDown,
  HiOutlineChevronUp,
  HiOutlineMagnifyingGlass,
  HiOutlineBellAlert,
  HiOutlineCog6Tooth,
  HiOutlineChartBarSquare,
  HiOutlinePlusCircle,
  HiOutlinePencilSquare,
  HiOutlineTrash,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineUser,
  HiOutlineArrowPath,
  HiOutlineExclamationTriangle,
  HiOutlineInformationCircle,
  HiOutlineClock,
  HiOutlineCommandLine,
  HiOutlineCircleStack,
  HiOutlineShieldCheck,
  HiOutlineEnvelope,
  HiOutlineGlobeAlt,
  HiOutlineFunnel,
  HiOutlineEye,
  HiOutlineBolt,
} from 'react-icons/hi2'
import { TbSnowflake, TbBrandSnowflake } from 'react-icons/tb'

// ── Agent IDs ──────────────────────────────────────────────────────────────
const AGENT_IDS = {
  JOB_CONFIG: '699fdbede1d115fae6185419',
  EXECUTION_ANALYSIS: '699fdbedaa3c827171864955',
  NOTIFICATION_COMPOSER: '699fdbed3d3c6a57cbda06f6',
} as const

const AGENTS = [
  { id: AGENT_IDS.JOB_CONFIG, name: 'Job Configuration Agent', purpose: 'Validates job configs, checks schedules, and verifies Snowflake connections' },
  { id: AGENT_IDS.EXECUTION_ANALYSIS, name: 'Execution Analysis Agent', purpose: 'Diagnoses failed/slow jobs, identifies root causes, and recommends fixes' },
  { id: AGENT_IDS.NOTIFICATION_COMPOSER, name: 'Notification Composer Agent', purpose: 'Validates alert rules and generates notification templates' },
]

// ── TypeScript Interfaces ──────────────────────────────────────────────────
interface ValidationCheck {
  check_name: string
  status: string
  message: string
  suggestion: string
}

interface JobConfigResult {
  validation_summary: string
  overall_status: string
  checks: ValidationCheck[]
  next_run_times: string[]
  warnings: string[]
}

interface DetailedFinding {
  finding: string
  evidence: string
  impact: string
}

interface Recommendation {
  action: string
  priority: string
  effort: string
}

interface ExecutionAnalysisResult {
  diagnostic_summary: string
  severity: string
  root_cause: string
  category: string
  detailed_findings: DetailedFinding[]
  recommendations: Recommendation[]
  downstream_impact: string
}

interface AlertTemplate {
  subject: string
  body: string
  priority: string
}

interface NotificationResult {
  rule_validation: string
  validation_details: string
  alert_template: AlertTemplate
  placeholders_used: string[]
  rule_summary: string
}

interface MockJob {
  id: string
  name: string
  status: 'success' | 'failed' | 'running' | 'pending'
  lastRun: string
  duration: string
  nextRun: string
  warehouse: string
  database: string
  schema: string
  sqlQuery: string
  errorLogs: string
  runHistory: Array<{ time: string; status: 'success' | 'failed' }>
}

interface AlertRule {
  id: string
  conditionType: string
  conditionName: string
  targetJobs: string[]
  channelType: string
  channelDestination: string
  threshold: string
  active: boolean
}

// ── Mock Data ──────────────────────────────────────────────────────────────
const MOCK_JOBS: MockJob[] = [
  {
    id: 'j1',
    name: 'Daily Sales ETL',
    status: 'success',
    lastRun: '2026-02-26T06:00:00Z',
    duration: '2m 34s',
    nextRun: '2026-02-27T06:00:00Z',
    warehouse: 'COMPUTE_WH',
    database: 'ANALYTICS_DB',
    schema: 'SALES',
    sqlQuery: 'CALL sp_daily_sales_etl();',
    errorLogs: '',
    runHistory: [
      { time: '2026-02-26T06:00:00Z', status: 'success' },
      { time: '2026-02-25T06:00:00Z', status: 'success' },
      { time: '2026-02-24T06:00:00Z', status: 'failed' },
      { time: '2026-02-23T06:00:00Z', status: 'success' },
      { time: '2026-02-22T06:00:00Z', status: 'success' },
    ],
  },
  {
    id: 'j2',
    name: 'Hourly Inventory Sync',
    status: 'running',
    lastRun: '2026-02-26T14:00:00Z',
    duration: '1m 12s',
    nextRun: '2026-02-26T15:00:00Z',
    warehouse: 'ETL_WH',
    database: 'INVENTORY_DB',
    schema: 'PUBLIC',
    sqlQuery: 'INSERT INTO inventory_snapshot SELECT * FROM staging.raw_inventory;',
    errorLogs: '',
    runHistory: [
      { time: '2026-02-26T14:00:00Z', status: 'success' },
      { time: '2026-02-26T13:00:00Z', status: 'success' },
      { time: '2026-02-26T12:00:00Z', status: 'success' },
      { time: '2026-02-26T11:00:00Z', status: 'success' },
      { time: '2026-02-26T10:00:00Z', status: 'success' },
    ],
  },
  {
    id: 'j3',
    name: 'Weekly Report Generation',
    status: 'success',
    lastRun: '2026-02-24T00:00:00Z',
    duration: '8m 45s',
    nextRun: '2026-03-03T00:00:00Z',
    warehouse: 'REPORT_WH',
    database: 'REPORTING_DB',
    schema: 'REPORTS',
    sqlQuery: 'CALL generate_weekly_report(CURRENT_DATE());',
    errorLogs: '',
    runHistory: [
      { time: '2026-02-24T00:00:00Z', status: 'success' },
      { time: '2026-02-17T00:00:00Z', status: 'success' },
      { time: '2026-02-10T00:00:00Z', status: 'success' },
    ],
  },
  {
    id: 'j4',
    name: 'Customer Data Refresh',
    status: 'failed',
    lastRun: '2026-02-26T08:30:00Z',
    duration: '0m 47s',
    nextRun: '2026-02-27T08:30:00Z',
    warehouse: 'COMPUTE_WH',
    database: 'CRM_DB',
    schema: 'CUSTOMERS',
    sqlQuery: 'MERGE INTO customers USING staging.customer_updates ON id = s_id;',
    errorLogs: "SQL compilation error: Object 'STAGING.CUSTOMER_UPDATES' does not exist or not authorized.",
    runHistory: [
      { time: '2026-02-26T08:30:00Z', status: 'failed' },
      { time: '2026-02-25T08:30:00Z', status: 'failed' },
      { time: '2026-02-24T08:30:00Z', status: 'success' },
      { time: '2026-02-23T08:30:00Z', status: 'success' },
    ],
  },
  {
    id: 'j5',
    name: 'Transaction Log Archive',
    status: 'success',
    lastRun: '2026-02-26T02:00:00Z',
    duration: '14m 22s',
    nextRun: '2026-02-27T02:00:00Z',
    warehouse: 'ARCHIVE_WH',
    database: 'TRANSACTION_DB',
    schema: 'ARCHIVE',
    sqlQuery: 'INSERT INTO archive.transactions SELECT * FROM live.transactions WHERE created_at < DATEADD(day, -90, CURRENT_DATE());',
    errorLogs: '',
    runHistory: [
      { time: '2026-02-26T02:00:00Z', status: 'success' },
      { time: '2026-02-25T02:00:00Z', status: 'success' },
      { time: '2026-02-24T02:00:00Z', status: 'success' },
      { time: '2026-02-23T02:00:00Z', status: 'success' },
    ],
  },
  {
    id: 'j6',
    name: 'Financial Reconciliation',
    status: 'pending',
    lastRun: '2026-02-25T22:00:00Z',
    duration: '5m 08s',
    nextRun: '2026-02-26T22:00:00Z',
    warehouse: 'FINANCE_WH',
    database: 'FINANCE_DB',
    schema: 'RECONCILIATION',
    sqlQuery: 'CALL sp_reconcile_accounts(CURRENT_DATE());',
    errorLogs: '',
    runHistory: [
      { time: '2026-02-25T22:00:00Z', status: 'success' },
      { time: '2026-02-24T22:00:00Z', status: 'success' },
      { time: '2026-02-23T22:00:00Z', status: 'failed' },
    ],
  },
  {
    id: 'j7',
    name: 'Marketing Analytics Pipeline',
    status: 'success',
    lastRun: '2026-02-26T04:00:00Z',
    duration: '3m 55s',
    nextRun: '2026-02-27T04:00:00Z',
    warehouse: 'COMPUTE_WH',
    database: 'MARKETING_DB',
    schema: 'ANALYTICS',
    sqlQuery: 'CALL sp_marketing_analytics_daily();',
    errorLogs: '',
    runHistory: [
      { time: '2026-02-26T04:00:00Z', status: 'success' },
      { time: '2026-02-25T04:00:00Z', status: 'success' },
      { time: '2026-02-24T04:00:00Z', status: 'success' },
      { time: '2026-02-23T04:00:00Z', status: 'success' },
    ],
  },
]

const MOCK_ALERT_RULES: AlertRule[] = [
  {
    id: 'ar1',
    conditionType: 'Failure',
    conditionName: 'Job Failure Alert',
    targetJobs: ['Daily Sales ETL', 'Customer Data Refresh'],
    channelType: 'email',
    channelDestination: 'ops-team@company.com',
    threshold: '',
    active: true,
  },
  {
    id: 'ar2',
    conditionType: 'Long Running',
    conditionName: 'Long Running Job Warning',
    targetJobs: ['Transaction Log Archive', 'Weekly Report Generation'],
    channelType: 'webhook',
    channelDestination: 'https://hooks.slack.com/services/T00/B00/xxx',
    threshold: '900',
    active: true,
  },
  {
    id: 'ar3',
    conditionType: 'Data Threshold',
    conditionName: 'Low Row Count Alert',
    targetJobs: ['Hourly Inventory Sync'],
    channelType: 'email',
    channelDestination: 'data-quality@company.com',
    threshold: '100',
    active: false,
  },
]

// ── Utility Functions ──────────────────────────────────────────────────────
const parseAgentResult = (result: any) => {
  if (!result || !result.success) return null
  const agentResult = result?.response?.result
  if (!agentResult) return null
  if (typeof agentResult === 'string') {
    try {
      return JSON.parse(agentResult)
    } catch {
      return null
    }
  }
  return agentResult
}

function formatDateTime(iso: string): string {
  if (!iso) return '--'
  try {
    const d = new Date(iso)
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

// ── Error Boundary ─────────────────────────────────────────────────────────
class PageErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ── Spinner Component ──────────────────────────────────────────────────────
function Spinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizeClasses = { sm: 'h-4 w-4', md: 'h-5 w-5', lg: 'h-8 w-8' }
  return (
    <svg className={cn('animate-spin text-accent', sizeClasses[size])} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  )
}

// ── Status Badge ───────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const s = (status ?? '').toLowerCase()
  let cls = 'bg-muted text-muted-foreground'
  if (s === 'success' || s === 'pass' || s === 'valid') {
    cls = 'bg-green-900/30 text-green-400 border-green-800/40'
  } else if (s === 'failed' || s === 'fail' || s === 'invalid') {
    cls = 'bg-red-900/30 text-red-400 border-red-800/40'
  } else if (s === 'running') {
    cls = 'bg-blue-900/30 text-blue-400 border-blue-800/40'
  } else if (s === 'pending') {
    cls = 'bg-muted text-muted-foreground border-border'
  } else if (s === 'warning') {
    cls = 'bg-yellow-900/30 text-yellow-400 border-yellow-800/40'
  }
  return <Badge variant="outline" className={cn('text-xs font-medium border px-2 py-0.5 capitalize', cls)}>{status ?? 'Unknown'}</Badge>
}

// ── Severity Badge ─────────────────────────────────────────────────────────
function SeverityBadge({ severity }: { severity: string }) {
  const s = (severity ?? '').toUpperCase()
  let cls = 'bg-muted text-muted-foreground'
  if (s === 'CRITICAL') cls = 'bg-red-900/40 text-red-300 border-red-700/50'
  else if (s === 'HIGH') cls = 'bg-orange-900/40 text-orange-300 border-orange-700/50'
  else if (s === 'MEDIUM') cls = 'bg-yellow-900/40 text-yellow-300 border-yellow-700/50'
  else if (s === 'LOW') cls = 'bg-green-900/40 text-green-300 border-green-700/50'
  return <Badge variant="outline" className={cn('text-xs font-semibold border px-2 py-0.5 uppercase', cls)}>{severity ?? 'N/A'}</Badge>
}

// ── Priority Badge ─────────────────────────────────────────────────────────
function PriorityBadge({ priority }: { priority: string }) {
  const s = (priority ?? '').toUpperCase()
  let cls = 'bg-muted text-muted-foreground'
  if (s === 'HIGH' || s === 'CRITICAL') cls = 'bg-red-900/30 text-red-400 border-red-800/40'
  else if (s === 'MEDIUM') cls = 'bg-yellow-900/30 text-yellow-400 border-yellow-800/40'
  else if (s === 'LOW') cls = 'bg-green-900/30 text-green-400 border-green-800/40'
  return <Badge variant="outline" className={cn('text-xs font-medium border px-2 py-0.5 uppercase', cls)}>{priority ?? 'N/A'}</Badge>
}

// ── Sidebar Navigation ─────────────────────────────────────────────────────
type AppScreen = 'dashboard' | 'job-config' | 'notifications'

function SidebarNav({
  currentScreen,
  onNavigate,
  collapsed,
  onToggleCollapse,
}: {
  currentScreen: AppScreen
  onNavigate: (s: AppScreen) => void
  collapsed: boolean
  onToggleCollapse: () => void
}) {
  const items: { screen: AppScreen; label: string; icon: React.ReactNode }[] = [
    { screen: 'dashboard', label: 'Dashboard', icon: <HiOutlineChartBarSquare className="h-5 w-5" /> },
    { screen: 'job-config', label: 'Job Configuration', icon: <HiOutlineCog6Tooth className="h-5 w-5" /> },
    { screen: 'notifications', label: 'Notification Settings', icon: <HiOutlineBellAlert className="h-5 w-5" /> },
  ]

  return (
    <div className={cn('flex flex-col h-screen border-r border-border bg-[hsl(220,16%,14%)] transition-all duration-300 flex-shrink-0', collapsed ? 'w-16' : 'w-56')}>
      <div className="flex items-center gap-2 p-4 border-b border-border h-14">
        <TbSnowflake className="h-6 w-6 text-accent flex-shrink-0" />
        {!collapsed && <span className="font-semibold text-sm text-foreground truncate">Control-M</span>}
      </div>
      <nav className="flex-1 p-2 space-y-1">
        {items.map((item) => (
          <button
            key={item.screen}
            onClick={() => onNavigate(item.screen)}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors duration-150',
              currentScreen === item.screen
                ? 'bg-accent/20 text-accent'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            )}
          >
            {item.icon}
            {!collapsed && <span className="truncate">{item.label}</span>}
          </button>
        ))}
      </nav>
      <div className="p-2 border-t border-border">
        <button onClick={onToggleCollapse} className="w-full flex items-center justify-center p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
          {collapsed ? <HiOutlineChevronRight className="h-4 w-4" /> : <HiOutlineChevronLeft className="h-4 w-4" />}
        </button>
      </div>
    </div>
  )
}

// ── Top Header ─────────────────────────────────────────────────────────────
function TopHeader({
  currentScreen,
  environment,
  setEnvironment,
  sampleData,
  setSampleData,
}: {
  currentScreen: AppScreen
  environment: string
  setEnvironment: (e: string) => void
  sampleData: boolean
  setSampleData: (s: boolean) => void
}) {
  const breadcrumbMap: Record<AppScreen, string> = {
    dashboard: 'Monitoring Dashboard',
    'job-config': 'Job Configuration',
    notifications: 'Notification Settings',
  }
  return (
    <header className="flex items-center justify-between px-6 h-14 border-b border-border bg-card flex-shrink-0">
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-base font-semibold text-foreground flex items-center gap-2">
            <TbBrandSnowflake className="h-5 w-5 text-accent" />
            Control-M Snowflake Manager
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">{breadcrumbMap[currentScreen]}</p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
          <Switch id="sample-toggle" checked={sampleData} onCheckedChange={setSampleData} />
        </div>
        <Select value={environment} onValueChange={setEnvironment}>
          <SelectTrigger className="w-28 h-8 text-xs bg-secondary border-border">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="dev">Dev</SelectItem>
            <SelectItem value="staging">Staging</SelectItem>
            <SelectItem value="prod">Production</SelectItem>
          </SelectContent>
        </Select>
        <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center">
          <HiOutlineUser className="h-4 w-4 text-muted-foreground" />
        </div>
      </div>
    </header>
  )
}

// ── Analysis Result Panel ──────────────────────────────────────────────────
function AnalysisResultPanel({ result }: { result: ExecutionAnalysisResult }) {
  return (
    <div className="mt-3 space-y-3">
      <div className="flex items-center gap-3">
        <SeverityBadge severity={result?.severity ?? ''} />
        <Badge variant="outline" className="text-xs border-border bg-secondary text-muted-foreground">{result?.category ?? 'N/A'}</Badge>
      </div>

      <div className="p-3 rounded-md bg-card border border-border">
        <p className="text-xs font-medium text-muted-foreground mb-1">Diagnostic Summary</p>
        <div className="text-sm text-foreground">{renderMarkdown(result?.diagnostic_summary ?? '')}</div>
      </div>

      <div className="p-3 rounded-md bg-card border border-border">
        <p className="text-xs font-medium text-muted-foreground mb-1">Root Cause</p>
        <div className="text-sm text-foreground">{renderMarkdown(result?.root_cause ?? '')}</div>
      </div>

      {Array.isArray(result?.detailed_findings) && result.detailed_findings.length > 0 && (
        <div className="p-3 rounded-md bg-card border border-border">
          <p className="text-xs font-medium text-muted-foreground mb-2">Detailed Findings</p>
          <div className="space-y-2">
            {result.detailed_findings.map((f, i) => (
              <div key={i} className="p-2 rounded bg-secondary/50 border border-border text-xs">
                <p className="font-medium text-foreground mb-1">{f?.finding ?? ''}</p>
                <p className="text-muted-foreground"><span className="text-foreground/70 font-medium">Evidence:</span> {f?.evidence ?? ''}</p>
                <p className="text-muted-foreground"><span className="text-foreground/70 font-medium">Impact:</span> {f?.impact ?? ''}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {Array.isArray(result?.recommendations) && result.recommendations.length > 0 && (
        <div className="p-3 rounded-md bg-card border border-border">
          <p className="text-xs font-medium text-muted-foreground mb-2">Recommendations</p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="text-left py-1.5 pr-3 font-medium">Action</th>
                  <th className="text-left py-1.5 px-3 font-medium">Priority</th>
                  <th className="text-left py-1.5 px-3 font-medium">Effort</th>
                </tr>
              </thead>
              <tbody>
                {result.recommendations.map((rec, i) => (
                  <tr key={i} className="border-b border-border/50">
                    <td className="py-1.5 pr-3 text-foreground">{rec?.action ?? ''}</td>
                    <td className="py-1.5 px-3"><PriorityBadge priority={rec?.priority ?? ''} /></td>
                    <td className="py-1.5 px-3"><Badge variant="outline" className="text-[10px] border-border">{rec?.effort ?? ''}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {result?.downstream_impact && (
        <div className="p-3 rounded-md bg-yellow-900/20 border border-yellow-800/30">
          <p className="text-xs font-medium text-yellow-400 mb-1 flex items-center gap-1">
            <HiOutlineExclamationTriangle className="h-3.5 w-3.5" />
            Downstream Impact
          </p>
          <div className="text-xs text-yellow-200/80">{renderMarkdown(result.downstream_impact)}</div>
        </div>
      )}
    </div>
  )
}

// ── Dashboard Screen ───────────────────────────────────────────────────────
function DashboardScreen({
  sampleData,
  setActiveAgentId,
}: {
  sampleData: boolean
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [analysisResults, setAnalysisResults] = useState<Record<string, ExecutionAnalysisResult | null>>({})
  const [analysisLoading, setAnalysisLoading] = useState<Record<string, boolean>>({})
  const [analysisErrors, setAnalysisErrors] = useState<Record<string, string>>({})

  const jobs = sampleData ? MOCK_JOBS : []

  const filteredJobs = jobs.filter((job) => {
    const matchesSearch = job.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || job.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const totalJobs = jobs.length
  const runningNow = jobs.filter((j) => j.status === 'running').length
  const failedToday = jobs.filter((j) => j.status === 'failed').length
  const successRate = totalJobs > 0 ? Math.round((jobs.filter((j) => j.status === 'success').length / totalJobs) * 100) : 0

  const handleAnalyzeRun = async (job: MockJob) => {
    setAnalysisLoading((prev) => ({ ...prev, [job.id]: true }))
    setAnalysisErrors((prev) => ({ ...prev, [job.id]: '' }))
    setActiveAgentId(AGENT_IDS.EXECUTION_ANALYSIS)

    try {
      const message = JSON.stringify({
        job_name: job.name,
        status: job.status,
        execution_time: job.lastRun,
        duration: job.duration,
        error_logs: job.errorLogs || 'No error logs available',
        query: job.sqlQuery || 'SELECT * FROM sample_table',
        warehouse: job.warehouse || 'COMPUTE_WH',
      })
      const result = await callAIAgent(message, AGENT_IDS.EXECUTION_ANALYSIS)
      const parsed = parseAgentResult(result)
      if (parsed) {
        setAnalysisResults((prev) => ({ ...prev, [job.id]: parsed as ExecutionAnalysisResult }))
      } else {
        setAnalysisErrors((prev) => ({ ...prev, [job.id]: result?.error ?? 'Failed to parse analysis results' }))
      }
    } catch (err: any) {
      setAnalysisErrors((prev) => ({ ...prev, [job.id]: err?.message ?? 'An error occurred' }))
    } finally {
      setAnalysisLoading((prev) => ({ ...prev, [job.id]: false }))
      setActiveAgentId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-secondary flex items-center justify-center">
              <HiOutlineCircleStack className="h-5 w-5 text-accent" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Jobs</p>
              <p className="text-2xl font-bold text-foreground">{sampleData ? totalJobs : '--'}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-blue-900/30 flex items-center justify-center">
              <HiOutlinePlayCircle className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Running Now</p>
              <p className="text-2xl font-bold text-foreground">{sampleData ? runningNow : '--'}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-red-900/30 flex items-center justify-center">
              <HiOutlineXCircle className="h-5 w-5 text-red-400" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Failed Today</p>
              <p className="text-2xl font-bold text-foreground">{sampleData ? failedToday : '--'}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-lg bg-green-900/30 flex items-center justify-center">
              <HiOutlineCheckCircle className="h-5 w-5 text-green-400" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Success Rate</p>
              <p className="text-2xl font-bold text-foreground">{sampleData ? `${successRate}%` : '--'}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Job Execution Table */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-sm font-semibold">Job Executions</CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <HiOutlineMagnifyingGlass className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search jobs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 h-8 w-48 text-xs bg-secondary border-border"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-8 w-32 text-xs bg-secondary border-border">
                  <HiOutlineFunnel className="h-3 w-3 mr-1" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="success">Success</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="running">Running</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {!sampleData ? (
            <div className="p-12 text-center text-muted-foreground">
              <HiOutlineCircleStack className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p className="text-sm">Enable &quot;Sample Data&quot; to see job executions</p>
              <p className="text-xs mt-1">Or connect your Control-M environment to view live data</p>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <p className="text-sm">No jobs match your filters</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-muted-foreground text-xs">
                    <th className="text-left px-4 py-2.5 font-medium">Job Name</th>
                    <th className="text-left px-4 py-2.5 font-medium">Status</th>
                    <th className="text-left px-4 py-2.5 font-medium">Last Run</th>
                    <th className="text-left px-4 py-2.5 font-medium">Duration</th>
                    <th className="text-left px-4 py-2.5 font-medium">Next Scheduled</th>
                    <th className="text-left px-4 py-2.5 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredJobs.map((job) => (
                    <React.Fragment key={job.id}>
                      <tr
                        className={cn(
                          'border-b border-border hover:bg-secondary/50 cursor-pointer transition-colors',
                          expandedJobId === job.id && 'bg-secondary/30'
                        )}
                        onClick={() => setExpandedJobId(expandedJobId === job.id ? null : job.id)}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {expandedJobId === job.id ? (
                              <HiOutlineChevronUp className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                            ) : (
                              <HiOutlineChevronDown className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                            )}
                            <span className="font-medium text-foreground">{job.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3"><StatusBadge status={job.status} /></td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">{formatDateTime(job.lastRun)}</td>
                        <td className="px-4 py-3 text-muted-foreground text-xs font-mono">{job.duration}</td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">{formatDateTime(job.nextRun)}</td>
                        <td className="px-4 py-3">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-xs text-accent hover:text-accent hover:bg-accent/10"
                            onClick={(e) => {
                              e.stopPropagation()
                              setExpandedJobId(job.id)
                              handleAnalyzeRun(job)
                            }}
                          >
                            <HiOutlineEye className="h-3.5 w-3.5 mr-1" />
                            Analyze
                          </Button>
                        </td>
                      </tr>
                      {expandedJobId === job.id && (
                        <tr>
                          <td colSpan={6} className="p-0">
                            <div className="px-6 py-4 bg-secondary/20 border-b border-border">
                              {/* Run History Timeline */}
                              <div className="mb-4">
                                <p className="text-xs font-medium text-muted-foreground mb-2">Recent Run History</p>
                                <div className="flex items-center gap-3">
                                  {Array.isArray(job.runHistory) &&
                                    job.runHistory.map((run, ridx) => (
                                      <TooltipProvider key={ridx}>
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <div className="flex flex-col items-center gap-1 cursor-default">
                                              <div className={cn('h-3 w-3 rounded-full', run.status === 'success' ? 'bg-green-500' : 'bg-red-500')} />
                                              <span className="text-[10px] text-muted-foreground">{formatDateTime(run.time).split(',')[0]}</span>
                                            </div>
                                          </TooltipTrigger>
                                          <TooltipContent side="bottom">
                                            <p className="text-xs capitalize">{run.status} - {formatDateTime(run.time)}</p>
                                          </TooltipContent>
                                        </Tooltip>
                                      </TooltipProvider>
                                    ))}
                                </div>
                              </div>

                              <div className="flex items-center gap-4 mb-3 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1"><HiOutlineServerStack className="h-3.5 w-3.5" /> {job.warehouse}</span>
                                <span className="flex items-center gap-1"><HiOutlineCircleStack className="h-3.5 w-3.5" /> {job.database}.{job.schema}</span>
                              </div>

                              {job.errorLogs && (
                                <div className="mb-3 p-2 rounded bg-red-900/20 border border-red-800/30 text-xs text-red-300 font-mono break-all">
                                  {job.errorLogs}
                                </div>
                              )}

                              {!analysisResults[job.id] && !analysisLoading[job.id] && !analysisErrors[job.id] && (
                                <Button
                                  size="sm"
                                  className="h-8 text-xs bg-accent text-accent-foreground hover:bg-accent/80"
                                  onClick={() => handleAnalyzeRun(job)}
                                >
                                  <HiOutlineBolt className="h-3.5 w-3.5 mr-1" />
                                  Analyze This Run
                                </Button>
                              )}

                              {analysisLoading[job.id] && (
                                <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
                                  <Spinner size="sm" />
                                  <span>Analyzing execution...</span>
                                </div>
                              )}

                              {analysisErrors[job.id] && (
                                <div className="p-3 rounded bg-red-900/20 border border-red-800/30 text-xs text-red-300">
                                  <HiOutlineExclamationTriangle className="h-4 w-4 inline mr-1" />
                                  {analysisErrors[job.id]}
                                </div>
                              )}

                              {analysisResults[job.id] && (
                                <AnalysisResultPanel result={analysisResults[job.id]!} />
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ── Job Configuration Screen ───────────────────────────────────────────────
function JobConfigScreen({
  sampleData,
  setActiveAgentId,
}: {
  sampleData: boolean
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const emptyForm = {
    jobName: '',
    accountUrl: '',
    warehouse: '',
    database: '',
    schema: '',
    role: '',
    credentialsRef: '',
    sqlQuery: '',
    cronExpression: '',
    schedulePattern: '',
    dataConditionsEnabled: false,
    conditionTable: '',
    conditionMetric: 'row_count',
    conditionOperator: '>',
    conditionThreshold: '',
    retryCount: '1',
    timeout: '300',
    failureAction: 'notify',
  }

  const sampleForm = {
    jobName: 'Daily Sales ETL',
    accountUrl: 'acme-corp.snowflakecomputing.com',
    warehouse: 'COMPUTE_WH',
    database: 'ANALYTICS_DB',
    schema: 'SALES',
    role: 'ETL_ROLE',
    credentialsRef: 'vault://snowflake/prod-creds',
    sqlQuery: 'CALL sp_daily_sales_etl();\n\n-- Extracts daily sales from staging\n-- Transforms and loads into analytics schema\nINSERT INTO analytics.daily_sales\nSELECT\n  sale_date,\n  product_id,\n  SUM(quantity) as total_qty,\n  SUM(revenue) as total_revenue\nFROM staging.raw_sales\nWHERE sale_date = CURRENT_DATE() - 1\nGROUP BY sale_date, product_id;',
    cronExpression: '0 6 * * *',
    schedulePattern: 'daily',
    dataConditionsEnabled: true,
    conditionTable: 'staging.raw_sales',
    conditionMetric: 'row_count',
    conditionOperator: '>',
    conditionThreshold: '0',
    retryCount: '2',
    timeout: '600',
    failureAction: 'notify',
  }

  const [formData, setFormData] = useState(emptyForm)
  const [validationResult, setValidationResult] = useState<JobConfigResult | null>(null)
  const [validationLoading, setValidationLoading] = useState(false)
  const [validationError, setValidationError] = useState('')

  useEffect(() => {
    if (sampleData) {
      setFormData(sampleForm)
    } else {
      setFormData(emptyForm)
      setValidationResult(null)
      setValidationError('')
    }
  }, [sampleData])

  const handleValidate = async () => {
    setValidationLoading(true)
    setValidationError('')
    setValidationResult(null)
    setActiveAgentId(AGENT_IDS.JOB_CONFIG)

    try {
      const message = JSON.stringify({
        job_name: formData.jobName,
        snowflake_connection: {
          account_url: formData.accountUrl,
          warehouse: formData.warehouse,
          database: formData.database,
          schema: formData.schema,
          role: formData.role,
          credentials_ref: formData.credentialsRef,
        },
        sql_query: formData.sqlQuery,
        schedule: {
          cron_expression: formData.cronExpression,
          pattern: formData.schedulePattern,
        },
        data_conditions: formData.dataConditionsEnabled
          ? {
              table_name: formData.conditionTable,
              metric: formData.conditionMetric,
              operator: formData.conditionOperator,
              threshold: formData.conditionThreshold,
            }
          : null,
        error_handling: {
          retry_count: parseInt(formData.retryCount) || 0,
          timeout: parseInt(formData.timeout) || 300,
          failure_action: formData.failureAction,
        },
      })
      const result = await callAIAgent(message, AGENT_IDS.JOB_CONFIG)
      const parsed = parseAgentResult(result)
      if (parsed) {
        setValidationResult(parsed as JobConfigResult)
      } else {
        setValidationError(result?.error ?? 'Failed to parse validation results')
      }
    } catch (err: any) {
      setValidationError(err?.message ?? 'Validation failed')
    } finally {
      setValidationLoading(false)
      setActiveAgentId(null)
    }
  }

  const handleCancel = () => {
    setFormData(emptyForm)
    setValidationResult(null)
    setValidationError('')
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Form */}
        <div className="lg:col-span-2 space-y-4">
          {/* Job Name */}
          <Card className="bg-card border-border">
            <CardContent className="p-4 space-y-3">
              <div>
                <Label htmlFor="job-name" className="text-xs font-medium">Job Name <span className="text-red-400">*</span></Label>
                <Input
                  id="job-name"
                  placeholder="e.g. Daily Sales ETL"
                  value={formData.jobName}
                  onChange={(e) => setFormData((prev) => ({ ...prev, jobName: e.target.value }))}
                  className="mt-1 h-9 text-sm bg-secondary border-border"
                />
              </div>
            </CardContent>
          </Card>

          {/* Snowflake Connection */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <TbSnowflake className="h-4 w-4 text-accent" />
                Snowflake Connection
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-medium">Account URL <span className="text-red-400">*</span></Label>
                  <Input
                    placeholder="xxx.snowflakecomputing.com"
                    value={formData.accountUrl}
                    onChange={(e) => setFormData((prev) => ({ ...prev, accountUrl: e.target.value }))}
                    className="mt-1 h-9 text-sm bg-secondary border-border"
                  />
                </div>
                <div>
                  <Label className="text-xs font-medium">Warehouse <span className="text-red-400">*</span></Label>
                  <Input
                    placeholder="COMPUTE_WH"
                    value={formData.warehouse}
                    onChange={(e) => setFormData((prev) => ({ ...prev, warehouse: e.target.value }))}
                    className="mt-1 h-9 text-sm bg-secondary border-border"
                  />
                </div>
                <div>
                  <Label className="text-xs font-medium">Database <span className="text-red-400">*</span></Label>
                  <Input
                    placeholder="ANALYTICS_DB"
                    value={formData.database}
                    onChange={(e) => setFormData((prev) => ({ ...prev, database: e.target.value }))}
                    className="mt-1 h-9 text-sm bg-secondary border-border"
                  />
                </div>
                <div>
                  <Label className="text-xs font-medium">Schema <span className="text-red-400">*</span></Label>
                  <Input
                    placeholder="PUBLIC"
                    value={formData.schema}
                    onChange={(e) => setFormData((prev) => ({ ...prev, schema: e.target.value }))}
                    className="mt-1 h-9 text-sm bg-secondary border-border"
                  />
                </div>
                <div>
                  <Label className="text-xs font-medium">Role <span className="text-red-400">*</span></Label>
                  <Input
                    placeholder="ETL_ROLE"
                    value={formData.role}
                    onChange={(e) => setFormData((prev) => ({ ...prev, role: e.target.value }))}
                    className="mt-1 h-9 text-sm bg-secondary border-border"
                  />
                </div>
                <div>
                  <Label className="text-xs font-medium">Credentials Reference</Label>
                  <Input
                    placeholder="vault://snowflake/credentials"
                    value={formData.credentialsRef}
                    onChange={(e) => setFormData((prev) => ({ ...prev, credentialsRef: e.target.value }))}
                    className="mt-1 h-9 text-sm bg-secondary border-border"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Schedule */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <HiOutlineClock className="h-4 w-4 text-accent" />
                Schedule Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-medium">Cron Expression</Label>
                  <Input
                    placeholder="0 6 * * *"
                    value={formData.cronExpression}
                    onChange={(e) => setFormData((prev) => ({ ...prev, cronExpression: e.target.value }))}
                    className="mt-1 h-9 text-sm bg-secondary border-border font-mono"
                  />
                  <p className="text-[10px] text-muted-foreground mt-1">Format: minute hour day month weekday</p>
                </div>
                <div>
                  <Label className="text-xs font-medium">Or Predefined Pattern</Label>
                  <Select value={formData.schedulePattern} onValueChange={(v) => setFormData((prev) => ({ ...prev, schedulePattern: v }))}>
                    <SelectTrigger className="mt-1 h-9 text-sm bg-secondary border-border">
                      <SelectValue placeholder="Select pattern" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hourly">Hourly</SelectItem>
                      <SelectItem value="daily">Daily (6 AM)</SelectItem>
                      <SelectItem value="weekly">Weekly (Sunday)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {formData.cronExpression && (
                <div className="p-2 rounded bg-secondary/60 border border-border text-xs text-muted-foreground">
                  <HiOutlineInformationCircle className="h-3.5 w-3.5 inline mr-1" />
                  Cron: <span className="font-mono text-foreground">{formData.cronExpression}</span> &mdash; Next runs will be calculated upon validation.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Data Condition */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <HiOutlineShieldCheck className="h-4 w-4 text-accent" />
                  Data Condition
                </CardTitle>
                <Switch
                  checked={formData.dataConditionsEnabled}
                  onCheckedChange={(v) => setFormData((prev) => ({ ...prev, dataConditionsEnabled: v }))}
                />
              </div>
            </CardHeader>
            {formData.dataConditionsEnabled && (
              <CardContent className="p-4 pt-0 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs font-medium">Table Name</Label>
                    <Input
                      placeholder="staging.raw_sales"
                      value={formData.conditionTable}
                      onChange={(e) => setFormData((prev) => ({ ...prev, conditionTable: e.target.value }))}
                      className="mt-1 h-9 text-sm bg-secondary border-border"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-medium">Metric</Label>
                    <Select value={formData.conditionMetric} onValueChange={(v) => setFormData((prev) => ({ ...prev, conditionMetric: v }))}>
                      <SelectTrigger className="mt-1 h-9 text-sm bg-secondary border-border">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="row_count">Row Count</SelectItem>
                        <SelectItem value="column_value">Column Value</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs font-medium">Operator</Label>
                    <Select value={formData.conditionOperator} onValueChange={(v) => setFormData((prev) => ({ ...prev, conditionOperator: v }))}>
                      <SelectTrigger className="mt-1 h-9 text-sm bg-secondary border-border">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value=">">{`Greater than (>)`}</SelectItem>
                        <SelectItem value="<">{`Less than (<)`}</SelectItem>
                        <SelectItem value="=">{`Equal to (=)`}</SelectItem>
                        <SelectItem value=">=">{`Greater or equal (>=)`}</SelectItem>
                        <SelectItem value="<=">{`Less or equal (<=)`}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs font-medium">Threshold</Label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={formData.conditionThreshold}
                      onChange={(e) => setFormData((prev) => ({ ...prev, conditionThreshold: e.target.value }))}
                      className="mt-1 h-9 text-sm bg-secondary border-border"
                    />
                  </div>
                </div>
              </CardContent>
            )}
          </Card>

          {/* Error Handling */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <HiOutlineArrowPath className="h-4 w-4 text-accent" />
                Error Handling
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <Label className="text-xs font-medium">Retry Count (0-5)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={5}
                    value={formData.retryCount}
                    onChange={(e) => setFormData((prev) => ({ ...prev, retryCount: e.target.value }))}
                    className="mt-1 h-9 text-sm bg-secondary border-border"
                  />
                </div>
                <div>
                  <Label className="text-xs font-medium">Timeout (seconds)</Label>
                  <Input
                    type="number"
                    value={formData.timeout}
                    onChange={(e) => setFormData((prev) => ({ ...prev, timeout: e.target.value }))}
                    className="mt-1 h-9 text-sm bg-secondary border-border"
                  />
                </div>
                <div>
                  <Label className="text-xs font-medium">Failure Action</Label>
                  <Select value={formData.failureAction} onValueChange={(v) => setFormData((prev) => ({ ...prev, failureAction: v }))}>
                    <SelectTrigger className="mt-1 h-9 text-sm bg-secondary border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="stop">Stop</SelectItem>
                      <SelectItem value="skip">Skip</SelectItem>
                      <SelectItem value="notify">Notify</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - SQL Editor */}
        <div className="lg:col-span-1">
          <Card className="bg-card border-border sticky top-6">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <HiOutlineCommandLine className="h-4 w-4 text-accent" />
                SQL Query / Stored Procedure
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <Textarea
                placeholder={"-- Enter your SQL query or stored procedure call\n-- Example:\nCALL sp_daily_sales_etl();\n\nINSERT INTO analytics.daily_sales\nSELECT\n  sale_date,\n  product_id,\n  SUM(quantity) as total_qty,\n  SUM(revenue) as total_revenue\nFROM staging.raw_sales\nWHERE sale_date = CURRENT_DATE() - 1\nGROUP BY sale_date, product_id;"}
                value={formData.sqlQuery}
                onChange={(e) => setFormData((prev) => ({ ...prev, sqlQuery: e.target.value }))}
                className="min-h-[420px] text-sm font-mono bg-[hsl(220,16%,12%)] border-border resize-none leading-relaxed"
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Actions Footer */}
      <Card className="bg-card border-border">
        <CardContent className="p-4 flex items-center justify-between">
          <Button variant="ghost" onClick={handleCancel} className="text-sm text-muted-foreground hover:text-foreground">
            Cancel
          </Button>
          <Button
            onClick={handleValidate}
            disabled={validationLoading || !formData.jobName}
            className="bg-accent text-accent-foreground hover:bg-accent/80 text-sm"
          >
            {validationLoading ? (
              <span className="flex items-center gap-2">
                <Spinner size="sm" />
                Validating...
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <HiOutlineShieldCheck className="h-4 w-4" />
                Validate & Save Job
              </span>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Validation Result */}
      {validationError && (
        <Card className="bg-red-900/20 border-red-800/30">
          <CardContent className="p-4">
            <p className="text-sm text-red-300 flex items-center gap-2">
              <HiOutlineExclamationTriangle className="h-4 w-4" />
              {validationError}
            </p>
          </CardContent>
        </Card>
      )}

      {validationResult && (
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">Validation Results</CardTitle>
              <StatusBadge status={validationResult?.overall_status ?? 'N/A'} />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-0 space-y-4">
            <div className="p-3 rounded bg-secondary/50 border border-border text-sm text-foreground">
              {renderMarkdown(validationResult?.validation_summary ?? '')}
            </div>

            {Array.isArray(validationResult?.checks) && validationResult.checks.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2">Validation Checks</p>
                <div className="space-y-2">
                  {validationResult.checks.map((check, i) => (
                    <div key={i} className="p-2.5 rounded bg-secondary/40 border border-border flex items-start gap-3">
                      <div className="mt-0.5 flex-shrink-0">
                        {(check?.status ?? '').toUpperCase() === 'PASS' ? (
                          <HiOutlineCheckCircle className="h-4 w-4 text-green-400" />
                        ) : (check?.status ?? '').toUpperCase() === 'FAIL' ? (
                          <HiOutlineXCircle className="h-4 w-4 text-red-400" />
                        ) : (
                          <HiOutlineExclamationTriangle className="h-4 w-4 text-yellow-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                          <span className="text-xs font-medium text-foreground">{check?.check_name ?? ''}</span>
                          <StatusBadge status={check?.status ?? ''} />
                        </div>
                        <p className="text-xs text-muted-foreground">{check?.message ?? ''}</p>
                        {check?.suggestion && (
                          <p className="text-xs text-accent mt-1">{check.suggestion}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {Array.isArray(validationResult?.next_run_times) && validationResult.next_run_times.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2">Next Scheduled Runs</p>
                <div className="flex flex-wrap gap-2">
                  {validationResult.next_run_times.map((time, i) => (
                    <Badge key={i} variant="outline" className="text-xs border-border bg-secondary text-foreground font-mono">
                      <HiOutlineClock className="h-3 w-3 mr-1" />
                      {time}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {Array.isArray(validationResult?.warnings) && validationResult.warnings.length > 0 && (
              <div>
                <p className="text-xs font-medium text-yellow-400 mb-2 flex items-center gap-1">
                  <HiOutlineExclamationTriangle className="h-3.5 w-3.5" />
                  Warnings
                </p>
                <div className="space-y-1">
                  {validationResult.warnings.map((warn, i) => (
                    <p key={i} className="text-xs text-yellow-200/80 pl-5">{warn}</p>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ── Notification Settings Screen ───────────────────────────────────────────
function NotificationScreen({
  sampleData,
  setActiveAgentId,
}: {
  sampleData: boolean
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [rules, setRules] = useState<AlertRule[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingRule, setEditingRule] = useState<AlertRule | null>(null)
  const [ruleForm, setRuleForm] = useState({
    conditionType: 'Failure',
    targetJobs: [] as string[],
    threshold: '',
    channelType: 'email',
    channelDestination: '',
  })
  const [composerResult, setComposerResult] = useState<NotificationResult | null>(null)
  const [composerLoading, setComposerLoading] = useState(false)
  const [composerError, setComposerError] = useState('')

  useEffect(() => {
    if (sampleData) {
      setRules(MOCK_ALERT_RULES)
    } else {
      setRules([])
    }
  }, [sampleData])

  const handleOpenAdd = () => {
    setEditingRule(null)
    setRuleForm({
      conditionType: 'Failure',
      targetJobs: [],
      threshold: '',
      channelType: 'email',
      channelDestination: '',
    })
    setComposerResult(null)
    setComposerError('')
    setDialogOpen(true)
  }

  const handleOpenEdit = (rule: AlertRule) => {
    setEditingRule(rule)
    setRuleForm({
      conditionType: rule.conditionType,
      targetJobs: [...rule.targetJobs],
      threshold: rule.threshold,
      channelType: rule.channelType,
      channelDestination: rule.channelDestination,
    })
    setComposerResult(null)
    setComposerError('')
    setDialogOpen(true)
  }

  const handleDelete = (ruleId: string) => {
    setRules((prev) => prev.filter((r) => r.id !== ruleId))
  }

  const handleToggleActive = (ruleId: string) => {
    setRules((prev) => prev.map((r) => (r.id === ruleId ? { ...r, active: !r.active } : r)))
  }

  const handleSaveRule = async () => {
    setComposerLoading(true)
    setComposerError('')
    setComposerResult(null)
    setActiveAgentId(AGENT_IDS.NOTIFICATION_COMPOSER)

    try {
      const message = JSON.stringify({
        condition_type: ruleForm.conditionType,
        target_jobs: ruleForm.targetJobs,
        threshold: ruleForm.threshold || null,
        notification_channel: {
          type: ruleForm.channelType,
          destination: ruleForm.channelDestination,
        },
      })
      const result = await callAIAgent(message, AGENT_IDS.NOTIFICATION_COMPOSER)
      const parsed = parseAgentResult(result)
      if (parsed) {
        setComposerResult(parsed as NotificationResult)
        const newRule: AlertRule = {
          id: editingRule?.id ?? `ar_${Date.now()}`,
          conditionType: ruleForm.conditionType,
          conditionName: `${ruleForm.conditionType} Alert`,
          targetJobs: ruleForm.targetJobs,
          channelType: ruleForm.channelType,
          channelDestination: ruleForm.channelDestination,
          threshold: ruleForm.threshold,
          active: editingRule?.active ?? true,
        }
        if (editingRule) {
          setRules((prev) => prev.map((r) => (r.id === editingRule.id ? newRule : r)))
        } else {
          setRules((prev) => [...prev, newRule])
        }
      } else {
        setComposerError(result?.error ?? 'Failed to compose notification rule')
      }
    } catch (err: any) {
      setComposerError(err?.message ?? 'An error occurred')
    } finally {
      setComposerLoading(false)
      setActiveAgentId(null)
    }
  }

  const toggleJobSelection = (jobName: string) => {
    setRuleForm((prev) => ({
      ...prev,
      targetJobs: prev.targetJobs.includes(jobName)
        ? prev.targetJobs.filter((j) => j !== jobName)
        : [...prev.targetJobs, jobName],
    }))
  }

  const conditionIcon = (type: string) => {
    switch (type) {
      case 'Failure': return <HiOutlineXCircle className="h-4 w-4 text-red-400" />
      case 'Success': return <HiOutlineCheckCircle className="h-4 w-4 text-green-400" />
      case 'Data Threshold': return <HiOutlineChartBarSquare className="h-4 w-4 text-yellow-400" />
      case 'Long Running': return <HiOutlineClock className="h-4 w-4 text-orange-400" />
      default: return <HiOutlineBellAlert className="h-4 w-4 text-accent" />
    }
  }

  const showThreshold = ruleForm.conditionType === 'Data Threshold' || ruleForm.conditionType === 'Long Running'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">Alert Rules</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Configure notifications for job events and conditions</p>
        </div>
        <Button onClick={handleOpenAdd} className="bg-accent text-accent-foreground hover:bg-accent/80 text-sm">
          <HiOutlinePlusCircle className="h-4 w-4 mr-1" />
          Add Alert Rule
        </Button>
      </div>

      {rules.length === 0 ? (
        <Card className="bg-card border-border">
          <CardContent className="p-12 text-center text-muted-foreground">
            <HiOutlineBellAlert className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p className="text-sm">{sampleData ? 'No alert rules configured' : 'Enable "Sample Data" to see example alert rules'}</p>
            <p className="text-xs mt-1">Create your first alert rule to get notified about job events</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rules.map((rule) => (
            <Card key={rule.id} className={cn('bg-card border-border transition-opacity', !rule.active && 'opacity-60')}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {conditionIcon(rule.conditionType)}
                    <div>
                      <p className="text-sm font-medium text-foreground">{rule.conditionName}</p>
                      <p className="text-xs text-muted-foreground">{rule.conditionType}{rule.threshold ? ` (Threshold: ${rule.threshold})` : ''}</p>
                    </div>
                  </div>
                  <Switch checked={rule.active} onCheckedChange={() => handleToggleActive(rule.id)} />
                </div>
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-muted-foreground">Target Jobs: </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {Array.isArray(rule.targetJobs) && rule.targetJobs.map((j, i) => (
                        <Badge key={i} variant="outline" className="text-[10px] border-border bg-secondary">{j}</Badge>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    {rule.channelType === 'email' ? <HiOutlineEnvelope className="h-3.5 w-3.5" /> : <HiOutlineGlobeAlt className="h-3.5 w-3.5" />}
                    <span className="truncate">{rule.channelDestination}</span>
                  </div>
                </div>
                <Separator className="my-3" />
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground hover:text-foreground" onClick={() => handleOpenEdit(rule)}>
                    <HiOutlinePencilSquare className="h-3.5 w-3.5 mr-1" />
                    Edit
                  </Button>
                  <Button variant="ghost" size="sm" className="h-7 text-xs text-red-400 hover:text-red-300 hover:bg-red-900/20" onClick={() => handleDelete(rule.id)}>
                    <HiOutlineTrash className="h-3.5 w-3.5 mr-1" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-card border-border max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold">
              {editingRule ? 'Edit Alert Rule' : 'Add Alert Rule'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label className="text-xs font-medium">Condition Type</Label>
              <Select value={ruleForm.conditionType} onValueChange={(v) => setRuleForm((prev) => ({ ...prev, conditionType: v }))}>
                <SelectTrigger className="mt-1 h-9 text-sm bg-secondary border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Failure">Failure</SelectItem>
                  <SelectItem value="Success">Success</SelectItem>
                  <SelectItem value="Data Threshold">Data Threshold</SelectItem>
                  <SelectItem value="Long Running">Long Running</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-medium mb-2 block">Target Jobs</Label>
              <div className="space-y-1.5 p-2 rounded bg-secondary/50 border border-border max-h-36 overflow-y-auto">
                {MOCK_JOBS.map((job) => (
                  <label key={job.id} className="flex items-center gap-2 cursor-pointer text-xs text-foreground hover:text-accent transition-colors">
                    <Checkbox
                      checked={ruleForm.targetJobs.includes(job.name)}
                      onCheckedChange={() => toggleJobSelection(job.name)}
                    />
                    {job.name}
                  </label>
                ))}
              </div>
            </div>

            {showThreshold && (
              <div>
                <Label className="text-xs font-medium">
                  {ruleForm.conditionType === 'Long Running' ? 'Duration Threshold (seconds)' : 'Data Threshold Value'}
                </Label>
                <Input
                  type="number"
                  placeholder={ruleForm.conditionType === 'Long Running' ? '900' : '100'}
                  value={ruleForm.threshold}
                  onChange={(e) => setRuleForm((prev) => ({ ...prev, threshold: e.target.value }))}
                  className="mt-1 h-9 text-sm bg-secondary border-border"
                />
              </div>
            )}

            <div>
              <Label className="text-xs font-medium">Notification Channel</Label>
              <Select value={ruleForm.channelType} onValueChange={(v) => setRuleForm((prev) => ({ ...prev, channelType: v }))}>
                <SelectTrigger className="mt-1 h-9 text-sm bg-secondary border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="webhook">Webhook</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-medium">
                {ruleForm.channelType === 'email' ? 'Email Address' : 'Webhook URL'}
              </Label>
              <Input
                type={ruleForm.channelType === 'email' ? 'email' : 'url'}
                placeholder={ruleForm.channelType === 'email' ? 'ops-team@company.com' : 'https://hooks.slack.com/...'}
                value={ruleForm.channelDestination}
                onChange={(e) => setRuleForm((prev) => ({ ...prev, channelDestination: e.target.value }))}
                className="mt-1 h-9 text-sm bg-secondary border-border"
              />
            </div>

            {composerLoading && (
              <div className="flex items-center gap-2 p-3 text-sm text-muted-foreground bg-secondary/50 rounded border border-border">
                <Spinner size="sm" />
                <span>Composing notification template...</span>
              </div>
            )}

            {composerError && (
              <div className="p-3 rounded bg-red-900/20 border border-red-800/30 text-xs text-red-300">
                <HiOutlineExclamationTriangle className="h-4 w-4 inline mr-1" />
                {composerError}
              </div>
            )}

            {composerResult && (
              <div className="space-y-3 p-3 rounded bg-secondary/30 border border-border">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Validation</span>
                  <StatusBadge status={composerResult?.rule_validation ?? ''} />
                </div>
                {composerResult?.validation_details && (
                  <p className="text-xs text-foreground">{composerResult.validation_details}</p>
                )}
                {composerResult?.alert_template && (
                  <div className="p-2 rounded bg-card border border-border">
                    <p className="text-xs font-medium text-muted-foreground mb-1.5">Alert Template</p>
                    <div className="space-y-1.5">
                      <div className="flex items-start gap-2">
                        <span className="text-[10px] text-muted-foreground font-medium w-14 flex-shrink-0 pt-0.5">Subject:</span>
                        <span className="text-xs text-foreground">{composerResult.alert_template?.subject ?? ''}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground font-medium">Body:</span>
                        <div className="mt-1 p-2 bg-secondary/50 rounded text-xs text-foreground font-mono whitespace-pre-wrap max-h-48 overflow-y-auto">
                          {composerResult.alert_template?.body ?? ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-muted-foreground font-medium w-14 flex-shrink-0">Priority:</span>
                        <PriorityBadge priority={composerResult.alert_template?.priority ?? ''} />
                      </div>
                    </div>
                  </div>
                )}
                {Array.isArray(composerResult?.placeholders_used) && composerResult.placeholders_used.length > 0 && (
                  <div>
                    <p className="text-[10px] font-medium text-muted-foreground mb-1">Placeholders Used</p>
                    <div className="flex flex-wrap gap-1">
                      {composerResult.placeholders_used.map((p, i) => (
                        <Badge key={i} variant="outline" className="text-[10px] border-border bg-secondary font-mono">{p}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                {composerResult?.rule_summary && (
                  <div>
                    <p className="text-[10px] font-medium text-muted-foreground mb-1">Rule Summary</p>
                    <div className="text-xs text-foreground">{renderMarkdown(composerResult.rule_summary)}</div>
                  </div>
                )}
              </div>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setDialogOpen(false)} className="text-sm text-muted-foreground">
              Cancel
            </Button>
            <Button
              onClick={handleSaveRule}
              disabled={composerLoading || ruleForm.targetJobs.length === 0 || !ruleForm.channelDestination}
              className="bg-accent text-accent-foreground hover:bg-accent/80 text-sm"
            >
              {composerLoading ? (
                <span className="flex items-center gap-2">
                  <Spinner size="sm" />
                  Saving...
                </span>
              ) : (
                'Save Alert Rule'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── Agent Info Panel ───────────────────────────────────────────────────────
function AgentInfoPanel({ activeAgentId }: { activeAgentId: string | null }) {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">AI Agents</CardTitle>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {AGENTS.map((agent) => (
            <div
              key={agent.id}
              className={cn(
                'flex items-start gap-2.5 p-2.5 rounded transition-colors text-xs border',
                activeAgentId === agent.id ? 'bg-accent/10 border-accent/30' : 'bg-secondary/30 border-transparent'
              )}
            >
              <div className={cn('h-2 w-2 rounded-full mt-1.5 flex-shrink-0', activeAgentId === agent.id ? 'bg-accent animate-pulse' : 'bg-muted-foreground/40')} />
              <div className="min-w-0">
                <p className={cn('font-medium truncate', activeAgentId === agent.id ? 'text-accent' : 'text-foreground')}>{agent.name}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{agent.purpose}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function Page() {
  const [currentScreen, setCurrentScreen] = useState<AppScreen>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [sampleData, setSampleData] = useState(false)
  const [environment, setEnvironment] = useState('prod')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  return (
    <PageErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar */}
        <SidebarNav
          currentScreen={currentScreen}
          onNavigate={setCurrentScreen}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        />

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
          <TopHeader
            currentScreen={currentScreen}
            environment={environment}
            setEnvironment={setEnvironment}
            sampleData={sampleData}
            setSampleData={setSampleData}
          />

          <div className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto p-6 space-y-6">
              {currentScreen === 'dashboard' && (
                <DashboardScreen
                  sampleData={sampleData}
                  activeAgentId={activeAgentId}
                  setActiveAgentId={setActiveAgentId}
                />
              )}

              {currentScreen === 'job-config' && (
                <JobConfigScreen
                  sampleData={sampleData}
                  activeAgentId={activeAgentId}
                  setActiveAgentId={setActiveAgentId}
                />
              )}

              {currentScreen === 'notifications' && (
                <NotificationScreen
                  sampleData={sampleData}
                  activeAgentId={activeAgentId}
                  setActiveAgentId={setActiveAgentId}
                />
              )}

              {/* Agent Info Panel */}
              <AgentInfoPanel activeAgentId={activeAgentId} />
            </div>
          </div>
        </div>
      </div>
    </PageErrorBoundary>
  )
}
