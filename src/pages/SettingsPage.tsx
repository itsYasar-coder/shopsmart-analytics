import { useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import {
  Bell,
  Camera,
  Check,
  Lock,
  Mail,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  UserRound,
} from 'lucide-react'
import { PageHeader } from '../components/ui/PageHeader'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { Avatar } from '../components/ui/Avatar'
import { TextInput, SelectInput, TextareaInput } from '../components/ui/Input'
import { Toggle } from '../components/ui/Toggle'
import { Modal } from '../components/ui/Modal'
import { useTheme } from '../context/ThemeProvider'
import type { Theme } from '../context/ThemeProvider'
import { usePreferences } from '../context/PreferencesProvider'
import { useDateRange } from '../context/DateRangeProvider'
import { useAppData } from '../context/AppDataProvider'
import { useToast } from '../context/ToastProvider'
import { currentUser } from '../data/mockData'
import { PRESET_OPTIONS } from '../lib/date'
import type { RangePreset } from '../types'
import { cn } from '../lib/cn'

type SettingsTab = 'profile' | 'appearance' | 'preferences' | 'notifications'

const tabs: { id: SettingsTab; label: string; description: string; icon: typeof UserRound }[] = [
  { id: 'profile', label: 'Profile', description: 'Personal information', icon: UserRound },
  { id: 'appearance', label: 'Appearance', description: 'Theme & display', icon: Palette },
  { id: 'preferences', label: 'Preferences', description: 'Dashboard defaults', icon: SlidersHorizontal },
  { id: 'notifications', label: 'Notifications', description: 'Alerts & email', icon: Bell },
]

const themeOptions: { value: Theme; label: string; description: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', description: 'Clean white workspace', icon: Sun },
  { value: 'dark', label: 'Dark', description: 'Deep navy interface', icon: Moon },
  { value: 'system', label: 'System', description: 'Match device setting', icon: Monitor },
]

export function SettingsPage() {
  const { theme, setTheme, resolvedTheme } = useTheme()
  const { preferences, updatePreferences, resetPreferences } = usePreferences()
  const { setPreset } = useDateRange()
  const { resetData } = useAppData()
  const { pushToast } = useToast()

  const [activeTab, setActiveTab] = useState<SettingsTab>('profile')
  const [profile, setProfile] = useState({
    name: currentUser.name,
    email: currentUser.email,
    role: currentUser.role,
    phone: currentUser.phone,
    timezone: currentUser.timezone,
    bio: 'Store administrator focused on data-driven growth, customer retention and clean e-commerce operations.',
  })
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})
  const [resetOpen, setResetOpen] = useState(false)

  const saveProfile = () => {
    const nextErrors: { name?: string; email?: string } = {}
    if (profile.name.trim().length < 2) nextErrors.name = 'Enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) nextErrors.email = 'Enter a valid email address.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return false
    pushToast('Profile saved', {
      description: 'Your profile changes have been saved in this demo session.',
      variant: 'success',
    })
    return true
  }

  const handlePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    pushToast('Photo selected', {
      description: `${file.name} — image uploads are disabled in this frontend demo.`,
      variant: 'info',
    })
    event.target.value = ''
  }

  const saveWorkspace = () => {
    const saved = activeTab === 'profile' ? saveProfile() : true
    if (saved) {
      pushToast('Workspace settings saved', {
        description: 'Your preferences are stored locally in this browser.',
        variant: 'success',
      })
    }
  }

  const handleDefaultRange = (value: RangePreset) => {
    updatePreferences({ defaultRange: value })
    setPreset(value)
  }

  const resetWorkspace = () => {
    resetData()
    setResetOpen(false)
    pushToast('Demo data restored', {
      description: 'Products and orders were reset to the original mock dataset.',
      variant: 'success',
    })
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand" dot>
              Workspace settings
            </Badge>
            <span className="text-[10.5px] font-medium text-muted">Stored locally in your browser</span>
          </div>
        }
        title="Settings"
        description="Personalise your profile, appearance and dashboard defaults. Everything here is frontend-only and demo-safe."
        actions={
          <Button variant="primary" onClick={saveWorkspace}>
            <Save className="size-3.5" />
            Save changes
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="space-y-3">
          <Card className="p-2">
            <nav className="space-y-0.5" aria-label="Settings sections">
              {tabs.map((tab) => {
                const Icon = tab.icon
                const active = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                      active ? 'bg-brand-soft text-brand' : 'text-ink-soft hover:bg-soft',
                    )}
                  >
                    <Icon className={cn('size-4 shrink-0', active ? 'text-brand' : 'text-muted')} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] font-semibold">{tab.label}</span>
                      <span className="block text-[9.5px] text-muted">{tab.description}</span>
                    </span>
                    {active ? <span className="size-1.5 rounded-full bg-brand" /> : null}
                  </button>
                )
              })}
            </nav>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-lg bg-brand-soft text-brand">
                <Sparkles className="size-3.5" />
              </span>
              <p className="text-[11.5px] font-semibold text-ink">Demo workspace</p>
            </div>
            <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
              ShopSmart Analytics is running entirely on local mock data. No backend or database is
              connected in this phase.
            </p>
            <div className="mt-2.5 flex items-center gap-1.5 text-[10px] font-medium text-success">
              <span className="size-1.5 rounded-full bg-success" />
              All features available
            </div>
          </Card>
        </aside>

        <div className="min-w-0 space-y-4">
          {activeTab === 'profile' ? (
            <>
              <Card>
                <CardHeader
                  title="Profile information"
                  description="This is how you appear across the analytics workspace."
                  action={<Badge tone="neutral">Administrator</Badge>}
                />
                <div className="px-5 pb-5">
                  <div className="flex flex-col gap-4 rounded-xl border border-line bg-soft p-4 sm:flex-row sm:items-center">
                    <Avatar name={profile.name || currentUser.name} size="xl" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-ink">{profile.name || 'Your name'}</p>
                      <p className="mt-0.5 text-[10.5px] text-muted">{profile.email}</p>
                      <p className="mt-1 text-[10px] text-muted">Member since {currentUser.joined}</p>
                    </div>
                    <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-[11px] font-semibold text-ink-soft shadow-sm transition-colors hover:bg-soft">
                      <Camera className="size-3.5" />
                      Change photo
                      <input type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
                    </label>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <TextInput
                      label="Full name"
                      value={profile.name}
                      onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))}
                      error={errors.name}
                    />
                    <TextInput
                      label="Email address"
                      type="email"
                      value={profile.email}
                      onChange={(event) => setProfile((current) => ({ ...current, email: event.target.value }))}
                      error={errors.email}
                    />
                    <TextInput
                      label="Role"
                      value={profile.role}
                      disabled
                      hint="Role changes are managed by the workspace owner."
                    />
                    <TextInput
                      label="Phone number"
                      value={profile.phone}
                      onChange={(event) => setProfile((current) => ({ ...current, phone: event.target.value }))}
                    />
                    <SelectInput
                      label="Timezone"
                      value={profile.timezone}
                      onChange={(event) => setProfile((current) => ({ ...current, timezone: event.target.value }))}
                    >
                      <option>Asia/Kolkata (GMT+5:30)</option>
                      <option>Asia/Dubai (GMT+4)</option>
                      <option>Europe/London (GMT+0)</option>
                      <option>America/New_York (GMT-5)</option>
                    </SelectInput>
                    <TextInput label="Workspace" value="ShopSmart Analytics" disabled />
                    <div className="sm:col-span-2">
                      <TextareaInput
                        label="Bio"
                        rows={3}
                        value={profile.bio}
                        onChange={(event) => setProfile((current) => ({ ...current, bio: event.target.value }))}
                        hint="A short description shown on shared reports."
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
                    <p className="text-[10px] text-muted">Photos and profile data are not uploaded.</p>
                    <Button variant="primary" size="sm" onClick={saveProfile}>
                      <Save className="size-3.5" />
                      Save profile
                    </Button>
                  </div>
                </div>
              </Card>

              <Card>
                <CardHeader
                  title="Workspace access"
                  description="Your current plan and security posture."
                  action={
                    <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-[10px] font-semibold text-success">
                      <ShieldCheck className="size-3" />
                      Secure
                    </span>
                  }
                />
                <div className="grid gap-3 px-5 pb-5 sm:grid-cols-3">
                  <div className="rounded-xl border border-line bg-surface p-3.5">
                    <p className="text-[9.5px] font-semibold tracking-[0.06em] text-muted uppercase">Plan</p>
                    <p className="mt-1 text-[13px] font-bold text-ink">Business Analytics</p>
                    <p className="mt-0.5 text-[10px] text-muted">Demo license · 1 workspace</p>
                  </div>
                  <div className="rounded-xl border border-line bg-surface p-3.5">
                    <p className="text-[9.5px] font-semibold tracking-[0.06em] text-muted uppercase">Data refresh</p>
                    <p className="mt-1 text-[13px] font-bold text-ink">Live mock stream</p>
                    <p className="mt-0.5 text-[10px] text-muted">Synced on every interaction</p>
                  </div>
                  <div className="rounded-xl border border-line bg-surface p-3.5">
                    <p className="text-[9.5px] font-semibold tracking-[0.06em] text-muted uppercase">Security</p>
                    <p className="mt-1 flex items-center gap-1.5 text-[13px] font-bold text-ink">
                      <Lock className="size-3 text-muted" />
                      Local only
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted">No credentials stored</p>
                  </div>
                </div>
              </Card>
            </>
          ) : null}

          {activeTab === 'appearance' ? (
            <>
              <Card>
                <CardHeader
                  title="Theme"
                  description="Choose how ShopSmart looks. Your choice is saved to this browser."
                  action={<Badge tone="brand">{resolvedTheme === 'dark' ? 'Dark active' : 'Light active'}</Badge>}
                />
                <div className="grid gap-3 px-5 pb-5 sm:grid-cols-3">
                  {themeOptions.map((option) => {
                    const Icon = option.icon
                    const active = theme === option.value
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setTheme(option.value)}
                        className={cn(
                          'overflow-hidden rounded-xl border text-left transition-all',
                          active
                            ? 'border-brand ring-2 ring-brand/15'
                            : 'border-line hover:border-line-strong',
                        )}
                        aria-pressed={active}
                      >
                        <ThemePreview variant={option.value} />
                        <div className="flex items-start gap-2.5 border-t border-line bg-surface p-3">
                          <span
                            className={cn(
                              'mt-0.5 grid size-6 shrink-0 place-items-center rounded-md',
                              active ? 'bg-brand text-white' : 'bg-soft text-muted',
                            )}
                          >
                            {active ? <Check className="size-3.5" /> : <Icon className="size-3.5" />}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[12px] font-semibold text-ink">{option.label}</span>
                            <span className="block text-[10px] text-muted">{option.description}</span>
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
                <div className="mx-5 mb-5 flex items-start gap-2 rounded-lg border border-line bg-soft px-3 py-2.5 text-[10.5px] text-muted">
                  <Sun className="mt-0.5 size-3.5 shrink-0 text-amber-500" />
                  The system theme follows your operating system preference and updates automatically.
                </div>
              </Card>

              <Card>
                <CardHeader
                  title="Display"
                  description="Adjust how dense the workspace feels."
                  action={<Badge tone="neutral">Preview</Badge>}
                />
                <div className="space-y-3 px-5 pb-5">
                  <SettingRow
                    icon={Monitor}
                    title="Compact KPI values"
                    description="Use abbreviations like $1.2M on KPI cards and summary panels."
                    control={
                      <Toggle
                        checked={preferences.compactNumbers}
                        onChange={(checked) => updatePreferences({ compactNumbers: checked })}
                        label="Compact KPI values"
                      />
                    }
                  />
                  <SettingRow
                    icon={SlidersHorizontal}
                    title="Show period comparison"
                    description="Display previous-period comparison lines and growth indicators by default."
                    control={
                      <Toggle
                        checked={preferences.showComparison}
                        onChange={(checked) => updatePreferences({ showComparison: checked })}
                        label="Show period comparison"
                      />
                    }
                  />
                </div>
              </Card>
            </>
          ) : null}

          {activeTab === 'preferences' ? (
            <>
              <Card>
                <CardHeader
                  title="Dashboard preferences"
                  description="Set the default reporting window and summary display."
                  action={<Badge tone="success" dot>Auto-saved</Badge>}
                />
                <div className="space-y-4 px-5 pb-5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[12px] font-semibold text-ink">Default date range</p>
                      <p className="mt-0.5 text-[10.5px] text-muted">
                        Used when the workspace loads. Changing it updates the current period too.
                      </p>
                    </div>
                    <select
                      value={preferences.defaultRange}
                      onChange={(event) => handleDefaultRange(event.target.value as RangePreset)}
                      className="h-9 rounded-lg border border-line bg-surface px-2.5 text-[12px] font-medium text-ink shadow-sm focus:border-brand focus:ring-3 focus:ring-brand/10 focus:outline-none sm:w-44"
                      aria-label="Default date range"
                    >
                      {PRESET_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1 border-t border-line pt-4">
                    <SettingRow
                      icon={SlidersHorizontal}
                      title="Compact KPI values"
                      description="Show $1.2M instead of $1,200,000 on summary cards."
                      control={
                        <Toggle
                          checked={preferences.compactNumbers}
                          onChange={(checked) => updatePreferences({ compactNumbers: checked })}
                          label="Compact KPI values"
                        />
                      }
                    />
                    <SettingRow
                      icon={Sparkles}
                      title="Previous-period comparison"
                      description="Show comparison lines and growth labels by default."
                      control={
                        <Toggle
                          checked={preferences.showComparison}
                          onChange={(checked) => updatePreferences({ showComparison: checked })}
                          label="Previous-period comparison"
                        />
                      }
                    />
                    <SettingRow
                      icon={Mail}
                      title="Email me reports"
                      description="Queue a monthly performance summary email (demo only)."
                      control={
                        <Toggle
                          checked={preferences.emailReports}
                          onChange={(checked) => updatePreferences({ emailReports: checked })}
                          label="Email me reports"
                        />
                      }
                    />
                    <SettingRow
                      icon={Bell}
                      title="Low-stock alerts"
                      description="Highlight products when stock drops below 20 units."
                      control={
                        <Toggle
                          checked={preferences.lowStockAlerts}
                          onChange={(checked) => updatePreferences({ lowStockAlerts: checked })}
                          label="Low-stock alerts"
                        />
                      }
                    />
                    <SettingRow
                      icon={Bell}
                      title="New-order alerts"
                      description="Show a notification badge when new orders arrive."
                      control={
                        <Toggle
                          checked={preferences.newOrderAlerts}
                          onChange={(checked) => updatePreferences({ newOrderAlerts: checked })}
                          label="New-order alerts"
                        />
                      }
                    />
                  </div>
                </div>
              </Card>

              <Card className="border-danger/20">
                <CardHeader
                  title="Demo controls"
                  description="Restore the workspace to its original state. These actions only affect local mock data."
                  action={<Badge tone="danger">Local only</Badge>}
                />
                <div className="space-y-3 px-5 pb-5">
                  <div className="flex flex-col gap-2 rounded-xl border border-line bg-soft p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[12px] font-semibold text-ink">Reset products & orders</p>
                      <p className="mt-0.5 text-[10.5px] text-muted">
                        Reverts all edits, status changes and deletions to the seed dataset.
                      </p>
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => setResetOpen(true)}>
                      <RotateCcw className="size-3.5" />
                      Reset demo data
                    </Button>
                  </div>
                  <div className="flex flex-col gap-2 rounded-xl border border-line bg-soft p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[12px] font-semibold text-ink">Restore default preferences</p>
                      <p className="mt-0.5 text-[10.5px] text-muted">
                        Brings back the 12-month default period and standard display options.
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        resetPreferences()
                        pushToast('Preferences restored', {
                          description: 'Dashboard defaults were reset to their original values.',
                          variant: 'info',
                        })
                      }}
                    >
                      Restore defaults
                    </Button>
                  </div>
                  <p className="text-[10px] text-muted">
                    Theme choice is managed separately under Appearance and stays saved.
                  </p>
                </div>
              </Card>
            </>
          ) : null}

          {activeTab === 'notifications' ? (
            <Card>
              <CardHeader
                title="Notification preferences"
                description="Choose which updates are surfaced in the workspace."
                action={<Badge tone="success" dot>Auto-saved</Badge>}
              />
              <div className="space-y-3 px-5 pb-5">
                <NotificationToggle
                  icon={Mail}
                  title="Email performance reports"
                  description="Receive a monthly PDF summary of revenue, orders and profit."
                  checked={preferences.emailReports}
                  onChange={(checked) => updatePreferences({ emailReports: checked })}
                />
                <NotificationToggle
                  icon={Bell}
                  title="Low-stock alerts"
                  description="Get notified when a product reaches 20 units or fewer."
                  checked={preferences.lowStockAlerts}
                  onChange={(checked) => updatePreferences({ lowStockAlerts: checked })}
                />
                <NotificationToggle
                  icon={Bell}
                  title="New-order alerts"
                  description="Show a notification when a new order is placed in the mock stream."
                  checked={preferences.newOrderAlerts}
                  onChange={(checked) => updatePreferences({ newOrderAlerts: checked })}
                />
                <NotificationToggle
                  icon={Sparkles}
                  title="Weekly insight digest"
                  description="A curated summary of category trends, top products and customer movement."
                  checked
                  onChange={() =>
                    pushToast('Weekly digest', {
                      description: 'Insight digest preferences are fixed in this demo.',
                      variant: 'info',
                    })
                  }
                />
                <div className="mt-2 flex items-start gap-2 rounded-lg border border-line bg-soft px-3 py-2.5 text-[10.5px] text-muted">
                  <Lock className="mt-0.5 size-3.5 shrink-0" />
                  No emails are sent in this phase. Preferences are stored locally and are ready to be
                  connected to a backend later.
                </div>
              </div>
            </Card>
          ) : null}
        </div>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset demo data?"
        description="All product edits, deletions and order status changes will be reverted to the original mock dataset."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={resetWorkspace}>
              <RotateCcw className="size-3.5" />
              Reset workspace
            </Button>
          </>
        }
      >
        <div className="rounded-xl border border-line bg-soft p-4 text-[11.5px] leading-relaxed text-muted">
          This is useful before a live presentation: it restores the pristine dataset so every KPI,
          chart and table is back in sync.
        </div>
      </Modal>
    </div>
  )
}

function ThemePreview({ variant }: { variant: Theme }) {
  return (
    <div className="relative h-24 overflow-hidden bg-soft">
      <div
        className={cn(
          'absolute inset-0 flex',
          variant === 'system' && 'bg-[linear-gradient(90deg,#f5f7fb_50%,#07111f_50%)]',
          variant === 'dark' && 'bg-[#07111f]',
          variant === 'light' && 'bg-[#f5f7fb]',
        )}
      >
        <div
          className={cn(
            'h-full w-8 shrink-0',
            variant === 'system' && 'bg-[linear-gradient(180deg,#0a1f3d_50%,#071526_50%)]',
            variant === 'dark' ? 'bg-[#071526]' : 'bg-[#0a1f3d]',
          )}
        >
          <div className="mx-auto mt-3 size-3 rounded bg-blue-500/80" />
          <div className="mx-auto mt-2 h-1 w-4 rounded bg-white/20" />
          <div className="mx-auto mt-1 h-1 w-4 rounded bg-white/10" />
          <div className="mx-auto mt-1 h-1 w-3 rounded bg-white/10" />
        </div>
        <div className="flex-1 p-2.5">
          <div className={cn('h-1.5 w-10 rounded', variant === 'dark' ? 'bg-white/25' : 'bg-slate-300')} />
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {[0, 1].map((item) => (
              <div
                key={item}
                className={cn(
                  'h-5 rounded border',
                  variant === 'dark' ? 'border-white/10 bg-white/[0.05]' : 'border-slate-200 bg-white',
                )}
              >
                <div className={cn('m-1 h-1 w-4 rounded', variant === 'dark' ? 'bg-white/20' : 'bg-slate-200')} />
              </div>
            ))}
          </div>
          <div
            className={cn(
              'mt-1.5 h-8 rounded border',
              variant === 'system'
                ? 'border-slate-200 bg-[linear-gradient(180deg,#fff_50%,#0c1929_50%)]'
                : variant === 'dark'
                  ? 'border-white/10 bg-white/[0.05]'
                  : 'border-slate-200 bg-white',
            )}
          >
            <div className="flex h-full items-end gap-1 px-2 pb-1">
              <div className="h-2 w-1.5 rounded-t bg-blue-500/70" />
              <div className="h-3.5 w-1.5 rounded-t bg-blue-500/70" />
              <div className="h-5 w-1.5 rounded-t bg-blue-500/80" />
              <div className="h-3 w-1.5 rounded-t bg-teal-500/70" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function SettingRow({
  icon: Icon,
  title,
  description,
  control,
}: {
  icon: typeof Bell
  title: string
  description: string
  control: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-3 last:border-0 last:pb-0">
      <div className="flex min-w-0 gap-2.5">
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-soft text-muted ring-1 ring-line">
          <Icon className="size-3.5" />
        </span>
        <div>
          <p className="text-[12px] font-semibold text-ink">{title}</p>
          <p className="mt-0.5 max-w-md text-[10.5px] leading-relaxed text-muted">{description}</p>
        </div>
      </div>
      <div className="shrink-0 pt-0.5">{control}</div>
    </div>
  )
}

function NotificationToggle({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
}: {
  icon: typeof Bell
  title: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{description}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} label={title} />
    </div>
  )
}
