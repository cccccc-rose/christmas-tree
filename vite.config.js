import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

// `npm run phone` uses mode "phone": serve over HTTPS on the LAN so an iPhone
// can open it and the camera (gesture control) is allowed.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode === 'phone' ? [basicSsl()] : [])],
  server: { host: mode === 'phone' ? true : 'localhost', port: 5173 },
}))
