# DESIGN.md — Sistema Visual do Portfólio

## Identidade Visual
Estética **editorial minimalista e cinematográfica** em tema escuro, com foco total na mídia (vídeos e imagens) e tipografia limpa.

## Design Tokens (`src/styles/tokens.css`)

### Cores e Superfícies (Ink Wash — Concept D)
- **Background (`--color-background` / `--bg`)**: `#252525`
- **Surface (`--color-surface` / `--surface`)**: `#2C2C2C`
- **Surface Elevated (`--color-surface-elevated`)**: `#545454`
- **Text Primary (`--color-text-primary` / `--text`)**: `#CFCFCF`
- **Text Secondary (`--color-text-secondary` / `--muted`)**: `#A6A6A6` (WCAG 2.2 AA ≥ 5.6:1 em `#252525`)
- **Text Subtle (`--color-text-subtle`)**: `#7D7D7D` (uso restrito a divisores, índices e elementos não-textuais)
- **Accent (`--color-accent` / `--accent`)**: `#CFCFCF` (com `--color-accent-ink: #252525`)
- **Border (`--color-border` / `--border`)**: `rgba(207, 207, 207, 0.14)`
- **Border Strong (`--color-border-strong`)**: `#545454`

### Tipografia
- **Display / Heading (`--font-heading`)**: `"Plus Jakarta Sans", sans-serif`
- **Body (`--font-body`)**: `"Inter", sans-serif`

### Layout e Proporções
- **Largura máxima da galeria (`--gallery-max-width`)**: `1240px`
- **Gap da galeria (`--gallery-gap`)**: `18px`
- **Raio de mídia/cards (`--media-radius`)**: `12px`
- **Proporções de mídia suportadas**: `9:16`, `16:9`, `4:3`, `3:2`

### Motion Tokens
- **Durações**: `--duration-quick: 150ms`, `--duration-fast: 250ms`, `--duration-medium: 350ms`, `--duration-slow: 400ms`
- **Easings**:
  - `--ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1)`
  - `--ease-cinematic: cubic-bezier(0.22, 0.82, 0.25, 1)`
  - `--ease-bounce: cubic-bezier(0.34, 1.36, 0.64, 1)`
- **Camadas (`z-index`)**: lightbox (`100`/`105`), intro (`900`), welcome-gate (`950`), intro-brand (`955`), quote-modal (`960`).

## Regras de Arquitetura Visual
- CSS modularizado em `src/styles/` e agregado por `src/styles/index.css`.
- A camada `src/animations/` não deve alterar rotas, persistir dados ou renderizar projetos.
- Respeitar `prefers-reduced-motion` em todas as transições e animações.
