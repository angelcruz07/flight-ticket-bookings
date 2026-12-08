import { z } from 'zod'
import { UnauthenticatedError } from '@/src/auth/entities/errors/auth.errors'
import type { IGetTicketPdfUseCase } from '@/src/booking/application/use-cases/get-ticket-pdf.use-case'
import { BookingNotFoundError } from '@/src/booking/entities/errors/booking.errors'

export type TicketPdfResponse =
  | { status: 200; filename: string; pdf: Uint8Array }
  | { status: 400 | 401 | 404 }

export type IGetTicketPdfController = ReturnType<typeof getTicketPdfController>

export const getTicketPdfController =
  (getTicketPdfUseCase: IGetTicketPdfUseCase) =>
  async (bookingId: string): Promise<TicketPdfResponse> => {
    const parsed = z.cuid().safeParse(bookingId)
    if (!parsed.success) return { status: 400 }

    try {
      const file = await getTicketPdfUseCase(parsed.data)
      return { status: 200, filename: file.filename, pdf: file.pdf }
    } catch (error) {
      if (error instanceof UnauthenticatedError) return { status: 401 }
      if (error instanceof BookingNotFoundError) return { status: 404 }
      throw error
    }
  }
