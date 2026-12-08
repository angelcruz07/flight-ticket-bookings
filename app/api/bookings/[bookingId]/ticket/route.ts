import { bookingContainer } from '@/src/booking/di/container'

// The session is the authentication. Guests can download their own confirmed pass.
export async function GET(request: Request, context: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await context.params
  const result = await bookingContainer.getTicketPdfController(bookingId)

  if (result.status === 200) {
    return new Response(Buffer.from(result.pdf), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${result.filename}"`,
        'Cache-Control': 'private, no-store'
      }
    })
  }

  if (result.status === 401) {
    const signIn = new URL('/auth/sign-in', request.url)
    signIn.searchParams.set('returnTo', `/api/bookings/${bookingId}/ticket`)
    return Response.redirect(signIn)
  }

  if (result.status === 404) {
    return new Response('No encontramos esta reserva', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    })
  }

  return new Response('La reserva no es válida', {
    status: 400,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  })
}
