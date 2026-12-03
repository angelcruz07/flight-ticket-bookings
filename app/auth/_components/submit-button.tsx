import { SpinnerGapIcon } from '@phosphor-icons/react/ssr'

export function SubmitButton({ pending, idleLabel, pendingLabel }: { pending: boolean; idleLabel: string; pendingLabel: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className="press flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-sodium px-6 py-3 text-sm font-semibold text-ink hover:bg-sodium-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium disabled:cursor-wait disabled:opacity-70"
    >
      {pending && <SpinnerGapIcon className="auth-spinner size-4" aria-hidden />}
      <span role="status" aria-live="polite">
        {pending ? pendingLabel : idleLabel}
      </span>
    </button>
  )
}
