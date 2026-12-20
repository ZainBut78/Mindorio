import './globals.css';

// Static 404 page (404.html on Cloudflare Pages). Language-neutral on purpose: no auto language detection.
export const metadata = {
  title: 'Page not found – Mindorio',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-bg p-6 text-center text-text">
        <main className="flex flex-col items-center gap-4">
          <p className="font-serif text-xl tracking-[0.12em] text-gold-light">MINDORIO</p>
          <h1 className="font-serif text-4xl">404</h1>
          <p className="text-muted">This page could not be found.</p>
          <p className="flex gap-4">
            <a href="/en/">English</a>
            <a href="/tr/">Türkçe</a>
            <a href="/it/">Italiano</a>
            <a href="/pl/">Polski</a>
            <a href="/pt-br/">Português (BR)</a>
          </p>
        </main>
      </body>
    </html>
  );
}
