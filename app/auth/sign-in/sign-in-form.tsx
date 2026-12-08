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
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500 sm:text-xs sm:tracking-[0.3em]">
        Qué gusto verte
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">Iniciar sesión</h1>
      <p className="mt-2 text-sm text-slate-400">Tus asientos reservados y tus reservas te estarán esperando.</p>

      <form action={formAction} noValidate className="mt-7 flex flex-col gap-5">
        {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
        <FormError message={state.error} />
        <TextField name="email" label="Correo" type="email" autoComplete="email" error={state.fieldErrors?.email?.[0]} />
        <TextField
          name="password"
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          error={state.fieldErrors?.password?.[0]}
        />
        <SubmitButton pending={pending} idleLabel="Iniciar sesión" pendingLabel="Iniciando sesión…" />
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        ¿No tienes cuenta?{' '}
        <Link
          href={authHref('/auth/sign-up', returnTo)}
          className="rounded font-medium text-sodium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sodium"
        >
          Crear una
        </Link>
      </p>
      <GuestLink />
    </>
  )
}
