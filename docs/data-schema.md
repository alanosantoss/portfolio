# Schema de Dados e Persistência

## Fonte Canônica (`public/projects.js`)
Define `window.DEFAULT_PROJECTS` como array de `ProjectItem`:

```ts
interface ProjectItem {
  type: "video" | "design";
  category: "video" | "design" | "ia";
  title: string;
  id?: string;       // Obrigatório quando type === "video" (ID YouTube de 11 chars)
  image?: string;    // Obrigatório quando type === "design" (URL https:// ou caminho assets/)
  aspect?: "9:16" | "16:9" | "4:3" | "3:2";
  ratio?: "ratio-9-16" | "ratio-16-9" | "ratio-4-3" | "ratio-3-2";
  tags?: string[];
  visible?: boolean; // Omitido quando true em public/projects.js; false oculta no site público
}
```

O `public/projects.js` é a fonte online da lista: o admin carrega a versão atual de `main` e, ao salvar, grava a lista nesse arquivo pela API do GitHub. O site público também busca o arquivo online ao iniciar e usa a cópia incluída no build se a rede estiver indisponível. A ordem do array define a ordem dos vídeos no grid.

## Chaves de Armazenamento
- `localStorage`:
  - `portfolio_projects_v2` / `portfolio_projects`: cópia local e alterações pendentes do painel admin.
  - `portfolio_gh_token`: Token do GitHub salvo apenas localmente pelo usuário no painel admin.
- `sessionStorage`:
  - `portfolio_intro_seen`: `"1"` após conclusão da introdução cinematográfica.
  - `portfolio_welcome_seen`: `"1"` após seleção ou fechamento do Welcome Gate.
  - `portfolio_welcome_cat`: Categoria travada (`video` | `design` | `ia`).
