'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { signUp, type AuthFormState } from '@/app/auth/actions'

const initialState: AuthFormState = {}

const fields = [
  { name: 'name', label: 'Name', type: 'text', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password' },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password' }
] as const

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUp, initialState)

  return (
    <form action={formAction} className="flex w-full max-w-sm flex-col gap-4">
      <h1 className="text-2xl font-semibold">Create an account</h1>

      {fields.map((field) => (
        <label key={field.name} className="flex flex-col gap-1">
          {field.label}
          <input
            name={field.name}
            type={field.type}
            required
            autoComplete={field.autoComplete}
            className="rounded border px-3 py-2"
          />
          {state.fieldErrors?.[field.name] && (
            <span className="text-sm text-red-600">{state.fieldErrors[field.name]?.[0]}</span>
          )}
        </label>
      ))}

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button type="submit" disabled={pending} className="rounded bg-black px-3 py-2 text-white disabled:opacity-50">
        {pending ? 'Creating account…' : 'Sign up'}
      </button>

      <p className="text-sm">
        Already have an account? <Link href="/auth/sign-in" className="underline">Sign in</Link>
      </p>
    </form>
  )
}
