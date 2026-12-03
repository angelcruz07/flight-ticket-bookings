'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useActionState } from 'react'
import { authHref } from '@/app/_lib/return-path'
import { signIn, type AuthFormState } from '@/app/auth/actions'
import { FormError } from '../_components/form-error'
import { GuestLink } from '../_components/guest-link'
import { SubmitButton } from '../_components/submit-button'
import { TextField } from '../_components/text-field'

const initialState: AuthFormState = {}

export function SignInForm() {
  const [state, formAction, pending] = useActionState(signIn, initialState)
  const returnTo = useSearchParams().get('returnTo')

  return (
    <>
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-slate-500">Welcome back</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">Sign in</h1>
      <p className="mt-2 text-sm text-slate-400">Your held seats and bookings will be waiting.</p>

      <form action={formAction} noValidate className="mt-7 flex flex-col gap-5">
        {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
        <FormError message={state.error} />
        <TextField name="email" label="Email" type="email" autoComplete="email" error={state.fieldErrors?.email?.[0]} />
        <TextField
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          error={state.fieldErrors?.password?.[0]}
        />
        <SubmitButton pending={pending} idleLabel="Sign in" pendingLabel="Signing in…" />
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        No account?{' '}
        <Link
          href={authHref('/auth/sign-up', returnTo)}
          className="rounded font-medium text-sodium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sodium"
        >
          Create one
        </Link>
      </p>
      <GuestLink />
    </>
  )
}
