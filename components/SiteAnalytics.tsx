"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { isLivePath } from "./SiteOnly";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

/*
 * GA4. Absent unless NEXT_PUBLIC_GA_ID is set, so local runs and previews
 * stay out of the reporting. Client-side navigations are counted by GA4's
 * enhanced measurement (History events) rather than a router listener here.
 *
 * Not loaded on /live: those pages are used by children, not teachers.
 */
export default function SiteAnalytics() {
  const pathname = usePathname();
  if (!GA_ID || isLivePath(pathname)) return null;
  return (
    <>
      <Script async src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}');`}
      </Script>
    </>
  );
}
