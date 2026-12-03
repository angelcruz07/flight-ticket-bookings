import { Suspense } from 'react'
import { AuthShell } from '../_components/auth-shell'
import { RedirectIfSignedIn } from '../_components/redirect-if-signed-in'
import { SignUpForm } from './sign-up-form'

export default function SignUpPage() {
  return (
    <AuthShell>
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <SignUpForm />
    </AuthShell>
  )
}
