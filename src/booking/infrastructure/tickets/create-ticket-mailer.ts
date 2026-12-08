import nodemailer from 'nodemailer'
import type { ITicketMailer } from '@/src/booking/application/services/ticket-mailer.interface'
import type { BoardingPass } from '@/src/booking/entities/models/boarding-pass'
import { renderTicketEmail } from '@/src/booking/infrastructure/tickets/ticket-email'

type Env = Record<string, string | undefined>

export function createTicketMailer(env: Env): ITicketMailer {
  const resendKey = env.RESEND_API_KEY?.trim()
  // Resend only accepts a verified domain, or onboarding@resend.dev while the account is in test mode.
  const from =
    env.TICKET_FROM?.trim() ||
    (resendKey
      ? 'Salidas nocturnas <onboarding@resend.dev>'
      : 'Salidas nocturnas <boletos@salidasnocturnas.test>')
  if (resendKey) return new ResendTicketMailer(resendKey, from)

  const host = env.SMTP_HOST?.trim()
  if (host) {
    const port = Number(env.SMTP_PORT ?? '587')
    return new SmtpTicketMailer({
      host,
      port: Number.isFinite(port) && port > 0 ? port : 587,
      user: env.SMTP_USER?.trim() || undefined,
      pass: env.SMTP_PASS,
      from
    })
  }

  return new UnconfiguredTicketMailer()
}

class UnconfiguredTicketMailer implements ITicketMailer {
  readonly configured = false

  async send(): Promise<void> {
    throw new Error('Ticket email is not configured')
  }
}

class SmtpTicketMailer implements ITicketMailer {
  readonly configured = true
  private readonly transport

  constructor(private readonly options: { host: string; port: number; user?: string; pass?: string; from: string }) {
    this.transport = nodemailer.createTransport({
      host: options.host,
      port: options.port,
      secure: options.port === 465,
      auth: options.user ? { user: options.user, pass: options.pass ?? '' } : undefined
    })
  }

  async send(ticket: BoardingPass, pdf: Uint8Array): Promise<void> {
    const message = renderTicketEmail(ticket)
    await this.transport.sendMail({
      from: this.options.from,
      to: ticket.email,
      subject: message.subject,
      html: message.html,
      text: message.text,
      attachments: [
        {
          filename: message.filename,
          content: Buffer.from(pdf),
          contentType: 'application/pdf'
        }
      ]
    })
  }
}

class ResendTicketMailer implements ITicketMailer {
  readonly configured = true

  constructor(
    private readonly apiKey: string,
    private readonly from: string
  ) {}

  async send(ticket: BoardingPass, pdf: Uint8Array): Promise<void> {
    const message = renderTicketEmail(ticket)
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: this.from,
        to: [ticket.email],
        subject: message.subject,
        html: message.html,
        text: message.text,
        attachments: [{ filename: message.filename, content: Buffer.from(pdf).toString('base64') }]
      })
    })

    if (!response.ok) {
      const detail = await response.text()
      throw new Error(`Ticket email was rejected (${response.status}) ${detail.slice(0, 300)}`)
    }
  }
}
