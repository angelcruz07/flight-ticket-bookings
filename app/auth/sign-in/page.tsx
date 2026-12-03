import { Suspense } from 'react'
import { RedirectIfSignedIn } from '../_components/redirect-if-signed-in'
import { SignInForm } from './sign-in-form'

export default function SignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <SignInForm />
    </main>
  )
}
