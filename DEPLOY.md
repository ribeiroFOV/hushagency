# HUSH — Site completo

Código-fonte do site institucional HUSH com planeta 3D em WebGL.

## Stack
- React 19 + TanStack Start
- TypeScript + Vite
- Tailwind CSS v4
- Three.js + Lenis
- Nitro para deploy na Vercel

## Rodar localmente

Requer Node.js 20+ e um gerenciador de pacotes (Bun, npm ou pnpm).

```sh
bun install
bun run dev
```

## Deploy na Vercel

O projeto está configurado para TanStack Start + Nitro na Vercel.

1. Mantenha este projeto na raiz do repositório GitHub conectado à Vercel.
2. Confirme na Vercel que o Root Directory aponta para `./` (raiz do repositório).
3. O Framework Preset deve ser `TanStack Start`.
4. Faça push na branch `main`; a Vercel criará um novo deploy automaticamente.

O arquivo `vercel.json` declara o framework e o `vite.config.ts` registra o plugin Nitro.
