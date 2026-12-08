'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { authHref } from '@/app/_lib/return-path'

// Sends the visitor back to the page they were on once they sign in.
export function SignInLink({ className }: { className: string }) {
  const pathname = usePathname()
  return (
    <Link href={authHref('/auth/sign-in', pathname)} className={className}>
      Iniciar sesión
    </Link>
  )
}
