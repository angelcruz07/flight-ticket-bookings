'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useActionState } from 'react'
import { authHref } from '@/app/_lib/return-path'
import { signUp, type AuthFormState } from '@/app/auth/actions'
import { FormError } from '../_components/form-error'
import { GuestLink } from '../_components/guest-link'
import { SubmitButton } from '../_components/submit-button'
import { TextField } from '../_components/text-field'

const initialState: AuthFormState = {}

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUp, initialState)
  const returnTo = useSearchParams().get('returnTo')
  const errorFor = (field: string) => state.fieldErrors?.[field]?.[0]

  return (
    <>
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500 sm:text-xs sm:tracking-[0.3em]">
        Nuevo pasajero
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-balance text-white">Crea una cuenta</h1>
      <p className="mt-2 text-sm text-slate-400">Cualquier asiento que tengas como invitado pasa a tu cuenta.</p>

      <form action={formAction} noValidate className="mt-7 flex flex-col gap-5">
        {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
        <FormError message={state.error} />
        <TextField name="name" label="Nombre" autoComplete="name" error={errorFor('name')} />
        <TextField name="email" label="Correo" type="email" autoComplete="email" error={errorFor('email')} />
        <TextField
          name="password"
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          error={errorFor('password')}
        />
        <TextField
          name="confirmPassword"
          label="Confirmar contraseña"
          type="password"
          autoComplete="new-password"
          error={errorFor('confirmPassword')}
        />
        <SubmitButton pending={pending} idleLabel="Crear cuenta" pendingLabel="Creando la cuenta…" />
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        ¿Ya tienes cuenta?{' '}
        <Link
          href={authHref('/auth/sign-in', returnTo)}
          className="rounded font-medium text-sodium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sodium"
        >
          Iniciar sesión
        </Link>
      </p>
      <GuestLink />
    </>
  )
}
