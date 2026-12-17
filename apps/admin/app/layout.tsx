import './globals.css';

import { Figtree } from 'next/font/google';

import type { Metadata } from 'next';
import type { ReactNode } from 'react';

const figtree = Figtree({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  variable: '--font-figtree',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'FreshCart Admin', template: '%s · FreshCart Admin' },
  description: 'Orders, inventory and products for FreshCart.',
  robots: { index: false, follow: false },
};

type Props = { children: ReactNode };

export default function RootLayout({ children }: Props) {
  return (
    <html lang="en" className={figtree.variable}>
      <body>{children}</body>
    </html>
  );
}
