const primary=[
  ["/","Calendário"],["/trilha","Trilha"],["/materiais","Materiais"],
  ["/simulados","Simulados"],["/classificacao","Top 30"],["/perfil","Perfil"],
] as const;
const secondary=[
  ["/diagnostico","Objetivos"],["/planejamento","Planejamento"],["/redacao","Redação"],
  ["/assistente","Assistente"],["/avisos","Avisos"],["/privacidade","Privacidade"],
] as const;
const commonPaths=new Set<string>([...primary,...secondary].map(([path])=>path));

export function renderAtlasPage(html:string,pathname:string,role?:string){
  const legacy=html.match(/<header>[\s\S]*?<\/header>/)?.[0]??"";
  const links=legacy.match(/<a\b[^>]*>[\s\S]*?<\/a>/g)??[];
  const contextLinks=links.filter(link=>/\bid="/.test(link)||!commonPaths.has(link.match(/href="([^"]+)"/)?.[1]??""));
  const current=pathname.startsWith("/simulados/")?"/simulados":pathname;
  const navLink=([path,label]:readonly [string,string])=>
    `<a href="${path}"${current===path?' aria-current="page"':""}>${label}</a>`;
  const staff=role&&role!=="student";
  const more=[...secondary.map(navLink),...(staff?[navLink(["/editorial","Editorial"])]:[])].join("");
  const header=`<a class="skip" href="#atlas-main">Ir para o conteúdo</a>
    <header class="atlas-header">
      <div class="atlas-mast">
        <a href="/" class="atlas-brand" aria-label="Atlas, início"><span class="atlas-mark" aria-hidden="true"></span>Atlas</a>
        <div id="account-tools"${pathname==="/"?" hidden":""}><button id="signout" type="button">Sair</button></div>
      </div>
      <div class="atlas-nav" id="app-nav"${pathname==="/"?" hidden":""}>
        <nav aria-label="Navegação principal">${primary.map(navLink).join("")}</nav>
        <details class="atlas-more"><summary>Mais</summary><nav aria-label="Outras áreas">${more}</nav></details>
      </div>
    </header>
    ${contextLinks.length?`<nav class="section-nav" aria-label="Nesta área">${contextLinks.join("")}</nav>`:""}`;
  return html.replace("</head>",'<link rel="stylesheet" href="/assets/atlas.css"><script type="module" src="/assets/shell.js"></script></head>')
    .replace(legacy||/<body>/,legacy?header:"<body>"+header)
    .replace("<main>",'<main id="atlas-main">');
}
