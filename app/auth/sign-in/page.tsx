import { Suspense } from 'react'
import { AuthShell } from '../_components/auth-shell'
import { RedirectIfSignedIn } from '../_components/redirect-if-signed-in'
import { SignInForm } from './sign-in-form'

export default function SignInPage() {
  return (
    <AuthShell>
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <SignInForm />
    </AuthShell>
  )
}
