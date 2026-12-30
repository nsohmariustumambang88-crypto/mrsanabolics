const { retired: retiredJournal } = require('./content/journal/retired.json');

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },

  /* Do not announce the framework and version to every scanner (X-Powered-By: Next.js). */
  poweredByHeader: false,

  /*
    Browser security headers on every response (7 December 2026). They are added by Vercel's
    routing layer, so they cost no function call and do not change caching.
    - nosniff: a file is only ever run as the type it is served as.
    - SAMEORIGIN / frame-ancestors: no other site can load ours in a frame (clickjacking the
      checkout or the admin). Our own pages may still frame each other.
    - Referrer-Policy: other sites learn only our domain, never the page address (payment and
      reset pages carry tokens in their query string).
    - Permissions-Policy: the microphone and location are never needed. The camera is left
      alone: a phone may offer it when a Cash App screenshot is uploaded.
    HSTS is already sent by Vercel for the domain.
  */
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'microphone=(), geolocation=()' },
        ],
      },
    ];
  },

  /*
    Journal articles that were withdrawn keep their addresses alive as permanent redirects to the
    nearest article that replaced them. A deleted page that answers 404 throws away whatever links
    and search history it had; a permanent redirect hands them on. The list lives in
    content/journal/retired.json, which the journal seed reads too, so the row and the redirect
    cannot disagree.
  */
  async redirects() {
    return [
      /*
        Vercel also serves the production build at the project's own vercel.app address, and
        crawlers found it: on 28-29 November 2026 it took 1,977 of 13,423 requests (15%), a full
        second copy of the shop read against the free allowance. Pages there now move to the
        real domain. This runs in Vercel's routing layer, so it calls no function. /api (and
        everything under it), /_next and /_vercel are never redirected, so a cron, a webhook or a
        page already open keeps working whatever host it arrives on. The host test is anchored
        (Next wraps it in ^...$), so preview deployments and every other hostname are untouched.
        The destination is SITE.url from lib/site.ts, written out because this file cannot
        import TypeScript. If the project moves to another Vercel account the alias changes, and
        this rule simply stops matching.
      */
      {
        source: '/:path((?!api(?:/|$)|_next/|_vercel/).*)',
        has: [{ type: 'host', value: 'mranabolics-eta\\.vercel\\.app' }],
        destination: 'https://www.mrsanabolics.com/:path',
        permanent: true,
      },
      ...retiredJournal.map(({ slug, to }) => ({
        source: `/blog/${slug}`,
        destination: to,
        permanent: true,
      })),
      /*
        Product listings removed as duplicates, each sent to the listing kept in its place.
        Beltropin 100 ($195, from the first photo import) showed the same 10 x 10 IU carton as the
        Beltropin 100iu HGH Injection Kit the owner added on 6 November 2026 at his own price; on
        3 December 2026 he chose to keep the kit, and the old row was deleted.
      */
      {
        source: '/product/beltropin-100-beligas-pharmaceuticals',
        destination: '/product/beltropin-100iu-hgh-injection-kit-beligas-pharmaceuticals',
        permanent: true,
      },
      /*
        14 December 2026, at the owner's word: ten second copies made when the photo library held
        the same file (identical MD5) in two folders. Each copy was filed wrongly (tablets listed as
        injections, blends under a single ester); the copy filed correctly was kept.
      */
      ...Object.entries({
        'stanoil-100-omega-lab-stanozolol-winstrol': 'stanoil-100-omega-lab',
        'alphastan-10-omega-lab': 'alphastan-10-omega-lab-stanozolol-winstrol',
        'stanobull-10-bull-pharma': 'stanobull-10-bull-pharma-stanozolol-winstrol',
        'primobull-25-bull-pharma': 'primobull-25-bull-pharma-primobolan-methenolone',
        'mast-p-100-intex-pharma-propionate': 'mast-p-100-intex-pharma',
        'sustamed-250-deus-medical-undecanoate': 'sustamed-250-deus-medical',
        'multi-ester-test-400-pharmaqo-us-enantat': 'multi-ester-test-400-pharmaqo-us',
        'multi-ester-test-400-pharmaqo-us-propionate': 'multi-ester-test-400-pharmaqo-us',
        'trt-formula-pharmaqo-us-armidex': 'trt-formula-pharmaqo-us',
        'rip-200-intex-pharma': 'rip-200-intex-pharma-trestolone-acetate',
        /*
          Cut-off links Google found elsewhere (30 December 2026, URL Inspection: 404). Nothing on
          this site links to them; the full address works, so each goes to it.
        */
        'stanoil-100-omega-la': 'stanoil-100-omega-lab',
      }).map(([from, to]) => ({ source: `/product/${from}`, destination: `/product/${to}`, permanent: true })),
    ];
  },
  images: {
    /*
      All image transformation is delegated to Cloudinary via lib/cloudinary-loader.ts.

      This replaces `unoptimized: true`, which was here because images were hot-linked from a
      remote host and Next could not process them. With a custom loader, next/image still
      generates a responsive srcset — but every candidate URL is a Cloudinary transformation,
      so the origin never resizes anything and the host's image optimiser is never invoked —
      which on Vercel, where this deploys, is a metered function.

      The loader falls back to the untouched source URL when NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
      is unset, so the site still renders without Cloudinary configured.
    */
    loader: 'custom',
    loaderFile: './lib/cloudinary-loader.ts',
  },
  /*
    Next allows a page 60 seconds to statically generate before it restarts the worker, and
    three restarts fail the build. That default assumes a page's data is close by. Ours is a
    Neon endpoint a second away that suspends when idle, so a page that happens to be first
    after a cold start can spend most of that budget just waking the database — and the
    /admin routes, which are `force-dynamic` and still evaluated at build, hit it routinely.

    Three minutes is not a fix for slow data; it is headroom so a cold start is not a failed
    deployment. The real defence is that the catalogue retries connection errors and product
    pages are no longer prerendered at all.
  */
  staticPageGenerationTimeout: 180,

  experimental: {
    /* Admin mutations are server actions: no hand-rolled API route per form. */
    serverActions: true,

    /*
      Static generation defaults to one worker per core. Each worker opens its own connection
      to Neon, and the pooler resets them under that load — the build failed with ECONNRESET
      on a third of the pages. One worker serializes prerendering, which costs a little build
      time and makes the database reads reliable.
    */
    cpus: 1,
    workerThreads: false,

    /*
      The Cash App screenshot check (lib/checkout/screenshot-check.ts) reads pictures with
      tesseract.js, which starts a worker thread from a file path and loads its engine as
      WebAssembly. Bundled by webpack, neither path exists any more, so it stays a plain Node
      package. Its .wasm files are added to the upload route's function by the `postbuild` step
      (scripts/trace-ocr-engine.mjs): `outputFileTracingIncludes` would be the obvious tool, but
      Next 13.5 applies it to pages-router routes only, and this is an app route.
    */
    serverComponentsExternalPackages: ['tesseract.js'],
  },
};

module.exports = nextConfig;
