/** @type {import('next').NextConfig} */

const { version } = require('./package.json');

const nextConfig = {
  reactStrictMode: false,

  env: {
    NEXT_PUBLIC_APP_VERSION: version, // ⬅️ Inject version as env variable
  },

  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://192.168.1.67:8018/api/:path*', // Proxy API requests to the backend
      },
    ];
  },
};

module.exports = nextConfig;