# Arquitetura de Animações (GSAP)

## Registro Central
`src/animations/gsap.ts` importa explicitamente `gsap`, `Flip` (`gsap/Flip`) e `CustomEase` (`gsap/CustomEase`), registra os plugins uma única vez via `ensureGsapPlugins()` e adiciona a classe `has-gsap-flip` em `<html>`.

## Módulos
- `src/animations/easing.ts`: Registra as curvas `introMorph`, `introReveal`, `introReel` e `introExit` a partir de `INTRO_CONFIG.eases`.
- `src/animations/cinematic-intro.ts`: Executa a intro em oito fases, composta apenas por SVGs vetoriais, CSS e HTML; não insere vídeo, imagens ou thumbs do portfólio. O frame ilustrado, os clipes da timeline e a waveform são SVGs inline. `src/components/intro-controls.ts` oferece em localhost um editor de fases, scrubbing, playback e edição da curva Bézier. As configurações são persistidas no navegador e exportáveis em JSON. O skip por botão e Escape e o handoff para o controlador do Gate preservam o fluxo de sessão. Com `prefers-reduced-motion: reduce`, abre diretamente o Gate.
- `intro-editor.html`: rota de tela cheia para o editor local, disponível em `/intro-editor.html` no Vite. Oferece prévia SVG sem mídia do portfólio, scrubbing de 0–3,4 s a 24 fps, timeline quadro a quadro (82 quadros) ou miniaturas das sete fases, ajuste de duração e curva Bézier; preferências compartilham o armazenamento local do editor compacto.
- `src/animations/gate-transition.ts`: Anima a saída do Welcome Gate e limpa propriedades inline ao concluir.
- `src/animations/lightbox-transition.ts`: Anima abertura, fechamento e troca de slides do Lightbox usando o retângulo do card de origem, com cancelamento seguro de tweens ativos.
