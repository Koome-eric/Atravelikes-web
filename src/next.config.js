/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
  webpack: (config) => {
    // Add wasm support
    config.experiments = {
      ...config.experiments,
      asyncWebAssembly: true,
    };

    // 👇 Prevent warnings from packages using Node APIs like fs/path/etc
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      path: false,
      os: false,
      net: false,
      tls: false,
    };

    return config;
  },

  // 👇 Force Next.js to transpile ESM-only packages
  transpilePackages: ["date-fns", "react-day-picker", "date-fns-tz"],
};

module.exports = nextConfig;
