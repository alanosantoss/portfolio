# PRODUCT.md — Portfólio Alan Oliveira

## Visão Geral
Portfólio editorial minimalista de **Alan Oliveira** focado em **edição de vídeo, motion design, direção criativa e IA**, com player cinema integrado (lightbox) para vídeos do YouTube, estudos de caso, comparador antes/depois, modal de orçamento contextual via WhatsApp e painel administrativo local/GitHub.

## Público-Alvo
- Clientes diretos, agências, marcas e produtoras buscando edição de vídeo, motion design, direção criativa e produção assistida por IA.
- Visitantes em desktop e mobile que precisam avaliar rapidamente a qualidade visual, o ritmo de edição e solicitar orçamento.

## Funcionalidades Principais
- **Intro cinematográfica & Welcome Gate**: entrada editorial com transição controlada por GSAP.
- **Galeria filtrável por categorias e subcategorias**: navegação por hash (`#category`, `#project/:slug`).
- **Player Cinema (Lightbox)**: reprodução de vídeos do YouTube, navegação entre projetos e exibição de case study.
- **Comparador Antes/Depois**: visualização interativa de evolução visual.
- **Orçamento contextual (Quote Modal + WhatsApp)**: envio de solicitação com contexto do projeto/serviço.
- **Painel Admin (`admin.html`)**: reordenação e gerenciamento online de projetos em `public/projects.js` pela API do GitHub, sem republicar o GitHub Pages para mudanças no catálogo.

## Stack e Restrições
- **Frontend**: Vanilla TypeScript (strict), HTML MPA (`index.html`, `admin.html`), CSS modular com Design Tokens.
- **Build**: Vite (`base: "./"` para compatibilidade com GitHub Pages e domínio próprio).
- **Animações**: GSAP (`gsap`, `Flip`, `CustomEase`) centralizado em `src/animations/gsap.ts`.
- **Qualidade**: ESLint, Prettier, Vitest (`tests/unit`, `tests/integration`) e Playwright (`tests/e2e`).
- **Segurança**: sanitização obrigatória com `escapeHtml()` e validação com `isSafeImageUrl()`.
