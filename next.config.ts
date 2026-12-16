import type { NextConfig } from "next";

const isCloudflareExport = process.env.CLOUDFLARE_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(isCloudflareExport
    ? {
        output: "export",
        distDir: ".next-cf",
        pageExtensions: ["tsx"],
        images: { unoptimized: true },
      }
    : {
        serverExternalPackages: ["better-sqlite3", "exceljs"],
      }),
  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
