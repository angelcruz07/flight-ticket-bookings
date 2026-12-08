import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from 'pdf-lib'
import type { ITicketDocument } from '@/src/booking/application/services/ticket-document.interface'
import type { BoardingPass } from '@/src/booking/entities/models/boarding-pass'
import { presentBoardingPass } from '@/src/booking/infrastructure/tickets/present-boarding-pass'

const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89

const ink = rgb(7 / 255, 11 / 255, 20 / 255)
const raised = rgb(16 / 255, 24 / 255, 42 / 255)
const sodium = rgb(245 / 255, 165 / 255, 36 / 255)
const signal = rgb(94 / 255, 234 / 255, 212 / 255)
const paper = rgb(1, 1, 1)
const mist = rgb(148 / 255, 163 / 255, 184 / 255)

// Code 39 patterns: n = narrow, w = wide. Each symbol is bar, space, bar…
const CODE39: Record<string, string> = {
  '*': 'nwnnwnwnn',
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwnnnnnw',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnwnnnww',
  O: 'wnnwnnnwn',
  P: 'nnwwnnnwn',
  Q: 'nnnnnwnww',
  R: 'wnnnnwnwn',
  S: 'nnwnnwnwn',
  T: 'nnnwnwnwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn'
}

const STARS: [number, number, number][] = [
  [48, 800, 1.3],
  [92, 778, 0.7],
  [150, 808, 1],
  [210, 786, 0.6],
  [280, 804, 1.2],
  [360, 774, 0.8],
  [430, 798, 1.1],
  [500, 782, 0.6],
  [548, 806, 1],
  [70, 748, 0.5],
  [530, 746, 0.7]
]

export class PdfTicketDocument implements ITicketDocument {
  async render(ticket: BoardingPass): Promise<Uint8Array> {
    return renderBoardingPassPdf(ticket)
  }
}

export async function renderBoardingPassPdf(ticket: BoardingPass): Promise<Uint8Array> {
  const pass = presentBoardingPass(ticket)
  const doc = await PDFDocument.create()
  doc.setTitle(`Pase ${pass.flightCode} · ${pass.seatLabel}`)
  doc.setAuthor('Salidas nocturnas')
  doc.setSubject('Pase de abordar')

  const page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT])
  const serif = await doc.embedFont(StandardFonts.TimesRomanBold)
  const serifBody = await doc.embedFont(StandardFonts.TimesRoman)
  const sans = await doc.embedFont(StandardFonts.Helvetica)
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold)
  const mono = await doc.embedFont(StandardFonts.Courier)

  page.drawRectangle({ x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT, color: ink })
  page.drawRectangle({ x: 0, y: PAGE_HEIGHT - 10, width: PAGE_WIDTH, height: 10, color: sodium })
  page.drawRectangle({ x: 0, y: 0, width: PAGE_WIDTH, height: 10, color: sodium })

  for (const [x, y, radius] of STARS) {
    page.drawCircle({ x, y, size: radius, color: radius > 1 ? sodium : paper, opacity: radius > 1 ? 0.85 : 0.45 })
  }

  drawTracked(page, 'SALIDAS NOCTURNAS', PAGE_WIDTH / 2, 742, sans, 11, sodium, 2.4)
  drawCentered(page, 'Pase de abordar', PAGE_WIDTH / 2, 700, serif, 32, paper)
  drawCentered(page, 'Vuelo confirmado', PAGE_WIDTH / 2, 674, sans, 11, signal, 0)

  const cardX = 32
  const cardY = 430
  const cardW = PAGE_WIDTH - 64
  const cardH = 220
  page.drawRectangle({
    x: cardX,
    y: cardY,
    width: cardW,
    height: cardH,
    color: raised,
    borderColor: rgb(1, 1, 1),
    borderWidth: 0.75,
    borderOpacity: 0.14
  })

  drawLabel(page, 'Ruta', cardX + 24, cardY + cardH - 36, sans, mist)
  const originY = cardY + cardH - 78
  const destY = cardY + cardH - 132
  page.drawCircle({ x: cardX + 28, y: originY + 5, size: 4.5, color: sodium })
  page.drawLine({
    start: { x: cardX + 28, y: originY - 6 },
    end: { x: cardX + 28, y: destY + 16 },
    thickness: 1.25,
    color: sodium,
    opacity: 0.8
  })
  page.drawCircle({ x: cardX + 28, y: destY + 5, size: 4.5, color: signal })
  drawFitted(page, pass.origin.toUpperCase(), cardX + 44, originY, serif, 22, paper, 280)
  drawFitted(page, pass.destination.toUpperCase(), cardX + 44, destY, serif, 22, sodium, 280)

  drawLabel(page, 'Vuelo', cardX + 24, cardY + 52, sans, mist)
  const flightCode = pdfSafe(pass.flightCode)
  page.drawText(flightCode, { x: cardX + 24, y: cardY + 26, size: 18, font: sansBold, color: signal })
  page.drawText(pdfSafe(pass.duration), {
    x: cardX + 24 + sansBold.widthOfTextAtSize(flightCode, 18) + 12,
    y: cardY + 29,
    size: 12,
    font: sans,
    color: mist
  })

  const plaqueW = 132
  const plaqueH = 132
  const plaqueX = cardX + cardW - 24 - plaqueW
  const plaqueY = cardY + 44
  page.drawRectangle({ x: plaqueX, y: plaqueY, width: plaqueW, height: plaqueH, color: sodium })
  drawCentered(page, 'ASIENTO', plaqueX + plaqueW / 2, plaqueY + 96, sans, 9, ink, 1.6)
  drawFitted(
    page,
    pass.seatLabel.toUpperCase(),
    plaqueX + 10,
    plaqueY + 48,
    sansBold,
    36,
    ink,
    plaqueW - 20,
    true
  )

  const facts = [
    { label: 'Pasajero', lines: [pass.passengerName] },
    { label: 'Salida', lines: [pass.departureDate, pass.departureTime] },
    { label: 'Llegada', lines: [pass.arrivalDate, pass.arrivalTime] },
    { label: 'Total', lines: [pass.price] }
  ]
  const gap = 12
  const cellW = (cardW - gap) / 2
  const cellH = 78
  const gridY = 248
  facts.forEach((fact, index) => {
    const column = index % 2
    const row = Math.floor(index / 2)
    const x = cardX + column * (cellW + gap)
    const y = gridY + (1 - row) * (cellH + gap)
    page.drawRectangle({ x, y, width: cellW, height: cellH, color: raised })
    drawLabel(page, fact.label, x + 16, y + cellH - 22, sans, mist)
    fact.lines.forEach((line, lineIndex) => {
      drawFitted(page, line, x + 16, y + cellH - 46 - lineIndex * 16, lineIndex === 0 ? sansBold : sans, 12, paper, cellW - 32)
    })
  })

  const plateY = 78
  const plateH = 148
  page.drawRectangle({ x: cardX, y: plateY, width: cardW, height: plateH, color: paper })
  const code = `${pass.flightCode}${pass.seatLabel}`
  drawBarcode(page, code, cardX + 28, plateY + 58, cardW - 56, 62)
  drawCentered(page, pass.reference, PAGE_WIDTH / 2, plateY + 36, mono, 9, ink, 0)
  drawCentered(page, 'Presenta este pase en el aeropuerto. Horarios en UTC.', PAGE_WIDTH / 2, plateY + 18, serifBody, 9, rgb(0.28, 0.32, 0.4), 0)

  return doc.save()
}

function drawBarcode(page: PDFPage, value: string, x: number, y: number, width: number, height: number) {
  const symbols = ['*', ...value.toUpperCase().replace(/[^A-Z0-9]/g, ''), '*']
  const pattern = symbols.map((symbol) => CODE39[symbol] ?? '').join('n')
  if (!pattern) return

  let units = 0
  for (const item of pattern) units += item === 'w' ? 3 : 1
  const unit = width / units
  let cursor = x
  for (let index = 0; index < pattern.length; index += 1) {
    const barWidth = (pattern[index] === 'w' ? 3 : 1) * unit
    if (index % 2 === 0) {
      page.drawRectangle({ x: cursor, y, width: Math.max(barWidth, 0.4), height, color: ink })
    }
    cursor += barWidth
  }
}

function drawLabel(page: PDFPage, text: string, x: number, y: number, font: PDFFont, color: RGB) {
  drawTracked(page, text.toUpperCase(), x, y, font, 8, color, 1.1, false)
}

function drawTracked(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  font: PDFFont,
  size: number,
  color: RGB,
  tracking: number,
  center = true
) {
  const safe = pdfSafe(text)
  const width = trackedWidth(safe, font, size, tracking)
  let cursor = center ? x - width / 2 : x
  for (const char of safe) {
    page.drawText(char, { x: cursor, y, size, font, color })
    cursor += font.widthOfTextAtSize(char, size) + tracking
  }
}

function drawCentered(
  page: PDFPage,
  text: string,
  centerX: number,
  y: number,
  font: PDFFont,
  size: number,
  color: RGB,
  tracking = 0
) {
  if (tracking > 0) {
    drawTracked(page, text, centerX, y, font, size, color, tracking, true)
    return
  }
  const safe = pdfSafe(text)
  page.drawText(safe, { x: centerX - font.widthOfTextAtSize(safe, size) / 2, y, size, font, color })
}

function drawFitted(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  font: PDFFont,
  size: number,
  color: RGB,
  maxWidth: number,
  center = false
) {
  const safe = pdfSafe(text)
  let next = size
  while (next > 8 && font.widthOfTextAtSize(safe, next) > maxWidth) next -= 0.5
  const drawnX = center ? x + (maxWidth - font.widthOfTextAtSize(safe, next)) / 2 : x
  page.drawText(safe, { x: drawnX, y, size: next, font, color })
}

function trackedWidth(text: string, font: PDFFont, size: number, tracking: number): number {
  return font.widthOfTextAtSize(text, size) + tracking * Math.max(0, text.length - 1)
}

function pdfSafe(value: string): string {
  const mapped = value
    .replaceAll('\u2018', "'")
    .replaceAll('\u2019', "'")
    .replaceAll('\u201c', '"')
    .replaceAll('\u201d', '"')
    .replaceAll('\u2013', '-')
    .replaceAll('\u2014', '-')
    .replaceAll('\u202f', ' ')
    .replaceAll('\u00a0', ' ')
  return [...mapped].map((char) => (char.charCodeAt(0) <= 255 ? char : '')).join('')
}
