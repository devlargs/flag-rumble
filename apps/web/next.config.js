//@ts-check
const { withSerwist } = require('@serwist/turbopack');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // No external images: flags are bundled (constitution V).
  images: { unoptimized: true },
};

module.exports = withSerwist(nextConfig);
