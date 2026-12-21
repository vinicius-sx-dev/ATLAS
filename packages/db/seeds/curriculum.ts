import {pas1MatrixSource,pas1Skills} from "./pas-unb-curriculum.ts";
import {ufpr2027Program,ufpr2027Skills} from "./ufpr-curriculum.ts";
import {unicamp2027Program,unicamp2027Skills} from "./unicamp-curriculum.ts";
import {imeAtiva2027Source,imeFirstPhaseSkills} from "./ime-curriculum.ts";
import {fuvestSkills,fuvestProgramSource} from "./fuvest-curriculum.ts";
// Original short labels, not transcription of institutional documents.
// Source locators and edition uncertainties must be reviewed before publication.
export type SeedSkill={code:string;subject:string;title:string;locator:string;prerequisites:string[]};
const groups=(prefix:string,subject:string,labels:string[],locator:(n:number)=>string):SeedSkill[]=>labels.map((title,index)=>({
  code:prefix+'-'+String(index+1).padStart(2,'0'),subject,title,locator:locator(index+1),prerequisites:[]
}));
const enem= [
  ...groups('ENEM-LC','Linguagens',[
    'Meios expressivos e comunicação','Comunicação aplicada a desafios sociais','Informação e função social dos meios','Leitura crítica dos sistemas comunicativos',
    'Vocabulário estrangeiro em contexto','Acesso intercultural pela língua estrangeira','Estrutura textual e uso social em língua estrangeira','Diversidade cultural multilíngue',
    'Movimento e práticas sociais','Adaptação dos hábitos do corpo','Inclusão nas práticas corporais','Arte na sociedade','Estética, cultura e preconceito','Pluralidade de expressões artísticas',
    'Literatura e contexto de produção','Estética literária e construção textual','Permanências sociais na literatura','Encadeamento temático e gêneros','Intenção comunicativa e funções da linguagem','Memória e diversidade linguística',
    'Persuasão verbal e visual','Cotejo de posições em textos','Intenção, público e argumentação','Recursos de convencimento','Variação regional, social e de registro','Adequação linguística em contexto','Português padrão em situações comunicativas','Tecnologias e seus efeitos sociais','Linguagens dos meios tecnológicos','Informação, sociedade e produção de saber'
  ],n=>'Linguagens e Códigos, H'+n),
  ...groups('ENEM-MT','Matemática',[
    'Representações numéricas','Padrões e métodos de contagem','Aplicações de operações aritméticas','Validação de resultados quantitativos','Decisões fundamentadas em números',
    'Orientação espacial e projeções','Propriedades de formas geométricas','Aplicações da geometria','Justificação geométrica','Conversão e relação de unidades','Escalas e representações','Aplicações de medidas','Validação de medições','Decisões com geometria e medidas',
    'Dependência funcional de grandezas','Proporcionalidade direta e inversa','Argumentação sobre variação','Decisões baseadas em variação','Expressões algébricas de relações','Leitura de gráficos cartesianos','Modelagem algébrica de problemas','Argumentação algébrica e geométrica','Decisões apoiadas em modelos algébricos',
    'Inferência a partir de dados','Problemas com tabelas e gráficos','Argumentação com dados','Resumo e dispersão de dados','Aplicações de estatística e chance','Argumentação estatística','Decisões sob incerteza'
  ],n=>'Matemática, H'+n),
  ...groups('ENEM-CN','Ciências da Natureza',[
    'Oscilações e ondas na prática','Ciência aplicada a necessidades humanas','Ciência e interpretações cotidianas','Sustentabilidade e intervenção ambiental','Projetos de circuitos domésticos','Leitura de instruções tecnológicas','Critérios de controle de materiais',
    'Transformação e reaproveitamento de recursos','Ciclos e fluxos em ecossistemas','Trajeto e efeitos da poluição','Biotecnologia e responsabilidade','Impactos ambientais de atividades econômicas',
    'Hereditariedade e expressão de características','Funções vitais e regulação','Evidência experimental em biologia','Evolução e classificação biológica','Representação científica de informações','Propriedades e função dos materiais','Métodos científicos para problemas sociais',
    'Dinâmica de corpos e sistemas','Termodinâmica e eletromagnetismo aplicados','Interações radiação-matéria','Escolhas energéticas e consequências',
    'Linguagem química e substâncias','Processos de obtenção de materiais','Recursos minerais e energia na química','Riscos e benefícios de soluções químicas','Adaptação biológica e distribuição','Tecnologias baseadas em organismos','Saúde e ambiente: decisão fundamentada'
  ],n=>'Ciências da Natureza, H'+n),
  ...groups('ENEM-CH','Ciências Humanas',[
    'Documentos e história cultural','Memória coletiva','Origens históricas de manifestações culturais','Cotejo de fontes culturais','Diversidade do patrimônio artístico','Mapas e representações territoriais','Relações internacionais de poder','Estados e deslocamentos populacionais','Organização política e econômica em escalas','Participação coletiva e movimentos sociais',
    'Práticas sociais no tempo e espaço','Justiça e ordem social','Movimentos sociais e poder','Perspectivas sobre instituições','Conflitos e crítica histórica','Técnicas e mundo do trabalho','Tecnologia e território produtivo','Produção e circulação de riqueza','Transformação dos espaços urbanos e rurais','Debate sobre tecnologia e trabalho',
    'Mídia e vida coletiva','Lutas por direitos e políticas públicas','Ética na organização política','Democracia e cidadania','Inclusão social','Ocupação humana e paisagem','Relações históricas entre sociedade e ambiente','Tecnologia e transformação ambiental','Recursos naturais e espaço geográfico','Conservação e degradação em diferentes escalas'
  ],n=>'Ciências Humanas, H'+n)
];
const itaPhysics=groups('ITA-FIS','Física',[
  'Medidas, vetores e dimensões','Descrição dos movimentos','Estática e torque','Dinâmica e quantidade de movimento','Trabalho e conservação de energia','Gravidade e órbitas','Oscilações mecânicas','Hidrostática e escoamentos','Temperatura, gases e termodinâmica','Ondas mecânicas e acústica','Formação de imagens e óptica','Interferência, difração e polarização','Eletrostática e capacitores','Corrente contínua e circuitos','Magnetismo e forças magnéticas','Indução e campos variáveis','Física quântica inicial e relatividade'
],n=>'Anexo D, Física, item '+n);
const itaMath=groups('ITA-MAT','Matemática',[
  'Conjuntos, aritmética e indução','Sequências e progressões','Funções, equações e desigualdades','Trigonometria','Complexos e raízes','Polinômios e equações','Contagem e probabilidade','Álgebra matricial e sistemas','Geometria euclidiana plana','Geometria cartesiana e cônicas','Geometria espacial e volumes'
],n=>'Anexo D, Matemática, item '+n);
const itaChem=groups('ITA-QUI','Química',[
  'Ciência química e investigação','Propriedades e estados da matéria','Misturas e separação','Periodicidade e substâncias','Estrutura atômica e massas','Mol, gases e estequiometria básica','Ligações e interações moleculares','Soluções e efeitos coligativos','Reações e balanços quantitativos','Equilíbrio de reações','Energia e espontaneidade química','Velocidade de reações','Química inorgânica e soluções aquosas','Oxirredução e eletroquímica','Química orgânica e isômeros','Moléculas biológicas','Polimerização e materiais','Química dos ciclos ambientais'
],n=>'Anexo D, Química, item '+n);
const itaEnglish=groups('ITA-ING','Inglês',['Leitura global de textos autênticos','Inferência lexical e gramática em contexto','Síntese, intenção e relações discursivas'],()=> 'Anexo D, Inglês');
const itaPortuguese=groups('ITA-POR','Português',['Formação e classes das palavras','Estrutura sintática, regência e pontuação','Relações semânticas e intertextualidade','Recursos estilísticos','Interpretação e diversidade linguística','Literatura do Brasil e de Portugal'],n=>'Anexo D, Português, item '+n);
const itaWriting=groups('ITA-RED','Redação',['Tese e desenvolvimento argumentativo','Organização, coerência e coesão','Adequação à escrita padrão'],()=> 'Anexo D, Redação');
// Historical undergraduate course, not a universal degree curriculum or exam replica.
const mitCalculus=groups('MIT1801-CALC','Cálculo diferencial e integral',[
 'Limites, continuidade e derivação elementar','Derivação implícita e funções inversas',
 'Aproximação local e análise de gráficos','Otimização, taxas relacionadas e Newton','Teorema do valor médio e antiderivadas',
 'Integral definida e teorema fundamental','Áreas e volumes por integração','Valor médio, probabilidade e integração numérica',
 'Integrais trigonométricas e substituições','Frações parciais, partes e comprimento de arco','Parametrização e coordenadas polares',
 'Regra de L’Hôpital e integrais impróprias','Séries e aproximações de Taylor'
],n=>['Unit 1 Part A','Unit 1 Part B','Unit 2 Part A','Unit 2 Part B','Unit 2 Part C','Unit 3 Part A','Unit 3 Part B','Unit 3 Part C','Unit 4 Part A','Unit 4 Part B','Unit 4 Part C','Unit 5 Part A','Unit 5 Part B'][n-1]);
// CPNU 2024, historical and specific to the intermediate-level block.
const cnu2024=[
 ...groups('CPNU8-LP','Língua Portuguesa',['Leitura e interpretação','Organização discursiva e articulação textual','Grafia das palavras','Estrutura lexical e significação','Processos de formação lexical','Constituintes da oração','Relações entre orações','Morfologia e função sintática das classes','Figuras e sentidos não literais','Pontuação e efeitos de sentido'],n=>'Anexo IV, Língua Portuguesa, agrupamento '+n),
 ...groups('CPNU8-DR','Noções de Direito',['Direitos fundamentais, sociais e políticos','Administração na Constituição','Fundamentos do direito administrativo','Entidades e organização administrativa federal','Agentes públicos e regime funcional','Poderes da administração','Atos administrativos e seus efeitos','Prestação e delegação de serviços','Controles, responsabilidade e improbidade','Processo administrativo federal'],n=>'Anexo IV, Noções de Direito, '+(n<=2?'parte '+n:'parte III, item '+(n-2))),
 ...groups('CPNU8-MT','Matemática',['Números, divisibilidade e potências','Unidades, conversão e grandezas','Razões, percentuais e matemática financeira','Equações e sistemas','Modelos funcionais','Progressões','Métodos de contagem','Eventos e probabilidades','Interpretação e resumo de dados','Geometria de figuras planas','Geometria de sólidos'],n=>'Anexo IV, Matemática, item '+n),
 ...groups('CPNU8-RB','Realidade Brasileira',['História política e econômica do Brasil contemporâneo','História e luta antirracista','Povos indígenas e direitos','Estratificação e desigualdades sociais','Cultura, mobilização social e minorias','Economia e distribuição da riqueza','Sustentabilidade e ambiente','Biomas e conservação','Energia e clima','Dinâmica demográfica','Urbanização e redes de cidades','Infraestrutura urbana e segregação','Questão agrária e trabalho rural','Brasil e relações internacionais','Cidadania constitucional'],n=>'Anexo IV, Realidade Brasileira, item '+n),
 ...groups('CPNU8-RD','Redação',['Desenvolvimento do tema e argumentação','Coesão, coerência e organização','Expressão escrita e norma padrão'],()=> 'Edital, seção 7.1.2, prova de redação')
];
export const sourceSets={
  pasUnb2026:{url:pas1MatrixSource,title:'Matrizes de Referências — PAS 1',publisher:'Universidade de Brasília / Cebraspe',edition:'Versão dez/2022, aplicável desde o subprograma 2023',rights:'Referência por link e rótulos Atlas. Subprograma 2026/2028, conhecimentos com recorte de Inglês. Redação, outros idiomas, obras, etapas seguintes e retificações exigem curadoria independente.',consulted:'2026-12-21'},
  ufpr2027:{url:ufpr2027Program,title:'Programa Oficial de Prova — Vestibular UFPR 2027',publisher:'Núcleo de Concursos / UFPR',edition:'2027 — programa com retificação 21/2026',rights:'Link e agrupamentos originais Atlas. Sessão geral com o recorte de Inglês. Demais línguas, provas específicas e confirmação independente das retificações ficam pendentes.',consulted:'2026-12-21'},
  unicamp2027:{url:unicamp2027Program,title:'Programa das Provas — Vestibular Unicamp 2027',publisher:'Comvest / Unicamp',edition:'2027 — programa da Comvest',rights:'Link e agrupamentos originais Atlas para a primeira fase. Nenhum trecho das leituras obrigatórias foi reproduzido. Segunda fase, provas específicas e revisão de fontes pendentes.',consulted:'2026-12-21'},
  imeAtiva2027:{url:imeAtiva2027Source,title:'Edital nº 2 de 5 de maio de 2026 — IME CFG/Ativa',publisher:'Instituto Militar de Engenharia / Diário Oficial da União',edition:'2026/2027 — CFG/Ativa',rights:'Referência por link e rótulos Atlas autorais. Conferir retificações e discrepância de edição no preâmbulo antes da publicação. Recorte: primeira fase, sem matérias exclusivas da segunda fase.',consulted:'2026-12-20'},
  fuvest2027:{url:fuvestProgramSource,title:'Programa do Vestibular FUVEST 2027',publisher:'Fundação Universitária para o Vestibular / Universidade de São Paulo',edition:'2027 — programa e Resolução CoG 9008, Anexo II',rights:'Apenas referência por link; agrupamentos Atlas não oficiais. Revisão independente das retificações, leituras obrigatórias e cobertura antes da publicação. Segunda fase por carreira e competências específicas ainda não mapeadas.',consulted:'2026-12-20'},
  cpnu8:{url:'https://www.gov.br/gestao/pt-br/concursonacional/editais/edital_bloco8_versaoretificada-21nov2024.pdf',title:'Edital 08/2024 CPNU — Bloco 8, versão retificada',publisher:'Ministério da Gestão e da Inovação em Serviços Públicos',edition:'2024 — alterações de 09/10 e 21/11/2024',rights:'Apenas referência por link, rótulos e exercícios autorais. Concurso histórico, não edital vigente; revisão jurídica e editorial independente obrigatória antes de publicar.',consulted:'2026-12-18'},
  mit1801:{url:'https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/',title:'18.01SC Single Variable Calculus — course outline',publisher:'Massachusetts Institute of Technology, OpenCourseWare',edition:'Fall 2010 — undergraduate independent study',rights:'Referência por link ao programa histórico; mapeamento Atlas em português e exercícios originais, sem creditação MIT ou reprodução de avaliações. Revisão independente obrigatória.',consulted:'2026-12-18'},
  enem:{url:'https://download.inep.gov.br/download/enem/matriz_referencia.pdf',title:'Matriz de referência ENEM',publisher:'INEP',edition:'Documento histórico; reconferir publicação 2026',rights:'Referência por link; rótulos originais Atlas; não redistribui prova nem documento.',consulted:'2026-12-16'},
  ita:{url:'https://www.vestibular.ita.br/instrucoes/edital_2027.pdf',title:'Edital de admissão ITA 2027',publisher:'Instituto Tecnológico de Aeronáutica',edition:'Edital 2027 — Anexo D traz cabeçalho 2026',rights:'Referência por link; rótulos originais Atlas; verificar retificações e discrepância antes da publicação.',consulted:'2026-12-16'},
  enem2026:{url:'https://download.inep.gov.br/download/enem/matriz_referencia.pdf',title:'Matriz de referência ENEM',publisher:'INEP',edition:'ENEM 2026 — conferência no catálogo INEP atualizado em 18/09/2026',rights:'Apenas referência por link; rótulos Atlas autorais. Revisão humana de todas as habilidades e edital 2026 obrigatória.',consulted:'2026-12-17'},
  ita2027:{url:'https://www.vestibular.ita.br/instrucoes/edital_2027.pdf',title:'Edital de admissão ITA 2027',publisher:'Instituto Tecnológico de Aeronáutica',edition:'2027 — §§ 4.1–4.6 e Anexo D (cabeçalho 2026 no documento)',rights:'Apenas referência por link; rótulos Atlas autorais; confirmar retificações e divergência de cabeçalho na revisão independente.',consulted:'2026-12-17'}
} as const;
export type SeedMatrix={key:string;objective:string;edition:string;phase:string;source:keyof typeof sourceSets;skills:SeedSkill[]};
export const seedMatrices:SeedMatrix[]=[
  {key:'pas-unb-2026-2028-etapa1-conhecimentos-ingles',objective:'PAS/UnB',edition:'Subprograma 2026 — 2026/2028',phase:'Primeira etapa — conhecimentos, Inglês',source:'pasUnb2026',skills:pas1Skills},
  {key:'ufpr-2027-sessao-geral-ingles',objective:'UFPR',edition:'2027',phase:'Sessão geral — Inglês',source:'ufpr2027',skills:ufpr2027Skills},
  {key:'unicamp-2027-primeira-fase',objective:'Unicamp',edition:'2027',phase:'Primeira fase — prova objetiva',source:'unicamp2027',skills:unicamp2027Skills},
  {key:'ime-cfg-ativa-2026-2027-fase1',objective:'IME — CFG/Ativa',edition:'2026/2027',phase:'Primeira fase — exame objetivo',source:'imeAtiva2027',skills:imeFirstPhaseSkills},
  {key:'fuvest-2027-primeira-fase',objective:'FUVEST',edition:'2027',phase:'Primeira fase — conhecimentos gerais',source:'fuvest2027',skills:fuvestSkills},
  {key:'enem-matriz-referencia-historica',objective:'ENEM',edition:'Referência histórica — revisão 2026 pendente',phase:'Prova objetiva — matriz de referência',source:'enem',skills:enem},
  {key:'ita-2027-fase1',objective:'ITA',edition:'2027 — Anexo D a verificar',phase:'Primeira fase',source:'ita',skills:[...itaMath,...itaPhysics,...itaChem,...itaEnglish]},
  {key:'ita-2027-fase2',objective:'ITA',edition:'2027 — Anexo D a verificar',phase:'Segunda fase',source:'ita',skills:[...itaMath,...itaPhysics,...itaChem,...itaPortuguese,...itaWriting]},
  // Exact edition candidates. Old draft identities remain unchanged; the
  // independent reviewer must confirm the source and choose the active edition.
  {key:'enem-2026-candidato-edicao',objective:'ENEM',edition:'2026',phase:'Prova objetiva — matriz de referência',source:'enem2026',skills:enem},
  {key:'ita-edicao-2027-fase1',objective:'ITA',edition:'2027',phase:'Primeira fase',source:'ita2027',skills:[...itaMath,...itaPhysics,...itaChem,...itaEnglish]},
  {key:'ita-edicao-2027-fase2',objective:'ITA',edition:'2027',phase:'Segunda fase',source:'ita2027',skills:[...itaMath,...itaPhysics,...itaChem,...itaPortuguese,...itaWriting]},
  {key:'mit-18-01sc-fall-2010',objective:'Graduação — MIT 18.01SC',edition:'Fall 2010',phase:'Cálculo de uma variável — estudo independente',source:'mit1801',skills:mitCalculus},
  {key:'cpnu-2024-bloco8-retificado',objective:'CPNU — Bloco 8',edition:'2024 — retificação 21/11/2024',phase:'Primeira etapa — provas objetiva e redação',source:'cpnu8',skills:cnu2024}
];

// Atlas pedagogical proposals; NOT prescribed institutional prerequisite edges.
// An independent editor must validate them together with the draft scope.
const required:Record<string,string[]>={
  'PAS26-MAT-02':['PAS26-MAT-01'],'PAS26-MAT-03':['PAS26-MAT-01'],'PAS26-MAT-04':['PAS26-MAT-01'],
  'PAS26-MAT-08':['PAS26-MAT-06'],'PAS26-MAT-09':['PAS26-MAT-06'],'PAS26-MAT-11':['PAS26-MAT-10'],
  'PAS26-MAT-14':['PAS26-MAT-08','PAS26-MAT-13'],'PAS26-MAT-16':['PAS26-MAT-10','PAS26-MAT-15'],
  'UFPR27-FIS-02':['UFPR27-FIS-01'],'UFPR27-FIS-03':['UFPR27-FIS-02'],'UFPR27-FIS-04':['UFPR27-FIS-03'],
  'UFPR27-MAT-02':['UFPR27-MAT-01'],'UFPR27-MAT-06':['UFPR27-MAT-04','UFPR27-MAT-05'],
  'UFPR27-MAT-08':['UFPR27-MAT-07'],'UFPR27-MAT-09':['UFPR27-MAT-07'],
  'UFPR27-QUI-03':['UFPR27-QUI-02'],'UFPR27-QUI-05':['UFPR27-QUI-03'],'UFPR27-QUI-07':['UFPR27-QUI-04'],
  'UNICAMP27-MAT-02':['UNICAMP27-MAT-01'],'UNICAMP27-MAT-03':['UNICAMP27-MAT-02'],
  'UNICAMP27-MAT-08':['UNICAMP27-MAT-07'],'UNICAMP27-MAT-12':['UNICAMP27-MAT-02'],
  'UNICAMP27-FIS-03':['UNICAMP27-FIS-02'],'UNICAMP27-FIS-04':['UNICAMP27-FIS-02'],
  'UNICAMP27-BIO-02':['UNICAMP27-BIO-01'],'UNICAMP27-QUI-04':['UNICAMP27-QUI-03'],
  'UNICAMP27-QUI-05':['UNICAMP27-QUI-04'],'UNICAMP27-QUI-08':['UNICAMP27-QUI-05'],
  'IME-CFG-MAT-05':['IME-CFG-MAT-04'],'IME-CFG-MAT-06':['IME-CFG-MAT-02'],'IME-CFG-MAT-10':['IME-CFG-MAT-02'],
  'IME-CFG-MAT-12':['IME-CFG-MAT-02'],'IME-CFG-MAT-14':['IME-CFG-MAT-13'],
  'IME-CFG-FIS-02':['IME-CFG-FIS-01'],'IME-CFG-FIS-04':['IME-CFG-FIS-02','IME-CFG-FIS-03'],
  'IME-CFG-FIS-05':['IME-CFG-FIS-04'],'IME-CFG-FIS-06':['IME-CFG-FIS-04'],
  'IME-CFG-FIS-14':['IME-CFG-FIS-13'],'IME-CFG-FIS-16':['IME-CFG-FIS-15'],
  'IME-CFG-QUI-04':['IME-CFG-QUI-03'],'IME-CFG-QUI-07':['IME-CFG-QUI-06'],
  'IME-CFG-QUI-08':['IME-CFG-QUI-07'],'IME-CFG-QUI-14':['IME-CFG-QUI-12','IME-CFG-QUI-13'],
  'IME-CFG-QUI-15':['IME-CFG-QUI-12'],'IME-CFG-QUI-17':['IME-CFG-QUI-11'],'IME-CFG-QUI-22':['IME-CFG-QUI-20'],
  'IME-CFG-QUI-31':['IME-CFG-QUI-20'],
  'FUVEST-MT-02':['FUVEST-MT-01'],'FUVEST-MT-04':['FUVEST-MT-02'],'FUVEST-MT-07':['FUVEST-MT-06'],'FUVEST-MT-09':['FUVEST-MT-08'],
  'FUVEST-FIS-02':['FUVEST-FIS-01'],'FUVEST-FIS-06':['FUVEST-FIS-05'],'FUVEST-QUI-02':['FUVEST-QUI-01'],'FUVEST-QUI-04':['FUVEST-QUI-02'],
  'FUVEST-BIO-02':['FUVEST-BIO-01'],'FUVEST-BIO-03':['FUVEST-BIO-02'],

  'CPNU8-MT-02':['CPNU8-MT-01'],'CPNU8-MT-03':['CPNU8-MT-01'],'CPNU8-MT-05':['CPNU8-MT-04'],'CPNU8-MT-06':['CPNU8-MT-01'],'CPNU8-MT-08':['CPNU8-MT-07'],'CPNU8-MT-11':['CPNU8-MT-10'],
  'MIT1801-CALC-02':['MIT1801-CALC-01'],'MIT1801-CALC-03':['MIT1801-CALC-02'],'MIT1801-CALC-04':['MIT1801-CALC-03'],'MIT1801-CALC-05':['MIT1801-CALC-04'],'MIT1801-CALC-06':['MIT1801-CALC-05'],'MIT1801-CALC-07':['MIT1801-CALC-06'],'MIT1801-CALC-08':['MIT1801-CALC-07'],'MIT1801-CALC-09':['MIT1801-CALC-08'],'MIT1801-CALC-10':['MIT1801-CALC-09'],'MIT1801-CALC-11':['MIT1801-CALC-10'],'MIT1801-CALC-12':['MIT1801-CALC-11'],'MIT1801-CALC-13':['MIT1801-CALC-12'],
  'ENEM-MT-03':['ENEM-MT-01'],'ENEM-MT-08':['ENEM-MT-07'],'ENEM-MT-12':['ENEM-MT-10'],
  'ENEM-MT-16':['ENEM-MT-15'],'ENEM-MT-21':['ENEM-MT-19','ENEM-MT-20'],'ENEM-MT-28':['ENEM-MT-27'],
  'ITA-MAT-02':['ITA-MAT-01'],'ITA-MAT-03':['ITA-MAT-01'],'ITA-MAT-04':['ITA-MAT-03'],
  'ITA-MAT-05':['ITA-MAT-04'],'ITA-MAT-06':['ITA-MAT-03','ITA-MAT-05'],'ITA-MAT-10':['ITA-MAT-03','ITA-MAT-09'],'ITA-MAT-11':['ITA-MAT-09'],
  'ITA-FIS-02':['ITA-FIS-01'],'ITA-FIS-04':['ITA-FIS-02','ITA-FIS-03'],'ITA-FIS-05':['ITA-FIS-04'],'ITA-FIS-06':['ITA-FIS-04'],'ITA-FIS-07':['ITA-FIS-04','ITA-FIS-05'],
  'ITA-FIS-10':['ITA-FIS-07'],'ITA-FIS-12':['ITA-FIS-10','ITA-FIS-11'],'ITA-FIS-14':['ITA-FIS-13'],'ITA-FIS-15':['ITA-FIS-13','ITA-FIS-14'],'ITA-FIS-16':['ITA-FIS-15'],
  'ITA-QUI-07':['ITA-QUI-05'],'ITA-QUI-09':['ITA-QUI-06'],'ITA-QUI-10':['ITA-QUI-09'],'ITA-QUI-11':['ITA-QUI-09'],'ITA-QUI-12':['ITA-QUI-09'],'ITA-QUI-14':['ITA-QUI-09'],'ITA-QUI-16':['ITA-QUI-15'],'ITA-QUI-17':['ITA-QUI-15']
};
for(const matrix of seedMatrices)for(const skill of matrix.skills)skill.prerequisites=required[skill.code]??[];

// Original pedagogical groupings proposed for review, not a claim of official
// institutional nomenclature. The module graph must remain acyclic.
export function seedModuleLabel(skill:SeedSkill){
 const prefix=skill.code.slice(0,skill.code.lastIndexOf("-")),n=Number(skill.code.split("-").at(-1));
 const ranges:Record<string,[number,string][]>={
  "ENEM-LC":[[4,"Comunicação e mídias"],[8,"Línguas estrangeiras"],[11,"Práticas corporais"],[14,"Artes"],[20,"Literatura e gêneros"],[24,"Argumentação"],[27,"Variação e norma"],[30,"Tecnologia e linguagem"]],
  "ENEM-MT":[[5,"Números e operações"],[9,"Geometria"],[14,"Medidas e escalas"],[18,"Variação e proporcionalidade"],[23,"Álgebra e funções"],[30,"Estatística e probabilidade"]],
  "ENEM-CN":[[7,"Ciências e tecnologia"],[12,"Ambiente e recursos"],[19,"Investigação e vida"],[23,"Física e energia"],[27,"Química e materiais"],[30,"Biologia aplicada"]],
  "ENEM-CH":[[5,"História e cultura"],[10,"Território e sociedade"],[15,"Instituições e história"],[20,"Trabalho e tecnologia"],[25,"Cidadania e política"],[30,"Ambiente e território"]],
  "CPNU8-MT":[[3,"Números e medidas"],[6,"Álgebra e funções"],[9,"Contagem e dados"],[11,"Geometria"]],
  "MIT1801-CALC":[[2,"Derivação"],[5,"Aplicações da derivada"],[8,"Integração definida"],[11,"Técnicas de integração"],[13,"Limites e séries"]],
  "IME-CFG-MAT":[[3,"Conjuntos, funções e complexos"],[7,"Equações, polinômios e sequências"],[11,"Contagem, sistemas e trigonometria"],[14,"Geometrias"]],
  "IME-CFG-FIS":[[6,"Mecânica"],[9,"Fluidos, oscilações e termodinâmica"],[12,"Ondas e óptica"],[17,"Eletromagnetismo e física moderna"]],
  "IME-CFG-QUI":[[8,"Matéria e estrutura"],[14,"Reações e soluções"],[19,"Equilíbrio, energia e inorgânica"],[32,"Orgânica e materiais"]],
  "ITA-FIS":[[6,"Mecânica"],[8,"Oscilações e fluidos"],[9,"Termodinâmica"],[12,"Ondas e óptica"],[16,"Eletromagnetismo"],[17,"Física moderna"]],
  "ITA-MAT":[[2,"Aritmética e sequências"],[6,"Álgebra e funções"],[8,"Contagem e sistemas"],[11,"Geometrias"]],
  "ITA-QUI":[[5,"Fundamentos e estrutura"],[9,"Transformações e estequiometria"],[12,"Equilíbrio e energia"],[14,"Inorgânica e eletroquímica"],[18,"Orgânica e materiais"]],
 };
 return ranges[prefix]?.find(([end])=>n<=end)?.[1]??skill.subject;
}
