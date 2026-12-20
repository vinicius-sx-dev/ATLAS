# Avaliação aberta formativa

Em Materiais, abra uma questão publicada e use **Resolver questão**. Envie texto ou anexo por tentativa. O campo escrito inclui atalhos para símbolos matemáticos. São aceitos PNG, JPEG e WebP de até 4 MB, ou PDF de até 8 MiB e oito páginas. Instale Poppler (`pdfinfo` e `pdftoppm` no PATH) para transcrição de PDFs. O processo usa pasta temporária privada, tempo limitado e imagens rasterizadas de resolução limitada. Os uploads ficam vinculados ao aluno no PostgreSQL, não têm URL pública e não entram no Git.

Quando configurado, o adaptador de visão recebe apenas as imagens da tentativa e devolve uma proposta de transcrição. A tela exige conferência antes de qualquer nota. A interface indica páginas e posições aproximadas de regiões incertas. Se o adaptador estiver desabilitado, o aluno pode registrar a transcrição manualmente, manter a resposta salva e consultar o histórico.

A correção usa a revisão vigente quando a tentativa foi criada. Valida identificadores de critérios, teto de pontos, completude e offsets UTF-16 de evidência. A soma dos pontos por critério é calculada no servidor. O resultado automático é formativo, sujeito a revisão humana e separado de qualquer comprovação de domínio.

Em Contestações, um revisor autorizado pode substituir a avaliação por uma nova versão com parecer. O parecer anterior fica no histórico. A evidência ativa vinculada à habilidade aponta somente para a versão corrente, inclusive após uma contestação. A evidência estruturada ainda precisa integrar os fluxos completos de domínio.
