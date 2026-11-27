"use client";

import { CookieConsentProvider } from '@/contexts/CookieConsentContext';
import CookieBanner from './CookieBanner';

/** El banner y lo que tiene que esperar a que se responda (el aviso de la renta). */
export default function CookieConsentWrapper({ children }: { children?: React.ReactNode }) {
  return (
    <CookieConsentProvider>
      <CookieBanner />
      {children}
    </CookieConsentProvider>
  );
}
