/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['@prisma/client', 'prisma', 'playwright', 'playwright-extra', 'puppeteer-extra-plugin-stealth'],
  },
};

export default nextConfig;
