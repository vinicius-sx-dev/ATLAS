# ATLAS — Pacote de reconstrução integral do MVP

16/12/2026 · português brasileiro · especificação para Work, não código executado.

Não é necessário o ZIP perdido. Este pacote consolida o conceito original e as correções V2/V2.1 com a matriz revisada V2.2, que substitui todos os requisitos conflitantes. Os documentos são autônomos; não exigem referências internas antigas. Repositório autorizado: https://github.com/vinicius-sx-dev/ATLAS.git (privado; confirmar estado novamente). GitHub obrigatório desde o primeiro commit.

## Ordem de leitura e execução

1. `WORK_ATLAS_MVP_DO_ZERO.md` — especificação principal, arquitetura, modelo de dados, contratos, algoritmos, todos os módulos, etapas e referências.
2. `MATRIZ_ACEITE.md` — dez critérios binários e cenários verificáveis; é o gate obrigatório de entrega.
3. `GITHUB_E_RECUPERACAO.md` — inicialização, checkpoints remotos, release, clone e restore; obrigação adicional.
4. `FONTES_E_ACERVO.md` — fontes e metas editoriais, matrizes, licenças, processo de revisão.
5. `UX_E_FLUXOS.md` — design system e direção de interface, desktop/mobile, QA real.
6. `V22_INTEGRACOES_E_COLD_START.md` — contratos e harnesses locais, configuração, literatura, parâmetros e evidências de cold start.
7. `PROMPT_WORK.txt` — enviar como comando junto ao ZIP; executar, não apenas planejar.
8. `MANIFESTO_SHA256.txt` — verificar integridade dos arquivos.

## Limites explícitos

Zero legado: construir banco, código e seed novo. Não há recuperação/importação obrigatória de registros antigos. Credenciais SMTP/IA/visão não serão fornecidas; o gate V2.2 exige adaptadores reais plug-and-play e harnesses locais, não chamadas pagas ou entrega externa. Apenas GitHub privado é destino remoto autenticado. Dependências/fontes públicas necessárias à construção podem ser preparadas/licenciadas sem usar credenciais externas, e devem ser reproduzíveis; nenhum provedor externo será chamado durante o E2E. Priors científicos não equivalem a parâmetros universalmente validados; BKT/FSRS operam no primeiro dia e DKT/AKT não calibrado fica fora de decisões. O pacote é uma especificação, não MVP executado.
