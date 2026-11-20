import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ChevronDown } from 'lucide-react'
import { cn } from '../../lib/cn'

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: {
  label: string
  htmlFor?: string
  error?: string
  hint?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label ? (
        <label htmlFor={htmlFor} className="block text-xs font-semibold text-ink-soft">
          {label}
        </label>
      ) : null}
      {children}
      {error ? <p className="text-[11px] font-medium text-danger">{error}</p> : hint ? <p className="text-[11px] text-muted">{hint}</p> : null}
    </div>
  )
}

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  icon?: LucideIcon
  containerClassName?: string
}

export function TextInput({
  label,
  error,
  hint,
  icon: Icon,
  className,
  containerClassName,
  id,
  ...props
}: TextInputProps) {
  const inputId = id ?? props.name
  return (
    <Field label={label ?? ''} htmlFor={inputId} error={error} hint={hint} className={cn(!label && 'space-y-0', containerClassName)}>
      <div className="relative">
        {Icon ? <Icon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" /> : null}
        <input
          id={inputId}
          className={cn(
            'h-9.5 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink shadow-sm transition-all placeholder:text-muted/70 hover:border-line-strong focus:border-brand focus:ring-3 focus:ring-brand/12 focus:outline-none disabled:bg-soft disabled:text-muted',
            Icon && 'pl-9',
            error && 'border-danger focus:border-danger focus:ring-danger/12',
            className,
          )}
          aria-invalid={Boolean(error)}
          {...props}
        />
      </div>
    </Field>
  )
}

interface SelectInputProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  containerClassName?: string
}

export function SelectInput({ label, error, className, containerClassName, id, children, ...props }: SelectInputProps) {
  const selectId = id ?? props.name
  return (
    <Field label={label ?? ''} htmlFor={selectId} error={error} className={cn(!label && 'space-y-0', containerClassName)}>
      <div className="relative">
        <select
          id={selectId}
          className={cn(
            'h-9.5 w-full appearance-none rounded-lg border border-line bg-surface pr-8 pl-3 text-[13px] font-medium text-ink shadow-sm transition-all hover:border-line-strong focus:border-brand focus:ring-3 focus:ring-brand/12 focus:outline-none',
            error && 'border-danger',
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted" />
      </div>
    </Field>
  )
}

interface TextareaInputProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  hint?: string
}

export function TextareaInput({ label, error, hint, className, id, ...props }: TextareaInputProps) {
  const textareaId = id ?? props.name
  return (
    <Field label={label ?? ''} htmlFor={textareaId} error={error} hint={hint} className={cn(!label && 'space-y-0')}>
      <textarea
        id={textareaId}
        className={cn(
          'w-full resize-none rounded-lg border border-line bg-surface px-3 py-2 text-[13px] text-ink shadow-sm transition-all placeholder:text-muted/70 hover:border-line-strong focus:border-brand focus:ring-3 focus:ring-brand/12 focus:outline-none',
          error && 'border-danger',
          className,
        )}
        {...props}
      />
    </Field>
  )
}
