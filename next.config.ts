import type { NextConfig } from "next";

// /** @type {import('next').NextConfig} */
const nextConfig: NextConfig = {
  // scripts/deploy.sh builds into a side folder (NEXT_DIST_DIR=.next-build)
  // and swaps it in for .next only after the build succeeded, so a failed
  // build never touches the live site. `next start` / `next dev` use .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  experimental: {
    // example — check Next.js docs for the exact option name for your version
    serverActions: {
      // name here may vary by next version; use docs to confirm
      bodySizeLimit: "50mb",
    },
  },
  // Enable standalone output only in production/CI environments
  ...(process.env.NODE_ENV === "production" && process.env.CI
    ? { output: "standalone" }
    : {}),

  // Security headers
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },

  // Environment variables validation
  env: {
    CUSTOM_KEY: process.env.CUSTOM_KEY,
  },

  // Logging configuration
  logging: {
    fetches: {
      fullUrl: true,
    },
  },

  // Performance optimizations
  compress: true,
  poweredByHeader: false,

  // Image optimization
  images: {
    formats: ["image/webp", "image/avif"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    unoptimized: true, // Added unoptimized field
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.pexels.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        port: "",
        pathname: "/**", // allow all paths
      },
      {
        protocol: "https",
        hostname: "holygift.com.bd",
        port: "",
        pathname: "/**", // allow all paths
      },
      {
        protocol: "https",
        hostname: "holygiftbd.com",
        port: "",
        pathname: "/**", // allow all paths
      },
      {
        protocol: "https",
        hostname: "kafelamart.com",
        port: "",
        pathname: "/**", // allow all paths
      },
      {
        // protocol: "https",
        hostname: "u6mqr.sgp1.cdn.digitaloceanspaces.com",
        port: "",
        pathname: "/**", // allow all paths
      },
    ],
  },

  // ESLint configuration
  eslint: {
    ignoreDuringBuilds: true, // Added ignoreDuringBuilds field
  },

  // TypeScript configuration
  typescript: {
    ignoreBuildErrors: true, // Added ignoreBuildErrors field
  },
  webpack(config, { isServer }) {
    // Handle Handlebars properly to avoid require.extensions warning
    config.module.rules.push({
      test: /\.hbs$/, // Matches .hbs files
      use: [
        {
          loader: "handlebars-loader",
        },
      ],
    });

    // Ignore the require.extensions warning from Handlebars
    config.ignoreWarnings = [
      { module: /node_modules\/handlebars\/lib\/index\.js/ },
      /require\.extensions/,
    ];

    // Add externals for handlebars on server side
    if (isServer) {
      config.externals = config.externals || [];
      if (Array.isArray(config.externals)) {
        config.externals.push({
          handlebars: "commonjs handlebars",
        });
      }
    }

    return config;
  },
};

export default nextConfig;
