import type { Metadata } from 'next'
import Link from 'next/link'
import './globals.css'

export const metadata: Metadata = {
  title: 'Tasks & Tickets',
  description: 'A todo application with support ticketing system',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <nav className="main-nav">
          <div className="nav-container">
            <Link href="/" className="nav-link">Todos</Link>
            <Link href="/tickets" className="nav-link">Support Tickets</Link>
          </div>
        </nav>
        {children}
      </body>
    </html>
  )
}
