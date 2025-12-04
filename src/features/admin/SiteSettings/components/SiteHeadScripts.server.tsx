import { cookies } from "next/headers";

export default async function SiteHeadScripts() {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const response = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL}/api/admin/site-setting`,
      {
        headers: {
          Cookie: cookieHeader,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      console.error("Failed to fetch site-setting, status:", response.status);
      return null;
    }

    const result = await response.json();
    const cfg = result?.data || null;
    if (!cfg) return null;

    return (
      <>
        {/* Google Analytics */}
        {cfg.googleAnalytics?.enabled && cfg.googleAnalytics.trackingId && (
          <>
            <script
              async
              src={`https://www.googletagmanager.com/gtag/js?id=${cfg.googleAnalytics.trackingId}`}
            ></script>
            <script
              dangerouslySetInnerHTML={{
                __html: `window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${cfg.googleAnalytics.trackingId}');`,
              }}
            />
          </>
        )}

        {/* Google Tag Manager */}
        {cfg.googleTagManager?.enabled && cfg.googleTagManager.containerId && (
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${cfg.googleTagManager.containerId}');`,
            }}
          />
        )}

        {/* Facebook Pixel */}
        {cfg.facebookPixel?.enabled && cfg.facebookPixel.pixelId && (
          <script
            dangerouslySetInnerHTML={{
              __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js'); fbq('init', '${cfg.facebookPixel.pixelId}'); fbq('track', 'PageView');`,
            }}
          />
        )}

        {/* TikTok Pixel */}
        {cfg.tiktokPixel?.enabled && cfg.tiktokPixel.pixelId && (
          <script
            dangerouslySetInnerHTML={{
              __html: `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=i;ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript";o.async=!0;o.src=i+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)}; ttq.load('${cfg.tiktokPixel.pixelId}'); ttq.page();`,
            }}
          />
        )}

        {/* Custom CSS & Header Code */}
        {cfg.customCSS && (
          <style dangerouslySetInnerHTML={{ __html: cfg.customCSS }} />
        )}
        {cfg.headerCode && (
          <script dangerouslySetInnerHTML={{ __html: cfg.headerCode }} />
        )}
      </>
    );
  } catch (error) {
    console.error("SiteHeadScripts.server error:", error);
    return null;
  }
}
