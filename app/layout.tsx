import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import './globals.css'

export const metadata: Metadata = {
  title: 'Calculadora de Liquidaciones',
  description: 'Calculadora profesional para indemnizaciones por despido y liquidaciones laborales. Calcula fácilmente tu indemnización.',
  keywords: 'calculadora, liquidación, indemnización, despido, trabajo, laboral',
  authors: [{ name: 'Tu Nombre' }],
  creator: 'Tu Nombre',
  openGraph: {
    title: 'Calculadora de Liquidaciones',
    description: 'Calculadora profesional para indemnizaciones por despido y liquidaciones laborales',
    type: 'website',
    locale: 'es_ES',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Calculadora de Liquidaciones',
    description: 'Calculadora profesional para indemnizaciones por despido y liquidaciones laborales',
  },
  robots: 'index, follow',
  viewport: 'width=device-width, initial-scale=1',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        <style>{`
html {
  font-family: ${GeistSans.style.fontFamily};
  --font-sans: ${GeistSans.variable};
  --font-mono: ${GeistMono.variable};
}
        `}</style>
      </head>
      <body>{children}</body>
    </html>
  )
}
