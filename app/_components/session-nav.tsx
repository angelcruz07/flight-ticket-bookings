import { signOut } from '@/app/auth/actions'
import { authContainer } from '@/src/auth/di/container'
import { SignInLink } from './sign-in-link'

const linkClass =
  'font-mono text-xs uppercase tracking-widest text-slate-400 transition-colors hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sodium'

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
      <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest">
        <span className="text-slate-500">Guest</span>
        <SignInLink className={linkClass} />
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest">
      <span className="max-w-32 truncate text-slate-400">{current.user.name}</span>
      <form action={signOut}>
        <button type="submit" className={`${linkClass} cursor-pointer`}>
          Sign out
        </button>
      </form>
    </div>
  )
}
