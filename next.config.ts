import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {},
  serverExternalPackages: ['@react-pdf/renderer', 'canvas'],
};

export default nextConfig;
