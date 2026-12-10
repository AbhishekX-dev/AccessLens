import "./globals.css";

export const metadata = {
  title: "AccessLens | Website accessibility checker",
  description: "Check a webpage for common accessibility issues.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header"><div className="shell header-inner"><a className="brand" href="/"><span className="brand-mark" aria-hidden="true">AL</span> AccessLens</a><span className="header-label">Static accessibility scanner</span></div></header>
        <main className="shell">{children}</main>
        <footer className="shell footer"><span>AccessLens</span><span>Built for a more accessible web.</span></footer>
      </body>
    </html>
  );
}
