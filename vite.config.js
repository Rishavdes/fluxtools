import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { execFile } from 'child_process'
import fs from 'fs'
import path from 'path'
import os from 'os'
import crypto from 'crypto'
import { networkInterfaces } from 'os'

function getLocalIp() {
  const nets = networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return 'localhost';
}

// Custom Plugin to handle PDF AES Decryption via Ghostscript
const pdfDecryptPlugin = () => ({
  name: 'pdf-decrypt',
  configureServer(server) {
    server.middlewares.use('/api/decrypt-pdf', (req, res, next) => {
      if (req.method !== 'POST') return next();
      
      const password = req.headers['x-pdf-password'];
      if (!password) {
        res.statusCode = 400;
        return res.end(JSON.stringify({ error: 'Password header missing' }));
      }

      // Read raw binary body
      const chunks = [];
      req.on('data', chunk => chunks.push(chunk));
      req.on('end', () => {
        const buffer = Buffer.concat(chunks);
        
        // Generate secure temporary file paths
        const tempId = crypto.randomBytes(8).toString('hex');
        const inFile = path.join(os.tmpdir(), `locked_${tempId}.pdf`);
        const outFile = path.join(os.tmpdir(), `unlocked_${tempId}.pdf`);
        
        fs.writeFileSync(inFile, buffer);

        // Execute Ghostscript C++ Engine
        execFile('gs', [
          '-q', '-dNOPAUSE', '-dBATCH',
          '-sDEVICE=pdfwrite',
          `-sOutputFile=${outFile}`,
          `-sPDFPassword=${password}`,
          inFile
        ], (error, stdout, stderr) => {
          // Cleanup input file immediately
          if (fs.existsSync(inFile)) fs.unlinkSync(inFile);

          if (error || stderr) {
            console.error('GS Error:', stderr);
            if (fs.existsSync(outFile)) fs.unlinkSync(outFile);
            res.statusCode = 401; // Unauthorized / Wrong Password
            return res.end(JSON.stringify({ error: 'Incorrect password or corrupted file.' }));
          }

          // Return decrypted PDF
          const unlockedBuffer = fs.readFileSync(outFile);
          fs.unlinkSync(outFile); // Cleanup output
          
          res.setHeader('Content-Type', 'application/pdf');
          res.end(unlockedBuffer);
        });
      });
    });
  }
})

// Preserve the registered local OAuth origin instead of silently switching ports.
const localPortGuidancePlugin = () => ({
  name: 'fluxtools-local-port-guidance',
  configureServer(server) {
    const port = server.config.server.port || 5174;
    server.config.logger.info(`[FluxTools] Frontend port ${port} is strict. If occupied, stop the app using it and retry. Linux/macOS: lsof -nP -iTCP:${port} -sTCP:LISTEN ; Windows: netstat -ano | findstr :${port}. Inspect the process before stopping it. See LOCALHOST-AND-GITHUB.md. Backend/proxies remain on port 8000.`);
  }
})

// https://vite.dev/config/
export default defineConfig({
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom', 'react-helmet-async', 'lucide-react', 'fluxtools-copilot-sdk'],
  },
  server: { 
    host: true,
    port: 5174,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/v1': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      }
    },
    watch: {
      ignored: ['**/venv/**', '**/copilot-bridge/data/**']
    }
  },
  plugins: [react(), pdfDecryptPlugin(), localPortGuidancePlugin()],
  define: {
    'process.env.VITE_LOCAL_IP': JSON.stringify(getLocalIp()),
  }
})
