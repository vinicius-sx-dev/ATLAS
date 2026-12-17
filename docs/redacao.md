# Redação ENEM

O revisor registra uma questão aberta já publicada como tema de redação. A revisão precisa conter cinco critérios em ordem, cada um com teto interno de 20 pontos, e referência da cartilha do Inep. A operação conserva o identificador da revisão. Reescritas mantêm a proposta original, inclusive quando o tema deixa de aceitar novas tentativas.

O painel apresenta estimativas formativas na escala de 0 a 1000. As faixas internas 0, 4, 8, 12, 16 e 20 correspondem a 0, 40, 80, 120, 160 e 200 em cada competência. O servidor recusa notas intermediárias, critérios faltantes, trechos fora do texto e somas que não correspondam às notas por competência. O feedback marca trechos ancorados no texto e propõe exercícios de reescrita por competência. A evolução usa as avaliações efetivamente persistidas e distingue tema independente, treino reiterado e reescrita vinculada.

O teste usa a API HTTP real e respostas de teste em servidor local. A avaliação não foi calibrada com pares de corretores humanos ou amostra autorizada do Atlas. Rubricas de outras bancas, portfólio editorial validado e avaliação da qualidade do corretor seguem pendentes.

Fonte: [Cartilha do participante do Enem 2025, Inep](https://download.inep.gov.br/publicacoes/institucionais/avaliacoes_e_exames_da_educacao_basica/a_redacao_no_enem_2025_cartilha_do_participante.pdf)

## Política ITA — versão interna Atlas

O Anexo D do [edital ITA 2027](https://www.vestibular.ita.br/instrucoes/edital_2027.pdf) descreve cinco dimensões qualitativas: tema, tipo textual, coerência, coesão e modalidade. O cabeçalho do Anexo D indica 2026; a divergência está registrada em [acervo-inicial.md](acervo-inicial.md). A política `ita-2027-atlas1` usa essas dimensões como referência, com níveis internos 0, 4, 8, 12, 16 e 20, total 0–100 **não oficial**; não importa a exigência ENEM de proposta de intervenção nem presume uma escala psicométrica publicada pelo ITA. Para publicar temas de produção, revisor independente deve verificar fonte/edição e a qualidade de cada tema. Não há equivalência empírica à nota da banca.

A política do tema permanece vinculada à sua revisão histórica. Cada exercício de reescrita por lacuna salva texto próprio, vinculado ao critério e à versão de avaliação original; exercícios não alteram a nota e não contam como transferência independente. O histórico e as barras cronológicas são separados por banca, derivados dos registros persistidos; as escalas distintas não são comparadas como notas de uma única prova. As validações locais usam temas autorais de teste, sem declarar validade de correção externa.

## Atualização 17/12/2026 — orientação específica da edição 2027

A [página oficial de navegação do vestibular](https://www.vestibular.ita.br/topo.htm)
liga diretamente às [orientações de redação 2027](https://www.vestibular.ita.br/orientacoes_redacao_2027.pdf).
Esse documento esclarece a pertinência temática, o uso de repertório atual e não decorado, o título, a extensão manuscrita de 25 a 35 linhas, a estrutura argumentativa, a articulação lógica e a escrita padrão. O [documento de expectativas da prova 2027](https://vestibular.ita.br/provas/2027_expectativas_da_banca_de_redacao.pdf), publicado no comunicado de 18/11/2026, confirma a importância da argumentação autônoma e contextualizada. Não é uma tabela de pesos aplicável a todos os temas.

A nova versão `ita-2027-atlas2` exige a referência direta às orientações, os cinco critérios na ordem definida e o aviso de extensão/título no editor. Mantém a escala **interna pedagógica**, sem pretender transformar linhas digitais em linhas manuscritas, emitir decisão oficial de desclassificação ou estimar com precisão a nota de banca. A versão anterior permanece disponível para registros históricos; séries longitudinais distinguem as versões. A discrepância do rótulo do programa de matérias 2026 no site permanece relevante para a matriz curricular, mas há orientação expressamente rotulada 2027 para o módulo de redação.

O Inep publicou a [cartilha ENEM 2026](https://www.gov.br/inep/pt-br/centrais-de-conteudo/acervo-linha-editorial/publicacoes-institucionais/avaliacoes-e-exames-da-educacao-basica/a-redacao-do-enem-2026-cartilha-do-a-participante) em 18/09/2026, com cinco competências, formato argumentativo, intervenção e respeito aos direitos humanos. A política `enem-2026-v1` exige essa referência e a ordem canônica de critérios; indica a extensão física máxima de 30 linhas sem inferir essa contagem a partir do campo digital. As versões 2025 são preservadas no histórico. A validação de níveis e offsets permanece server-side.
