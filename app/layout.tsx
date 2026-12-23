import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "@/components/providers";
import { LayoutChrome } from "@/components/layout/LayoutChrome";
import { MobileShell } from "@/components/layout/MobileShell";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { Toaster } from "sonner";
import { NativeAppBridge } from "@/components/native/NativeAppBridge";
import { NativeStatusBar } from "@/components/native/NativeStatusBar";
import { NativeLayoutDebug } from "@/components/native/NativeLayoutDebug";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { StoreAppBanner } from "@/components/store-banner/StoreAppBanner";
import { OnboardingGate } from "@/components/onboarding/OnboardingGate";
import { ClientErrorListeners } from "@/components/ClientErrorListeners";
import { AnalyticsSessionInit } from "@/components/analytics/AnalyticsSessionInit";
import { WebVitalsReporter } from "@/components/analytics/WebVitalsReporter";
import { PreviewBadge } from "@/components/native/PreviewBadge";
import { PwaRegister } from "@/components/pwa/PwaRegister";
import { ChatWidgetHost } from "@/components/chat/ChatWidgetHost";
import { getBaseUrl } from "@/lib/base-url";
import { DEVICE_HINT_SCRIPT } from "@/lib/device-hint";
import {
  CELIMAP_DESCRIPTION,
  CELIMAP_DESCRIPTION_SHORT,
  CELIMAP_NAME,
} from "@/lib/seo/brand";
import { OG_IMAGE, OG_IMAGE_PATH } from "@/lib/seo/og";

// Fuentes guardadas en app/fonts (los mismos archivos que sirve Google Fonts, licencia OFL).
// Con next/font/google el build las bajaba cada vez y fallaba cuando Google respondía
// una URL sin extensión ("Cannot read properties of null", 22/12/2026).
const nunito = localFont({
  src: "./fonts/nunito-latin.woff2",
  variable: "--font-nunito",
  weight: "400 800",
  adjustFontFallback: false, // "Nunito Fallback" en globals.css
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});

// Letras poco comunes (ő, ş, ł…): el navegador lo baja solo si la página las usa.
const nunitoExt = localFont({
  src: "./fonts/nunito-latin-ext.woff2",
  variable: "--font-nunito-ext",
  weight: "400 800",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
});

// Fraunces solo se usa en itálica (taglines: "con confianza.", "para descubrir"…):
// todas las clases font-serif van con italic. La versión normal era un archivo
// más que bajaba cada página sin usarse.
const fraunces = localFont({
  src: "./fonts/fraunces-italic-latin.woff2",
  variable: "--font-fraunces",
  style: "italic",
  weight: "400 600",
  adjustFontFallback: false, // "Fraunces Fallback" en globals.css
});

const BASE_URL = getBaseUrl();

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  // Smart App Banner no va en layout raíz: en "/" come el fold de Safari.
  // itunes vive en app/mapa y app/lugar (HTML inicial de esas rutas).
  // title.template agrega la marca UNA sola vez. Las funciones de pagina devuelven el titulo SIN marca.
  title: {
    default: "Mapa para celíacos en Argentina | CeliMap",
    template: "%s | CeliMap",
  },
  description: CELIMAP_DESCRIPTION,
  keywords: [
    "mapa sin tacc",
    "mapa celiaco",
    "mapa celíaco",
    "mapa para celiacos",
    "mapa para celíacos",
    "CeliMap",
    "Celimap",
    "lugares sin gluten",
    "sin TACC",
    "restaurantes celíacos",
    "comida sin gluten",
    "apto celíacos",
    "donde comer sin gluten",
    "restaurantes sin TACC",
    "panaderías sin gluten",
    "cafés aptos celíacos",
    "sin gluten Buenos Aires",
    "celíacos Argentina",
    "lugares aptos celíacos",
    "restaurantes sin gluten",
  ],
  authors: [{ name: CELIMAP_NAME }],
  openGraph: {
    type: "website",
    locale: "es_AR",
    url: BASE_URL,
    siteName: CELIMAP_NAME,
    title: "Mapa para celíacos en Argentina | CeliMap",
    description: CELIMAP_DESCRIPTION_SHORT,
    images: [
      OG_IMAGE,
      { url: "/brand/app-icon.png", width: 512, height: 512, alt: "CeliMap" },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Mapa para celíacos en Argentina | CeliMap",
    description: CELIMAP_DESCRIPTION_SHORT,
    images: [OG_IMAGE_PATH],
  },
  robots: { index: true, follow: true },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: CELIMAP_NAME, statusBarStyle: "default" },
  icons: {
    icon: [
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/favicon-mark.png", sizes: "512x512", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#F7F3EB",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${nunito.variable} ${nunitoExt.variable} ${fraunces.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased bg-cream text-olive">
        <script dangerouslySetInnerHTML={{ __html: DEVICE_HINT_SCRIPT }} />
        <JsonLdScript />
        <Providers>
          <AnalyticsSessionInit />
          <WebVitalsReporter />
          <ClientErrorListeners />
          <PwaRegister />
          <PreviewBadge />
          <MobileShell>
            <LayoutChrome>{children}</LayoutChrome>
          </MobileShell>
          <Toaster
            position="top-center"
            richColors
            closeButton
            offset="calc(var(--safe-area-top) + 0.75rem)"
          />
          <NativeAppBridge />
          <NativeStatusBar />
          <NativeLayoutDebug />
          <Suspense fallback={null}>
            <StoreAppBanner />
            <InstallPrompt />
          </Suspense>
          <OnboardingGate />
          <ChatWidgetHost />
        </Providers>
      </body>
    </html>
  );
}