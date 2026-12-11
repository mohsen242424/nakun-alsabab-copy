import type { Metadata } from 'next';
import { Amiri, IBM_Plex_Sans_Arabic } from 'next/font/google';
import './globals.css';

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-plex',
  display: 'swap',
});

const amiri = Amiri({
  subsets: ['arabic', 'latin'],
  weight: ['400', '700'],
  variable: '--font-amiri',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'مبادرة نكون السبب | Nakun Al-Sabab Initiative',
  description:
    'مبادرة تطوعية أردنية انطلقت منذ آذار 2023 — 82 إحساناً من العطاء الميداني مع الأطفال الأيتام، كبار السن، وأبطال ذوي التحديات. وللخيرات اللهم استعملنا.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${ibmPlexArabic.variable} ${amiri.variable}`}
    >
      <body className="paper-grain min-h-screen antialiased selection:bg-[#69a213]/20 selection:text-[#211f24]">
        {children}
      </body>
    </html>
  );
}
