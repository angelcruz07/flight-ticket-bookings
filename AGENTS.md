<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Componentes

Los componentes de React se nombran en PascalCase (UpperCamelCase). El archivo va en kebab-case.

```tsx
// sign-in-form.tsx
export function SignInForm() {}
```

- Un componente por archivo. El nombre del export coincide con el archivo: `sign-in-form.tsx` exporta `SignInForm`.
- Las páginas de `app/` pueden usar `export default` (`SignInPage`). El resto de componentes usa export nombrado.

## Arquitectura hexagonal

Cada contexto vive en `src/<contexto>/` (hoy `src/auth`). `src/shared` es solo para código sin contexto. `app/` es la UI de Next.js y no contiene reglas de negocio.

| Capa | Ruta | Puede hacer | No puede importar |
| --- | --- | --- | --- |
| Dominio | `entities/models`, `entities/errors` | Modelos y errores de dominio | `application`, `infrastructure`, `interface-adapters`, `di`, `app` |
| Aplicación | `application/use-cases`, `application/**/*.interface.ts` | Casos de uso y puertos (`IUsersRepository`, `IAuthenticationService`) | `infrastructure`, `interface-adapters`, `di`, `app`, Prisma, Better Auth, Next |
| Adaptadores de entrada | `interface-adapters/controllers` | Validar entrada y llamar un caso de uso | `infrastructure`, `di`, `app`, Prisma, Better Auth |
| Adaptadores de salida | `infrastructure/` | Implementar un puerto | `interface-adapters`, `di`, `app` |
| Composición | `di/container.ts` | Atar cada puerto a su adaptador concreto | — |
| UI | `app/` | Render y server actions | Casos de uso, repositorios, Prisma, Better Auth. Solo entra por `di/container` |

La dependencia apunta hacia dentro: la UI llama al container, el controller llama al caso de uso, el caso de uso depende de un puerto, y el adaptador se inyecta solo en `di/container.ts`.

```ts
// app/auth/actions.ts
await authContainer.signInController({ email, password })

// src/auth/di/container.ts — único lugar que conoce el adaptador concreto
const authenticationService = new BetterAuthAuthenticationService(auth)
```

- Un caso de uso nuevo recibe sus puertos por parámetro y no instancia Prisma, Better Auth ni repositorios.
- Un adaptador nuevo implementa la interfaz del puerto y se registra en el container de su contexto.
- Los controllers no devuelven modelos de Prisma ni llaman al framework de auth.

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
