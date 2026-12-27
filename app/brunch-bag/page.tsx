import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import BrunchBagOrder from '../../components/BrunchBagOrder';
import { bagels, products, settings } from '../../lib/content';
import { CMS_NAME } from '../../lib/constants';

export const metadata: Metadata = {
  title: `${CMS_NAME} 🥯 Brunch Bags`,
  description: `${CMS_NAME} Mămălagel's 🥯 Brunch Bags Page`,
};

export default function BrunchBagPage() {
  if (!settings.brunchBags.enabled) notFound();
  return (
    <BrunchBagOrder bagels={bagels} products={products} settings={settings} />
  );
}
