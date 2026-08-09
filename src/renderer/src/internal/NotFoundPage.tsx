import './internal.css'

export function NotFoundPage(): React.JSX.Element {
  return (
    <div className="kairo-page">
      <div className="kairo-page__header">
        <h1 className="kairo-page__title">Page not found</h1>
        <p className="kairo-page__subtitle">
          {window.location.href} isn&apos;t a recognized internal Kairo page.
        </p>
      </div>
    </div>
  )
}
