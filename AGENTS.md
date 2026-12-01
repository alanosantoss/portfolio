# AGENTS.md — Guia Operacional para Agentes de IA

## Visão Geral e Stack
Portfólio editorial minimalista de Alan Oliveira (edição de vídeo, design e IA), com painel administrativo local/GitHub.
- **Frontend:** Vanilla TypeScript (strict), HTML MPA (`index.html`, `admin.html`), CSS modular com Design Tokens.
- **Build:** Vite (`vite.config.ts`, `base: "./"` para compatibilidade com subdiretório e domínio próprio).
- **Animações:** GSAP (`gsap`, `Flip`, `CustomEase` via npm, centralizado em `src/animations/gsap.ts`).
- **Qualidade:** ESLint, Prettier, Vitest (`tests/unit`, `tests/integration`) e Playwright (`tests/e2e`).
- **Servidor local admin:** `scripts/server.js` (CommonJS, `127.0.0.1:8089`).

## Mapa da Arquitetura
- `public/projects.js`: **Fonte canônica única** de `window.DEFAULT_PROJECTS`. Suporta metadados estendidos do Portfolio 2.0 (`slug`, `client`, `summary`, `description`, `services`, `tools`, `deliverables`, `outcomes`, `beforeImage`, `afterImage`, `featured`, `caseStudy`).
- `src/main.ts`: Ponto de entrada único do site público; delega para `src/core/app.ts`.
- `src/core/`: `app.ts` (orquestração e inicialização idempotente), `state.ts` (estado centralizado), `router.ts` (roteamento por `#hash`, suporte a `#project/:slug` com fallback de `SecurityError`), `config.ts` (contatos, subcategorias, tokens de intro).
- `src/components/`: `header.ts`, `filters.ts`, `gallery.ts`, `project-card.ts`, `lightbox.ts`, `welcome-gate.ts`, `quote-modal.ts`, `showreel.ts`, `before-after.ts`, `case-study.ts`, `home-intro.ts`, `social-proof.ts`.
- `src/animations/`: `gsap.ts` (registro único), `easing.ts`, `cinematic-intro.ts`, `gate-transition.ts`, `lightbox-transition.ts`.
- `src/services/`: `projects.ts` (validação, normalização, filtros, slugs), `thumbnails.ts` (fallback YouTube), `storage.ts` (wrapper seguro), `whatsapp.ts` (orçamentos contextuais), `analytics.ts` (eventos de conversão), `video-preview.ts` (previews leves em hover), `i18n.ts` (dicionário de internacionalização).
- `src/utils/`: `security.ts` (`escapeHtml`, `isSafeImageUrl`, `extractYouTubeId`), `media.ts`, `dom.ts`, `preload.ts`.
- `src/styles/`: CSS modularizado em `tokens.css`, `reset.css`, `global.css`, `header.css`, `filters.css`, `layout.css`, `gallery.css`, `lightbox.css`, `welcome-gate.css`, `quote-modal.css`, `portfolio-evolution.css`, `animations.css`, `responsive.css`, agregados por `index.css`.
- `src/admin/`: `main.ts`, `editor.ts`, `project-manager.ts`, `github.ts`, `storage.ts`, `admin.css`.

## Fluxo de Inicialização (`src/core/app.ts`)
1. `<script data-intro-boot>` no `<head>` aplica `html.intro-pending` antes da primeira pintura.
2. `initApp()` garante idempotência, registra plugins GSAP, valida nós obrigatórios do DOM e lê projetos.
3. Inicializa contatos, modal de orçamento, navegação, lightbox e listeners globais (`hashchange`, `popstate`, `storage`, `resize`, `keydown`).
4. Renderiza categoria inicial e dispara `runCinematicIntro`, que ao concluir inicia `welcomeGateController.init()`.

## Regras Críticas e Segurança
- **Nunca** use `any`, `@ts-ignore` ou desative regras de segurança para contornar erros de tipo.
- **Sempre** sanitize conteúdo dinâmico com `escapeHtml()` e valide URLs externas com `isSafeImageUrl()` antes de inserir no DOM.
- **Nunca** exponha tokens do GitHub no bundle; o token fica apenas em `localStorage` (`portfolio_gh_token`).
- **Animações:** A camada `src/animations/` não deve alterar rotas, persistir dados ou renderizar projetos.
- **Identidade visual:** Preserve paleta (`#111111`, `#181818`, `#ffffff`, `#999999`), tipografia (`Inter`, `Plus Jakarta Sans`) e proporções (`9:16`, `16:9`, `4:3`, `3:2`).

## Documentação Detalhada
Consulte antes de alterar:
- Arquitetura e fluxo: `docs/architecture.md`
- Animações GSAP: `docs/animations.md`
- Schema de projetos e storage: `docs/data-schema.md`
- Build e deploy: `docs/deployment.md`

## Procedimentos de Verificação
Antes de concluir qualquer alteração:
```bash
npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e
```

# DESIGN ENGINEERING SYSTEM

## Mission
Build production-ready interfaces with exceptional visual quality, consistency, usability, accessibility, and performance.
Use Impeccable, Doop MCP, and Emil Kowalski skills as a coordinated design engineering workflow.

## Source of Truth
Always read:
- `PRODUCT.md`
- `DESIGN.md`
- Existing design tokens (`src/styles/tokens.css`)
- Existing UI components (`src/components/`)
- Relevant application architecture (`docs/architecture.md`)

Never introduce a conflicting visual language without explicit authorization.

## Tool Responsibilities

### Impeccable
Use as the primary authority for:
- Visual direction
- Design systems
- Typography
- Color hierarchy
- Spacing and composition
- Responsive layouts
- Accessibility
- Interface consistency
- Visual critique
- Removal of generic AI-generated design patterns

### Doop MCP
Use as the visual prototyping environment.
For new pages and substantial redesigns:
1. Read the product and design documentation.
2. Inspect the existing application.
3. Load the Doop agent guide.
4. Inspect the relevant canvas.
5. Create desktop and mobile design alternatives.
6. Render and inspect frame screenshots.
7. Refine layout and visual hierarchy.
8. Request human approval.
9. Implement only approved designs.

Do not approve designs on behalf of the user.
Do not use prototype HTML as production code without adapting it to the existing application architecture.

### Emil Kowalski Skills
Use for:
- Animation architecture
- Interaction design
- Microinteractions
- Easing curves
- Animation choreography
- Gesture behavior
- Mobile-native interactions
- Animation performance
- UI stress testing

Prefer Emil's specialized animation guidance when general animation recommendations conflict.

## Mandatory Design Workflow

### Phase 1: Context
Read `PRODUCT.md` and `DESIGN.md`.
Understand the user task, existing components, design tokens, constraints, and application architecture.

### Phase 2: Design Direction
Use Impeccable to define the visual direction.
Preserve established design decisions.

### Phase 3: Prototyping
Use Doop MCP for new screens or major redesigns.
Create meaningful variations rather than superficial changes to the same layout.
Inspect screenshots and iterate before implementation.
Skip this phase for minor fixes and routine maintenance.

### Phase 4: Implementation
Implement approved designs using the project's existing framework, components, and architecture.
Preserve existing business logic, APIs, and functionality.
Use reusable components and centralized design tokens.

### Phase 5: Interaction Engineering
Load the relevant Emil Kowalski skills.
Add purposeful motion, interaction feedback, transitions, and gesture behavior only where they improve usability.
Do not reduce or disable site animations based on system motion preferences; animation timing is part of the approved visual identity.
Avoid unnecessary animation dependencies.

### Phase 6: Quality Assurance
Use Impeccable to audit the implemented interface.
Use `review-animations` and `animation-performance` to review interaction quality.
Use `break-ui` to test edge cases.
Verify:
- Responsive layouts
- Keyboard navigation
- Accessibility
- Loading states
- Empty states
- Error states
- Long content
- Visual consistency
- Animation performance
- Build and type checking

### Phase 7: Design Memory
Record approved design decisions in `DESIGN.md`.
Use `learn-taste` to document recurring human corrections.
Never overwrite established design rules without approval.

## Conflict Resolution
Apply the following priority:
1. Explicit user requirements.
2. Functional and accessibility requirements.
3. Approved `DESIGN.md` and design tokens.
4. Approved Doop frames.
5. Impeccable visual design guidance.
6. Emil Kowalski specialized interaction guidance.
7. General framework conventions.

For animation-specific decisions, prefer Emil Kowalski guidance when compatible with the approved design system.
Do not load every skill for every task. Select only the skills relevant to the current work.
