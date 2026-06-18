/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    // dictionaryapi.dev 音频/资源域名,如有自定义图源在此追加
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
};
export default nextConfig;
