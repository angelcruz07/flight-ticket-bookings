import type { BoardingPass } from '@/src/booking/entities/models/boarding-pass'
import { presentBoardingPass } from '@/src/booking/infrastructure/tickets/present-boarding-pass'

export interface TicketEmail {
  subject: string
  html: string
  text: string
  filename: string
}

export function renderTicketEmail(ticket: BoardingPass): TicketEmail {
  const pass = presentBoardingPass(ticket)
  const subject = oneLine(`Tu pase de abordar · ${pass.flightCode} · asiento ${pass.seatLabel}`)
  const text = [
    `Hola ${pass.greetingName},`,
    '',
    `Tu lugar en el vuelo ${pass.flightCode} ya está confirmado. El pase va adjunto en PDF.`,
    '',
    `${pass.origin} → ${pass.destination}`,
    `Asiento ${pass.seatLabel}`,
    `Salida: ${pass.departureDate}, ${pass.departureTime}`,
    `Llegada: ${pass.arrivalDate}, ${pass.arrivalTime}`,
    `Duración: ${pass.duration}`,
    `Total: ${pass.price}`,
    `Reserva: ${pass.reference}`,
    '',
    'Salidas nocturnas'
  ].join('\n')

  return { subject, text, filename: pass.filename, html: htmlFor(pass) }
}

function htmlFor(pass: ReturnType<typeof presentBoardingPass>): string {
  const e = escapeHtml
  return `<!DOCTYPE html>
<html lang="es">
<body style="margin:0;padding:0;background:#ece7dc;">
  <div style="display:none;max-height:0;overflow:hidden;">Tu asiento ${e(pass.seatLabel)} en el vuelo ${e(pass.flightCode)} está confirmado.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ece7dc;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:560px;max-width:560px;background:#070b14;border-radius:28px;overflow:hidden;">
          <tr><td style="height:8px;background:#f5a524;font-size:0;line-height:0;">&nbsp;</td></tr>
          <tr>
            <td style="padding:28px 32px 8px;font-family:Georgia,'Times New Roman',serif;letter-spacing:3px;font-size:12px;color:#f5a524;">
              SALIDAS NOCTURNAS
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px 4px;font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:1.2;color:#ffffff;">
              Pase de abordar
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px 24px;font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#5eead4;">
              Vuelo confirmado
            </td>
          </tr>
          <tr>
            <td style="padding:0 24px 8px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#10182c;border-radius:20px;">
                <tr>
                  <td style="padding:22px 22px 8px;font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:2px;color:#94a3b8;">RUTA</td>
                  <td style="padding:22px 22px 8px;font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:2px;color:#070b14;text-align:right;">
                    <span style="background:#f5a524;border-radius:999px;padding:4px 10px;">ASIENTO ${e(pass.seatLabel)}</span>
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding:4px 22px 0;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;color:#ffffff;">
                    ${e(pass.origin)}
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding:2px 22px 0;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;color:#f5a524;">
                    ${e(pass.destination)}
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding:14px 22px 22px;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#5eead4;">
                    Vuelo ${e(pass.flightCode)} · ${e(pass.duration)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 24px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  ${fact('Pasajero', [pass.passengerName])}
                  ${fact('Salida', [pass.departureDate, pass.departureTime])}
                </tr>
                <tr>
                  ${fact('Llegada', [pass.arrivalDate, pass.arrivalTime])}
                  ${fact('Total', [pass.price])}
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 32px 28px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#94a3b8;">
              Reserva ${e(pass.reference)}<br>
              Hola ${e(pass.greetingName)}, el pase en PDF va adjunto. Los horarios están en UTC.
            </td>
          </tr>
          <tr><td style="height:8px;background:#f5a524;font-size:0;line-height:0;">&nbsp;</td></tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

function fact(label: string, lines: string[]): string {
  const value = lines.map((line) => escapeHtml(line)).join('<br>')
  return `<td width="50%" valign="top" style="padding:12px 8px;font-family:Arial,Helvetica,sans-serif;">
    <div style="font-size:11px;letter-spacing:2px;color:#94a3b8;">${escapeHtml(label).toUpperCase()}</div>
    <div style="margin-top:4px;font-size:15px;line-height:1.4;color:#ffffff;">${value}</div>
  </td>`
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim()
}
