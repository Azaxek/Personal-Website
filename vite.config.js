import { fileURLToPath } from 'node:url'

// Two pages: the site (index.html) and the hidden photo list (photos/index.html).
// /photos/ and /photos/<name> are both served by photos/index.html, which reads the name from the URL —
// Vercel does the same through vercel.json. Real files like /photos/robotics.jpg are untouched.
const photoPages = () => {
    const rewrite = (req, _res, next) => {
        if(/^\/photos\/?$|^\/photos\/[a-z0-9-]+\/?$/.test((req.url || '').split('?')[0])) req.url = '/photos/index.html'
        next()
    }
    // (braces matter: Vite treats anything these hooks *return* as a function to run later)
    return { name: 'photo-pages', configureServer(s) { s.middlewares.use(rewrite) }, configurePreviewServer(s) { s.middlewares.use(rewrite) } }
}

// The 3D scene (Three.js) is its own chunk, loaded by main.js with import(). Without a hint the browser only starts
// downloading it after main.js has arrived and run; this tells it to fetch it straight away, in parallel with main.js.
const preloadScene = () => ({
    name: 'preload-scene',
    transformIndexHtml: {
        order: 'post',
        handler(html, ctx) {
            if(!ctx.bundle || ctx.path !== '/index.html') return html
            const scene = Object.values(ctx.bundle).find((c) => c.type === 'chunk' && c.facadeModuleId && c.facadeModuleId.endsWith('imac-scene.js'))
            return scene ? html.replace('</head>', `    <link rel="modulepreload" crossorigin href="/${scene.fileName}">\n</head>`) : html
        },
    },
})

export default {
    // absolute base: /photos/<name> and /photos/ sit at different depths, so relative asset paths would break
    base: '/',
    plugins: [photoPages(), preloadScene()],
    build: {
        rollupOptions: {
            input: {
                main: fileURLToPath(new URL('./index.html', import.meta.url)),
                photos: fileURLToPath(new URL('./photos/index.html', import.meta.url)),
            },
        },
    },
}
