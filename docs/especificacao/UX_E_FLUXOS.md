# Direção visual, navegação e fluxos — Atlas

Identidade proposta: interface editorial acadêmica, clara e profissional, sem excesso de gamificação, com verde profundo, superfícies creme, tipografia legível e alto contraste. Implementar tokens claro/escuro e estados sem depender somente da cor. Não há protótipo antigo disponível; este documento é referência autônoma e não captura de produto implementado.

## Design system

Tokens iniciais a validar WCAG AA: `primary #205B46`, `primary-hover #174735`, `canvas #F7F6F0`, `surface #FFFFFF`, `ink #18251E`, `muted #54645A`, `border #DCE3DA`. Estado concluído verde `#207A52`, parcial âmbar escuro `#946313`, perdido vermelho escuro `#B23B3B`, futuro cinza-azulado `#526782`, pessoal violeta discreto. Usar texto e ícone além do preenchimento; ajustar cores conforme contraste real e tema escuro. Tipografia sans para UI (system/Inter licenciado), serif opcional para leitura longa (ex. fonte livre de texto); equações KaTeX com fallback e acessibilidade. Escala 12/14/16/20/24/32, corpo ≥16 no leitor; espaçamento 4/8/12/16/24/32; raio 8–12, bordas discretas. Não transformar todas as seções em cards gigantes. Layout fluido, teclado, leitores de tela, touch target adequado, reduced motion, estados pending/empty/error/degraded, foco visível, dialogs com retorno de foco. Não usar imagens decorativas no fluxo operacional.

## Navegação e páginas obrigatórias

| Página | Objetivo e componentes reais |
|---|---|
| Cadastro/login | E-mail e senha, validação, status envio, reenviar, confirmar, recuperar, sem código exposto. |
| Onboarding | Wizard objetivo→edição/fase→tempo e horários→disciplinas/nível→diagnóstico→prévia→confirmar; seleção contextual, salvar rascunho. |
| Diagnóstico | Timer de tempo ativo, item por vez, texto/fórmula, opção pular, progressão e pausa/retomada, resultado observado/desconhecido, sem gabarito durante teste. |
| Home | Calendário mês/semana/agenda, objetivo, Hoje, filtros, post-its, sessão, revisões, próximos passos; lateral de detalhes, editar/trocar/excluir e undo. |
| Trilhas | Módulos ordenados por grafo, bloqueios/razões, conteúdos e revisões, proficiência, edição do plano com diff. |
| Conteúdos | Biblioteca filtrada, busca, leitor com índice, equações, diagramas, exemplos, prática, notas e recuperação ativa; fonte/versão. |
| Exercícios | Filtros de skill e objetivo, prática adaptativa, opções ou editor matemático/manuscrito, upload, rascunho, feedback por etapa e caderno de erros. |
| Simulados | Banca/edição/fase, tipo fiel ou treino, blueprint, duração, início/retomada, entrega, correção e resultado; sem vazamento de soluções. |
| Redação | Proposta, textos de apoio autorizados, editor e upload, rubricas, feedback inline, reescrita/versões, exercícios direcionados. |
| Recomendados | Obras externas contextuais, nível, motivo, link, acesso, preferências; não listar conteúdo da trilha como recomendação externa. |
| Desempenho | Resumo, gráfico temporal real, domínio/retensão, cobertura, skill map, erros, revisões, escrita e raciocínio; filtros e denominadores. |
| Perfil | Objetivos, disponibilidade, preferências, histórico, notificações, acessibilidade, exportação e exclusão. |
| Admin | Dashboard editorial, matrizes, skills/DAG, lições/blocos, questões/rubricas, provas, livros, mídias, revisão, jobs, notificações, fontes e auditoria. |
| Assistente | Side panel desktop/fullscreen mobile, contexto visível, referências, ferramentas, prévia/confirmar ação, histórico, links/guia/vídeo reais; restrições durante avaliações. |

## Wireframes textuais de referência

Desktop home (1440px):
```
┌─────────────────────────────────────────────────────────────────────────┐
│ Atlas   Objetivo atual ▾       Buscar      Notificações      Perfil    │
├──────────────┬──────────────────────────────────────┬───────────────────┤
│ Calendário   │ Hoje ◀ Mês ▶   Mês/Semana/Agenda  +  │ Dia selecionado  │
│ Trilhas      │ Seg Ter Qua Qui Sex Sáb Dom          │ Sessões, revisão  │
│ Conteúdos    │ eventos com hora, cor e estado       │ Editar / mover    │
│ Exercícios   │ post-it pessoal, estudo, descanso    │ Post-it          │
│ Simulados    │                                      │ Próxima ação     │
│ Redação      │                                      │ Motivo pedagógico│
│ Recomendados │                                      │                  │
│ Desempenho   │                                      │                  │
└──────────────┴──────────────────────────────────────┴───────────────────┘
```
Mobile: barra superior objetivo/alertas; semana compacta com agenda diária por padrão, mês alternável; navegação inferior com Home, Trilhas, Prática, Desempenho, Mais (inclui demais destinos); botão de assistente sem cobrir controles. Editar por sheet acessível, alternativa a drag. Evitar rolagem horizontal da página em 320px; tabela/matemática com overflow local e descrição. Não esconder funções desktop. Testar teclado virtual e upload por câmera/galeria.

## Interações decisivas

1. Onboarding ITA não exibe Biologia e ENEM não exibe Computação de graduação; manipulação manual do payload deve falhar. Aluno vê versão/escopo/coverage. Se mudar objetivo, mostrar efeitos, manter histórico e pedir confirmação de plano.
2. Home: clique no dia abre sessões e post-its; drag altera data/hora com preview de conflito, toque e teclado têm menu Mover/Trocar; exclusão/cancelamento distingue evento pessoal de sessão; ação não exclui evidências. Exibir status perdido, futuro, parcial, completo, cancelado/descanso; legendas. Replanejamento recomenda e explica, não sobrepõe evento pessoal.
3. Leitor: índice lateral colapsável, blocos sem interrupção por popup, fonte identificada, ações marcar/nota/exercitar; progresso de leitura não equivale domínio. Resumo IA com fonte e indicação de texto gerado.
4. Questão aberta: editor + anexar foto/PDF; prévia do arquivo, recorte opcional e páginas, transcrição/regiões duvidosas para confirmação. Resultado mostra rubrica, pontos por etapa, trecho de evidência, correção e contestação. Estado aguardando correção, não inventar nota instantânea.
5. Redação: editor e feedback em painel, anotações vinculadas a versão, competências e rubricas com descrição, ações corrigir trecho/treinar/reformular, comparação antes/depois. Nova prova sem assistência separada da reescrita.
6. Desempenho: linha de tempo real, dados vazios instruem diagnóstico; clicar skill abre evidências/datas, nível, confiança, retenção e próximas ações; sem nota arbitrária ou interpolação de lacunas. Mostrar diferenças entre percentual estudado, avaliado, domínio e execução. Acessível em tabela.
7. Assistente: exemplos “O que preciso revisar?”, “Quanto estudei ontem?”, “Explique minha dificuldade em Bayes”, “Mude o estudo de hoje para amanhã”; uso de tools reais com referência a data/skill, diff e confirmação para mudança. Guia de navegação linkado à rota real e vídeos capturados do produto implementado; não simular vídeo.

## QA visual e de interação

Capturar screenshots reais após executar, para 1440×900, 768×1024, 390×844, 320×640, incluindo loading/empty/error e preenchido por ações reais em ambiente isolado. Playwright Chromium, Firefox e WebKit conforme suporte; testar navegação, back/forward, reload, foco, teclado, toque, drag, zoom 200%, contraste, formulários, editor, upload, gráficos e autenticação. Registrar console errors, requests inesperados, acessibilidade axe, layout shift, viewport e commit. Não aceitar screenshot estático, DOM simulado ou protótipo como E2E. Revisar capturas e corrigir regressões; publicar evidências redigidas no repositório/CI. Vídeos de ajuda devem mostrar interface real e ter legendas/transcrição.
