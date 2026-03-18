
import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  metadataBase: new URL('https://retenir.app'),
  title: "Retenir — Study Smarter",
  description: "The agentic study operating system",
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: "Retenir — Study Smarter",
    description: "The agentic study operating system",
    url: 'https://retenir.app',
    siteName: 'Retenir',
    images: [
      {
        url: '/favicon/apple-touch-icon.png',
        width: 180,
        height: 180,
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "Retenir — Study Smarter",
    description: "The agentic study operating system",
    images: ['/favicon/apple-touch-icon.png'],
  },
  icons: {
    icon: [
      { url: '/favicon/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
      { url: '/favicon/favicon.svg', type: 'image/svg+xml' },
    ],
    apple: '/favicon/apple-touch-icon.png',
  },
  manifest: '/favicon/site.webmanifest',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                "name": "Retenir",
                "url": "https://retenir.app",
              },
              {
                "@context": "https://schema.org",
                "@type": "Organization",
                "name": "Retenir",
                "url": "https://retenir.app",
                "logo": "https://retenir.app/favicon/apple-touch-icon.png",
              },
              {
                "@context": "https://schema.org",
                "@type": "SoftwareApplication",
                "name": "Retenir",
                "operatingSystem": "Any",
                "applicationCategory": "EducationalApplication",
                "offers": {
                  "@type": "Offer",
                  "price": "0",
                  "priceCurrency": "USD"
                },
                "aggregateRating": {
                  "@type": "AggregateRating",
                  "ratingValue": "4.8",
                  "ratingCount": "100"
                }
              }
            ]),
          }}
        />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
