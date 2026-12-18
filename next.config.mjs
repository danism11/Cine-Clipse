/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["mysql2", "pg"],
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  images: { localPatterns: [{ pathname: "/images/**", search: "" }], remotePatterns: [], dangerouslyAllowSVG: false },
  async headers() {
    const headers = [
      { key: "Content-Security-Policy", value: `base-uri 'self'; connect-src 'self' ${process.env.NODE_ENV === "development" ? "ws: wss:" : ""}; img-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; form-action 'self'; frame-src 'none'` },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "Strict-Transport-Security", value: "max-age=31536000" },
    ];
    return [{ source: "/:path*", headers }];
  },
};

export default nextConfig;
