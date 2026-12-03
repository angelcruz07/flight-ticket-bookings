import { WarningCircleIcon } from '@phosphor-icons/react/ssr'

export function FormError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
      <WarningCircleIcon className="mt-0.5 size-4 shrink-0" weight="fill" aria-hidden />
      {message}
    </p>
  )
}
