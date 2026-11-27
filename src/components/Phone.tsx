import type { ReactNode } from 'react'

export function Phone({ children, caption }: { children: ReactNode; caption?: string }) {
  return (
    <figure className="hero-phone" style={{ margin: 0 }}>
      <div className="phone" aria-hidden="true">
        <div className="phone-screen">
          <div className="phone-notch" />
          <div className="phone-status">
            <span>9:41</span>
            <span style={{ letterSpacing: 2 }}>▪▪▪</span>
          </div>
          {children}
        </div>
      </div>
      {caption && <figcaption className="tiny" style={{ textAlign: 'center', maxWidth: 300 }}>{caption}</figcaption>}
    </figure>
  )
}
