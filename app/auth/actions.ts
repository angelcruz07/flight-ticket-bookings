'use server'

import { redirect } from 'next/navigation'
import { authContainer } from '@/src/auth/di/container'
import {
  AuthenticationError,
  UnauthenticatedError,
  UserAlreadyExistsError
} from '@/src/auth/entities/errors/auth.errors'
import { InputParseError } from '@/src/shared/entities/errors/common.errors'
import { safeReturnPath } from '@/app/_lib/return-path'

export type AuthFormState = {
  error?: string
  fieldErrors?: Record<string, string[] | undefined>
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  try {
    await authContainer.signUpController({
      name: formData.get('name')?.toString(),
      email: formData.get('email')?.toString(),
      password: formData.get('password')?.toString(),
      confirmPassword: formData.get('confirmPassword')?.toString()
    })
  } catch (error) {
    if (error instanceof InputParseError) {
      return { error: error.message, fieldErrors: error.fieldErrors }
    }
    if (error instanceof UserAlreadyExistsError) {
      return { error: error.message }
    }
    console.error(error)
    return { error: 'Something went wrong. Please try again.' }
  }

  redirect(safeReturnPath(formData.get('returnTo')))
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  try {
    await authContainer.signInController({
      email: formData.get('email')?.toString(),
      password: formData.get('password')?.toString()
    })
  } catch (error) {
    if (error instanceof InputParseError) {
      return { error: error.message, fieldErrors: error.fieldErrors }
    }
    if (error instanceof AuthenticationError) {
      return { error: error.message }
    }
    console.error(error)
    return { error: 'Something went wrong. Please try again.' }
  }

  redirect(safeReturnPath(formData.get('returnTo')))
}

export async function signOut(): Promise<void> {
  try {
    await authContainer.signOutController()
  } catch (error) {
    if (!(error instanceof UnauthenticatedError)) throw error
  }

  redirect('/auth/sign-in')
}
