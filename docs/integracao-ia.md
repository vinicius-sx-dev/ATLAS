# Integração HTTP de IA

Configure `AI_ENABLED=true`, `AI_PROVIDER=openai-compatible`, URL base com o prefixo de versão, chave e modelos de texto, visão e embeddings. Após atualizar a configuração, reinicie a API. Com a integração desabilitada, a fábrica retorna ausência de provedor. A API valida a configuração ao iniciar. O operador controla a URL, a chave e os três modelos. O adaptador exige HTTPS em produção e desativa redirecionamentos.

O protocolo usa `POST /responses` para texto, chamadas de ferramentas e saída estruturada, mais `POST /embeddings` para vetores. A visão envia páginas rasterizadas ou fotos como URLs de dados. O chamador fornece o JSON Schema e valida o resultado novamente antes de persistir qualquer dado. Chamadas retornadas são dados para o chamador. A implementação de autorização, execução e retorno de ferramentas permanece a cargo da camada de aplicação.

As requisições têm timeout, limite de corpo e de tokens de saída. Réplicas podem configurar retentativas limitadas para erros temporários e têm abertura local de circuito. A opção `store: false` é solicitada na API Responses. A política do operador ainda precisa verificar retenção, tratamento de dados e custos do fornecedor antes de ativar a integração para os alunos.

O teste `node --test apps/api/ai/provider.test.ts` usa um servidor HTTP de captura. Ele cobre payload multimodal, JSON Schema, retentativa após erro 429, chamada estruturada de ferramenta, embeddings e recusa. A integração com os fluxos do aluno e a validação externa do fornecedor estão pendentes.

[Referência do endpoint Responses](https://developers.openai.com/api/reference/resources/responses/methods/create)

## Ferramentas de leitura do assistente

Em `/assistente`, mensagens e histórico ficam associados à sessão autenticada. A segunda chamada HTTP do protocolo recebe os resultados das ferramentas autorizadas. A lista inicial cobre objetivos, sessões, tempo de estudo registrado, fila FSRS, evidência formativa, busca elegível e guias de navegação. O tempo agregado usa os intervalos efetivamente verificados em sessões e materiais, recortados pelas datas civis solicitadas; intervalos sobrepostos contam uma só vez. O número de sessões inclui apenas sessões planejadas, e o tempo histórico sem data fica separado. O histórico de auditoria guarda o nome autorizado e o resultado operacional, sem salvar os argumentos ou o corpo dos resultados das ferramentas.

O assistente também pode registrar uma prévia de mudança de horário de uma sessão existente. A interface mostra o horário anterior e o proposto. Apenas uma confirmação autenticada do titular efetiva a mudança. A confirmação revalida a revisão e a disponibilidade em transação, expira após 15 minutos e pode ser repetida sem duplicar a alteração. Replanejamento automático de blocos, comparação de estratégias e integração com provas e diagnóstico permanecem pendentes.
