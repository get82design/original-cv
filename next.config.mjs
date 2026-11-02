/** @type {import('next').NextConfig} */
const nextConfig = {
	// LAN + tunnel Cloudflare (test mobile) : sans ça le websocket HMR est refusé et la page se recharge seule
	allowedDevOrigins: ['192.168.1.55', '*.trycloudflare.com'],
	images: {
		remotePatterns: [
			{
				protocol: "https",
				hostname: "*.r2.dev",
				pathname: "/**",
			},
		],
	},
};

export default nextConfig;
