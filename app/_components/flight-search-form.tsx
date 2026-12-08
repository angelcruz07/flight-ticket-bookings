'use client'

import { ArrowsDownUpIcon, ArrowsLeftRightIcon } from '@phosphor-icons/react'
import Form from 'next/form'
import { useState } from 'react'

type Option = {
  value: string
  label: string
}

const fieldLabel =
  'font-mono text-[10px] uppercase tracking-[0.22em] text-paper-muted'
const fieldControl =
  'mt-1.5 h-12 w-full rounded-2xl border border-black/10 bg-white px-3 text-sm text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium'

export function FlightSearchForm({
  cities,
  dates
}: {
  cities: Option[]
  dates: Option[]
}) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [date, setDate] = useState('')
  const [error, setError] = useState('')

  function swap() {
    setFrom(to)
    setTo(from)
    setError('')
  }

  return (
    <Form
      action="/flights"
      className="rounded-[1.75rem] bg-paper p-4 text-ink shadow-[0_28px_70px_-32px_rgb(0_0_0/0.75)] sm:p-5"
      onSubmit={(event) => {
        if (from && to && from === to) {
          event.preventDefault()
          setError('Elige un destino distinto al origen.')
        }
      }}>
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.28em] text-paper-muted">
          Buscar vuelo
        </h2>
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-paper-muted">
          Solo ida
        </p>
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_minmax(0,0.85fr)_auto] lg:items-end">
        <label htmlFor="flight-from">
          <span className={fieldLabel}>Origen</span>
          <select
            id="flight-from"
            name="from"
            value={from}
            onChange={(event) => {
              setFrom(event.target.value)
              setError('')
            }}
            className={fieldControl}>
            <option value="">Cualquier origen</option>
            {cities.map((city) => (
              <option key={city.value} value={city.value}>
                {city.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={swap}
          aria-label="Intercambiar origen y destino"
          className="press mx-auto grid size-12 place-items-center rounded-full border border-black/10 bg-white text-ink hover:border-sodium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium lg:mx-0">
          <ArrowsDownUpIcon className="size-5 lg:hidden" aria-hidden />
          <ArrowsLeftRightIcon className="hidden size-5 lg:block" aria-hidden />
        </button>
        <label htmlFor="flight-to">
          <span className={fieldLabel}>Destino</span>
          <select
            id="flight-to"
            name="to"
            value={to}
            onChange={(event) => {
              setTo(event.target.value)
              setError('')
            }}
            className={fieldControl}>
            <option value="">Cualquier destino</option>
            {cities.map((city) => (
              <option key={city.value} value={city.value}>
                {city.label}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="flight-date">
          <span className={fieldLabel}>Fecha</span>
          <select
            id="flight-date"
            name="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className={fieldControl}>
            <option value="">Cualquier fecha</option>
            {dates.map((day) => (
              <option key={day.value} value={day.value}>
                {day.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="press h-12 w-full rounded-full bg-sodium px-6 text-sm font-semibold text-ink hover:bg-sodium-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sodium lg:w-auto">
          Buscar vuelos
        </button>
      </div>
      {error ? (
        <p role="alert" className="mt-3 px-1 text-sm text-red-800">
          {error}
        </p>
      ) : null}
    </Form>
  )
}
