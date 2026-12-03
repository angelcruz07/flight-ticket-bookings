'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { signIn, type AuthFormState } from '@/app/auth/actions'

const initialState: AuthFormState = {}

export function SignInForm() {
  const [state, formAction, pending] = useActionState(signIn, initialState)

  return (
    <form action={formAction} className="flex w-full max-w-sm flex-col gap-4">
      <h1 className="text-2xl font-semibold">Sign in</h1>

      <label className="flex flex-col gap-1">
        Email
        <input name="email" type="email" required autoComplete="email" className="rounded border px-3 py-2" />
        {state.fieldErrors?.email && <span className="text-sm text-red-600">{state.fieldErrors.email[0]}</span>}
      </label>

      <label className="flex flex-col gap-1">
        Password
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="rounded border px-3 py-2"
        />
        {state.fieldErrors?.password && (
          <span className="text-sm text-red-600">{state.fieldErrors.password[0]}</span>
        )}
      </label>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button type="submit" disabled={pending} className="rounded bg-black px-3 py-2 text-white disabled:opacity-50">
        {pending ? 'Signing in…' : 'Sign in'}
      </button>

      <p className="text-sm">
        No account? <Link href="/auth/sign-up" className="underline">Sign up</Link>
      </p>
    </form>
  )
}
