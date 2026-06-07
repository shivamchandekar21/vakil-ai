/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    // Disable ESLint checks during build to allow inference engine to run
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
