/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
  },
  // Prevent better-sqlite3 and Node-only modules from being bundled
  // into client-side or edge bundles
  webpack: (config, { isServer, nextRuntime }) => {
    // Edge runtime and client — exclude Node-only native modules
    if (!isServer || nextRuntime === "edge") {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        "better-sqlite3": false,
        bcryptjs: false,
        fs: false,
        path: false,
        os: false,
        crypto: false,
      };
    }
    return config;
  },
};

module.exports = nextConfig;
