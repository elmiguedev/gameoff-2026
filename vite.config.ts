import { defineConfig } from 'vite';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const playgamaBridgeConfig = {
  advertisement: {
    interstitial: {
      placementFallback: 'room_completed',
      placements: [
        { id: 'room_completed' },
        { id: 'game_completed' },
      ],
    },
    rewarded: {
      placementFallback: 'hint',
      placements: [{ id: 'hint' }],
    },
  },
};

const playgamaBridgeBundle = new URL(
  './node_modules/@playgama/bridge/dist/playgama-bridge.js',
  import.meta.url,
);
const readPlaygamaBridgeBundle = (): Promise<string> => readFile(fileURLToPath(playgamaBridgeBundle), 'utf8');

export default defineConfig(({ mode }) => ({
  plugins: [
    {
      name: 'playgama-bridge-config',
      configureServer(server) {
        if (mode !== 'playgama') return;

        server.middlewares.use((request, response, next) => {
          const requestPath = request.url?.split('?')[0];
          if (
            requestPath !== '/playgama-bridge-config.json'
            && requestPath !== '/playgama-bridge.js'
          ) {
            next();
            return;
          }

          if (requestPath === '/playgama-bridge-config.json') {
            response.setHeader('Content-Type', 'application/json');
            response.end(JSON.stringify(playgamaBridgeConfig));
            return;
          }

          response.setHeader('Content-Type', 'text/javascript');
          void readPlaygamaBridgeBundle()
            .then((source) => response.end(source))
            .catch(next);
        });
      },
      transformIndexHtml(html) {
        if (mode !== 'playgama') return html;
        return html.replace(
          '<head>',
          '<head>\n    <script src="./playgama-bridge.js"></script>',
        );
      },
      async generateBundle() {
        if (mode !== 'playgama') return;
        this.emitFile({
          type: 'asset',
          fileName: 'playgama-bridge.js',
          source: await readPlaygamaBridgeBundle(),
        });
        this.emitFile({
          type: 'asset',
          fileName: 'playgama-bridge-config.json',
          source: JSON.stringify(playgamaBridgeConfig, null, 2),
        });
      },
    },
  ],
}));
