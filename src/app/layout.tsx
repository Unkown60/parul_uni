import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Parul University — Vadodara, Gujarat | NAAC A++ Accredited',
  description:
    'Parul University is a premier private university in Vadodara, Gujarat, offering undergraduate, postgraduate, and doctoral programs in Engineering, Design, Medicine, and more. NAAC A++ accredited.',
  keywords: 'Parul University, Vadodara, Gujarat, Engineering, Medicine, NAAC A++, admission 2024',
  openGraph: {
    title: 'Parul University — Vadodara, Gujarat',
    description: 'Premier private university in Gujarat offering 400+ programs. NAAC A++ accredited.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&family=Inter:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
