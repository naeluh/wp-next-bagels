import type { Metadata } from 'next';
import { Inter, Vollkorn } from 'next/font/google';
import Banner from '../components/Banner';
import Footer from '../components/Footer';
import Header from '../components/Header';
import { CMS_NAME } from '../lib/constants';
import { navItems } from '../lib/pages';
import '../styles/index.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['200', '400', '500', '600', '700', '900'],
  variable: '--font-inter',
});
const vollkorn = Vollkorn({
  subsets: ['latin'],
  weight: ['400', '700', '900'],
  style: ['normal', 'italic'],
  variable: '--font-vollkorn',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://mamalagels.com'),
  title: `${CMS_NAME} 🥯`,
  description: `${CMS_NAME} Home of the signature Mămălagel 🥯`,
};

// Rebuild pages hourly so past pickup dates and ended banners drop off without a deploy.
export const revalidate = 3600;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang='en' className={`${inter.variable} ${vollkorn.variable}`}>
      <body>
        <div className='min-h-screen'>
          <Banner />
          <main className='relative'>
            <Header navItems={navItems} />
            {children}
          </main>
        </div>
        <Footer />
      </body>
    </html>
  );
}
