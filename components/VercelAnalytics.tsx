"use client";
import { Analytics } from "@vercel/analytics/next";

/** Anonymous page-view counts on the Vercel deployment only (Firebase Hosting has no
 *  /_vercel/insights endpoint). Query strings and hashes are stripped, so nothing but the
 *  path is sent. No health data ever leaves the browser. */
export function VercelAnalytics() {
  if (!process.env.NEXT_PUBLIC_VERCEL_ENV) return null;
  return (
    <Analytics
      beforeSend={(event) => {
        const u = new URL(event.url);
        return { ...event, url: u.origin + u.pathname };
      }}
    />
  );
}
