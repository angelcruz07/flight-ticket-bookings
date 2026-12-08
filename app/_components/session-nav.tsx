import { signOut } from '@/app/auth/actions'
import { authContainer } from '@/src/auth/di/container'
import { SignInLink } from './sign-in-link'

const linkClass =
  'font-mono text-[11px] uppercase tracking-widest text-slate-400 transition-colors hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sodium sm:text-xs'

// Reads the session, so render it inside <Suspense> (cacheComponents).
export async function SessionNav() {
  const current = await authContainer.authenticationService.getSession()

  if (!current) {
    return (
      <SignInLink className={linkClass} />
    )
  }

  if (current.user.isAnonymous) {
    return (
      <div className="flex max-w-full flex-wrap items-center justify-end gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-widest sm:text-xs">
        <span className="text-slate-500">Invitado</span>
        <SignInLink className={linkClass} />
      </div>
    )
  }

  return (
    <div className="flex max-w-full flex-wrap items-center justify-end gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-widest sm:text-xs">
      <span className="max-w-24 truncate text-slate-400 sm:max-w-32">{current.user.name}</span>
      <form action={signOut}>
        <button type="submit" className={`${linkClass} cursor-pointer`}>
          Cerrar sesión
        </button>
      </form>
    </div>
  )
}
