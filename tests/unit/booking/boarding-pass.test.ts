import { describe, expect, test } from 'bun:test'
import type { ITicketDocument } from '@/src/booking/application/services/ticket-document.interface'
import type { ITicketMailer } from '@/src/booking/application/services/ticket-mailer.interface'
import type { ITicketsRepository } from '@/src/booking/application/repositories/tickets.repository.interface'
import { deliverTicketUseCase } from '@/src/booking/application/use-cases/deliver-ticket.use-case'
import type { BoardingPass } from '@/src/booking/entities/models/boarding-pass'
import { createTicketMailer } from '@/src/booking/infrastructure/tickets/create-ticket-mailer'
import { renderBoardingPassPdf } from '@/src/booking/infrastructure/tickets/pdf-ticket-document'
import { presentBoardingPass } from '@/src/booking/infrastructure/tickets/present-boarding-pass'
import { renderTicketEmail } from '@/src/booking/infrastructure/tickets/ticket-email'

const ticket: BoardingPass = {
  bookingId: 'cmxe0yr8v00037glvq0pbo4yr',
  passengerName: 'Angel <Cruz>',
  email: 'angel@example.com',
  flightCode: 'FB505',
  origin: 'Mexico City',
  destination: 'New York',
  departsAt: new Date('2027-03-01T08:00:00Z'),
  arrivesAt: new Date('2027-03-01T14:30:00Z'),
  seatLabel: '1B',
  amountCents: 89000,
  currency: 'usd'
}

describe('boarding pass', () => {
  test('uses the email when the guest still has the anonymous name', () => {
    expect(presentBoardingPass({ ...ticket, passengerName: 'Anonymous', email: 'ada@example.com' })).toMatchObject({
      passengerName: 'ada',
      greetingName: 'ada'
    })
  })

  test('prints the flight in Spanish, UTC, and a safe file name', () => {
    expect(presentBoardingPass(ticket)).toMatchObject({
      greetingName: 'Angel',
      departureDate: 'lun 1 mar 2027',
      departureTime: '08:00 UTC',
      arrivalTime: '14:30 UTC',
      duration: '6h 30m',
      price: '$890.00',
      filename: 'pase-FB505-1B.pdf'
    })
  })

  test('the email carries the route and escapes the passenger name', () => {
    const email = renderTicketEmail(ticket)

    expect(email.subject).toBe('Tu pase de abordar · FB505 · asiento 1B')
    expect(email.html).toContain('Mexico City')
    expect(email.html).toContain('Angel &lt;Cruz&gt;')
    expect(email.html).not.toContain('Angel <Cruz>')
    expect(email.text).toContain('FB505')
    expect(email.filename).toBe('pase-FB505-1B.pdf')
  })

  test('renders a PDF document', async () => {
    const pdf = await renderBoardingPassPdf(ticket)

    expect(Buffer.from(pdf).subarray(0, 5).toString()).toBe('%PDF-')
    expect(pdf.byteLength).toBeGreaterThan(1500)
  })

  test('stays off until Resend or SMTP is configured', () => {
    expect(createTicketMailer({}).configured).toBe(false)
    expect(createTicketMailer({ SMTP_HOST: 'localhost', SMTP_PORT: '1025' }).configured).toBe(true)
    expect(createTicketMailer({ RESEND_API_KEY: 're_test', SMTP_HOST: 'localhost' }).configured).toBe(true)
  })
})

describe('deliverTicketUseCase', () => {
  function setup(options: { configured?: boolean; ticket?: BoardingPass | null; fail?: boolean } = {}) {
    const claimed: string[] = []
    const released: string[] = []
    const sent: string[] = []
    const tickets: ITicketsRepository = {
      async claimUnsent(paymentIntentId) {
        claimed.push(paymentIntentId)
        return options.ticket === undefined ? ticket : options.ticket
      },
      async claimUnsentBooking() {
        return options.ticket === undefined ? ticket : options.ticket
      },
      async releaseClaim(bookingId) {
        released.push(bookingId)
      },
      async findOwnedConfirmed() {
        return options.ticket ?? null
      }
    }
    const document: ITicketDocument = {
      async render() {
        return new Uint8Array([1, 2, 3])
      }
    }
    const mailer: ITicketMailer = {
      configured: options.configured ?? true,
      async send(pass) {
        if (options.fail) throw new Error('smtp down')
        sent.push(pass.email)
      }
    }
    return { deliver: deliverTicketUseCase(tickets, document, mailer), claimed, released, sent }
  }

  test('does nothing when email is not configured', async () => {
    const { deliver, claimed } = setup({ configured: false })

    await deliver('pi_1')

    expect(claimed).toEqual([])
  })

  test('sends the claimed pass once', async () => {
    const { deliver, sent, released } = setup()

    await deliver('pi_1')

    expect(sent).toEqual(['angel@example.com'])
    expect(released).toEqual([])
  })

  test('skips a pass that was already claimed', async () => {
    const { deliver, sent } = setup({ ticket: null })

    await deliver('pi_1')

    expect(sent).toEqual([])
  })

  test('gives the claim back when the send fails', async () => {
    const { deliver, released } = setup({ fail: true })

    await expect(deliver('pi_1')).rejects.toThrow('smtp down')
    expect(released).toEqual([ticket.bookingId])
  })
})
