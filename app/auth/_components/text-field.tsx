'use client'

import { useId, useState } from 'react'
import { EyeIcon, EyeSlashIcon, WarningCircleIcon } from '@phosphor-icons/react'

type TextFieldProps = {
  name: string
  label: string
  type?: 'text' | 'email' | 'password'
  autoComplete: string
  error?: string
}

// Labelled input with an inline error. Password fields get a visibility toggle.
export function TextField({ name, label, type = 'text', autoComplete, error }: TextFieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate-300">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={isPassword && visible ? 'text' : type}
          required
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`w-full rounded-xl border bg-white/5 px-4 py-3 text-base text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium ${
            error ? 'border-rose-400/70' : 'border-white/10 hover:border-white/20'
          } ${isPassword ? 'pr-12' : ''}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={visible}
            className="press absolute inset-y-0 right-1 my-auto flex size-10 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-sodium"
          >
            {visible ? <EyeSlashIcon className="size-5" /> : <EyeIcon className="size-5" />}
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} className="flex items-center gap-1.5 text-sm text-rose-300">
          <WarningCircleIcon className="size-4 shrink-0" weight="fill" aria-hidden />
          {error}
        </p>
      )}
    </div>
  )
}
