import { Suspense } from 'react'
import { RedirectIfSignedIn } from '../_components/redirect-if-signed-in'
import { SignUpForm } from './sign-up-form'

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <SignUpForm />
    </main>
  )
}
