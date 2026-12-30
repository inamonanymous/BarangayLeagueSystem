export default {
  server: {
    host: '127.0.0.1',
    port: 55173,
    strictPort: true,
    proxy: { '/api': { target: 'http://127.0.0.1:55031', changeOrigin: true } },
  },
}
