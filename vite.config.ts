import { defineConfig, type Connect } from 'vite'
import { makeApi } from './server/api'
import { readFileSync } from 'node:fs'
import { profile } from './src/content.json'
function install({ middlewares }: { middlewares: Connect.Server }) {
  middlewares.use(makeApi())
}
export default defineConfig(({ mode }) => ({
  publicDir: mode === 'pages' ? false : 'public',
  plugins:
    mode === 'pages'
      ? [
          {
            name: 'public-snapshot',
            apply: 'build',
            transformIndexHtml(html) {
              return html.replace('content="noindex,nofollow"', 'content="index,follow"')
            },
            generateBundle() {
              const emit = (dir: string, fileName: string) =>
                this.emitFile({ type: 'asset', fileName, source: readFileSync(dir + '/' + fileName) })
              emit('public', 'mark.svg')
              emit('public', 'THIRD-PARTY-NOTICES.txt')
              if (profile.portrait === '/review-media/portrait.jpg') emit('pages', 'portrait.jpg')
              if (profile.cv === '/review-media/cv.pdf') emit('pages', 'Xiaoyi_Zhao_CV.pdf')
            },
          },
        ]
      : [{ name: 'local-editor', configureServer: install, configurePreviewServer: install }],
  server: {
    watch: { ignored: ['**/.local/**', '**/review/**'] },
    fs: {
      deny: [
        '**/.local/**',
        '**/.xiaoyi-private/**',
        '**/materials/**',
        '**/review/**',
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
      ],
    },
  },
  build: { chunkSizeWarningLimit: 650 },
}))
