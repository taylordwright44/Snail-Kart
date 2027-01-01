import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';
// (base './': works at any address, GitHub Pages' /repo/ included; es2022: top-level await)
// (__BUILD__: which commit this is, and its time; only the same one plays together: net/session.js)
const commit = () => { try { return execSync( 'git log -1 --format="%h %ct"', { cwd: import.meta.dirname, stdio: [ 'ignore', 'pipe', 'ignore' ] } ).toString().trim().split( ' ' ); } catch { return [ '', 0 ]; } };
export default defineConfig( ( { command } ) => ( { define: { __BUILD__: JSON.stringify( ( ( [ id, t ] ) => ( { id, time: + t } ) )( command === 'serve' ? [ 'dev', Math.floor( Date.now() / 1000 ) ] : commit() ) ) }, base: './', server: { port: 5183, strictPort: true }, build: { target: 'es2022', chunkSizeWarningLimit: 2000 } } ) );
