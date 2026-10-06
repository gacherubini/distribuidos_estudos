# Módulo 09 - Modelo de sistema

## O que este módulo cobre

O deck (23 slides) define o que é um modelo de sistema distribuído e enumera os modelos usados no curso. O modelo é a combinação de três abstrações: processo, canal (enlace) e detector de defeitos (slide 2). Dessa combinação saem os modelos fail-stop, fail-noisy, fail-silent, fail-recovery, fail-arbitrary e a variação aleatorizada (slides 3 a 11). O deck fecha com quoruns e a aritmética de interseção para falhas de parada e falhas bizantinas (slides 12 a 23).

O deck tem 23 páginas. As citações (slide N) se referem a esse PDF. O material base é o livro de Cachin, Guerraoui e Rodrigues, e os slides remetem explicitamente aos módulos 2.2 (links stubborn), 2.5 (links perfeitos autenticados), 2.8 (detector eventualmente perfeito), 2.9 (detector de líder eventual) e 2.10 (detector de líder eventual bizantino). Esses módulos não estão no texto fornecido; as definições correspondentes foram complementadas com a teoria padrão do livro e estão marcadas como complemento.

## Conceitos e definições

### Modelo de sistema distribuído (slide 2)

Um modelo de sistema distribuído é uma combinação de:
- uma abstração de processo;
- uma abstração de comunicação (enlace, canal);
- opcionalmente, uma abstração de detector de defeitos.

Cada componente diz o que pode ser assumido sobre um aspecto do sistema. Trocar qualquer um dos três produz outro modelo, e o que é possível implementar muda.

### Dimensão 1: processos

Crash-stop: o processo executa o algoritmo determinístico que lhe foi atribuído até sofrer uma falha de parada, quando para definitivamente e não se recupera (slides 3 e 4).

Crash-recovery: o processo pode sofrer falhas e se recuperar depois, voltando a participar do algoritmo (slide 7). A recuperação vem com amnésia: o processo esquece o que fez antes da falha, a menos que tenha usado armazenamento estável.

Determinístico versus aleatorizado: no modelo padrão os processos agem conforme uma função determinística de estado e mensagem recebida. O modelo aleatorizado (randomized) permite passos não determinísticos guiados por uma fonte de aleatoriedade (slides 10 e 11).

Bizantino (falha arbitrária): o processo pode se desviar do algoritmo de qualquer forma, inclusive mentindo, omitindo ou forjando mensagens (slide 9).

Um processo é correto quando não falha durante a execução. Falho é o processo que crasha e nunca recupera, o que crasha e recupera infinitas vezes, ou o que se comporta de forma arbitrária, dependendo do modelo.

### Dimensão 2: canais (enlaces)

Links perfeitos (complemento do livro; o slide 6 usa "links perfeitos" sem detalhar):
- PL1 entrega confiável: se p e q são corretos, toda mensagem enviada por p a q é eventualmente entregue;
- PL2 sem duplicação: nenhuma mensagem é entregue mais de uma vez;
- PL3 sem criação: nenhuma mensagem é entregue sem ter sido enviada pelo remetente indicado.

Links stubborn (Módulo 2.2, citado no slide 8):
- SL1 entrega stubborn: se um processo correto p envia uma mensagem m a um processo correto q, e p não crasha depois, então q entrega m infinitas vezes;
- SL2 sem criação.
A leitura prática: o transmissor reenvia para sempre e o receptor vê duplicatas, que precisam ser filtradas na camada de cima. Não há a garantia de "exatamente uma vez" dos links perfeitos.

Links perfeitos autenticados (Módulo 2.5, citado no slide 9):
- propriedades dos links perfeitos mais autenticidade: se q entrega uma mensagem atribuída a p, então p enviou essa mensagem e o conteúdo não foi alterado. Sem autenticação, um processo bizantino pode forjar mensagens em nome de outro.

### Dimensão 3: detectores de defeitos

Detector de falhas perfeito P (slide 4; definição padrão do livro, Módulo 2.8):
- strong completeness (completude forte): todo processo que crasha é permanentemente suspeitado por todo processo correto;
- strong accuracy (acurácia forte): nenhum processo é suspeitado antes de crashar.
Um detector P nunca erra. Ele só é implementável com hipóteses de tempo apertadas (heartbeats com timeout maior que o atraso máximo).

Detector eventualmente perfeito, eventual perfect, notado aqui como detector-EP (Módulo 2.8, citado no slide 5):
- strong completeness;
- eventual strong accuracy: existe um instante após o qual nenhum processo correto é suspeitado.
Pode errar durante um período inicial ou durante períodos de atraso anormal, desde que pare de errar a partir de algum momento.

Detector de líder eventual Omega (Módulo 2.9, citado nos slides 5 e 8):
- existe um instante após o qual todos os processos corretos confiam permanentemente no mesmo processo correto.
Não fornece lista de suspeitos, fornece um líder. É o detector mais fraco suficiente para consenso: Omega mais links confiáveis bastam para resolver consenso no modelo com crash.

Detector de líder eventual bizantino (Módulo 2.10, citado no slide 9):
- mesma ideia de Omega, com processos bizantinos no sistema: eventualmente todos os corretos confiam no mesmo líder correto. É o que dá liveness a algoritmos BFT baseados em líder quando o sistema fica sincronizado.

Nota de arquitetura: os detectores encapsulam hipóteses temporais dentro de propriedades de completude e acurácia. A especificação do algoritmo não menciona relógios nem limites de atraso. O preço é que a hipótese de tempo some da especificação e passa a viver na implementação do detector.

### Armazenamento estável

Armazenamento que sobrevive a crash (disco, WAL). Mitiga a amnésia do modelo crash-recovery: o processo grava o estado antes de agir e relê após recuperar. A gravação precisa ser durável de fato, com flush ou fsync, e a escrita de um registro precisa ser efetiva ou ausente, nunca parcial e corrompida (uma escrita de setor que pode ser interrompida exige alguma forma de carimbo ou checksum).

### Quorum

Quorum é um conjunto de processos com propriedades especiais, tipicamente a propriedade de que quaisquer dois quoruns se intersectam em conjunto não vazio (slide 12). O tamanho e a composição dependem do modelo de falha a ser tolerado. Quoruns são o mecanismo concreto que transforma o modelo de falha em decisões de algoritmo.

## Especificações e propriedades

### Tabela dos modelos (slides 3 a 11)

| Modelo | Processos | Canais | Detector | Comentário |
| --- | --- | --- | --- | --- |
| fail-stop | crash-stop, determinísticos, sem recuperação | perfeitos | perfeito P | hipóteses mais fortes; falha detectada com exatidão (slide 4) |
| fail-noisy | crash-stop | perfeitos | eventualmente perfeito (detector-EP) ou Omega | intermediário entre fail-stop e fail-silent (slide 5) |
| fail-silent | crash-stop | perfeitos | nenhum | processos não obtêm informação sobre falhas alheias (slide 6) |
| fail-recovery | crash-recovery, com amnésia | stubborn | Omega | armazenamento estável mitiga a amnésia (slides 7 e 8) |
| fail-arbitrary | bizantino | perfeitos autenticados | nenhum ou líder eventual bizantino | com o detector bizantino: fail-arbitrary ruidoso (slide 9) |
| randomized | ortogonal aos demais, passos não determinísticos | conforme o modelo base | conforme o modelo base | garantias com probabilidade (slides 10 e 11) |

### fail-stop (slide 4)

Processos crash-stop, canais perfeitos, detector perfeito P. O slide define o processo como determinístico que executa o algoritmo até crashar, sem recuperação. Com P, todo crash é conhecido com exatidão e no momento em que ocorre, o que permite algoritmos que simplesmente excluem o processo falho da computação.

Implicações: consenso determinístico é possível; qualquer problema cuja solução dependa apenas de saber quem está vivo e quem morreu é tratável. Como P não é implementável sem limites de tempo, fail-stop é essencialmente uma forma de assumir sincronia mais um serviço de detecção exato.

### fail-noisy (slide 5)

Mesmos processos crash-stop e os mesmos canais perfeitos do fail-stop, mas o detector é apenas eventualmente perfeito (detector-EP) ou um detector de líder eventual (Omega). O slide chama o modelo de falha ruidosa e o posiciona como caso intermediário entre fail-stop e fail-silent.

Implicações: consenso continua possível. Omega é suficiente para resolver consenso no modelo com crash; o detector-EP pode implementar Omega, logo também basta. A diferença para fail-stop é a espera: enquanto o detector erra, o algoritmo não avança, mas mantém safety. É o modelo de Paxos e Raft na prática.

### fail-silent (slide 6)

Mesmos processos crash-stop e links perfeitos, sem nenhuma abstração de detecção de falhas ou de eleição de líder. Nas palavras do slide, os processos não têm meios de obter qualquer informação sobre a falha de outros processos.

Implicações: este é o modelo do FLP. Consenso determinístico é impossível, mesmo com uma única falha. Um processo lento e um processo morto são indistinguíveis. O que continua possível: difusão confiável e outras abstrações que não exigem decidir na presença de silêncio (contraste com o módulo 10). O módulo 07 mostra por que.

### fail-recovery (slides 7 e 8)

Processos crash-recovery: podem falhar e voltar a participar do algoritmo. O slide enfatiza a amnésia, o fato de o processo esquecer o que fez antes da falha, e aponta armazenamento estável como mitigação. Canais persistentes (stubborn, Módulo 2.2) e detector de líder eventual Omega (Módulo 2.9).

Implicações: algoritmos precisam sobreviver à perda de memória de um processo que volta. O padrão é persistir o estado crítico antes de responder, usar números de época (termos em Raft, ballots em Paxos) para distinguir a "vida antiga" da nova, e lidar com mensagens duplicadas que os links stubborn entregam. Omega também tem que ser adaptado: o líder pode ser esquecido por um processo que reinicia; por isso a eleição considera processos ativos e usa números de incarnação.

### fail-arbitrary (slide 9)

Processos bizantinos e enlaces perfeitos autenticados (Módulo 2.5). O slide observa que esse modelo também poderia ser chamado de modelo de falha silenciosa arbitrária, porque o processo arbitrário pode simplesmente ficar em silêncio. Quando combinado com o detector de líder eventual bizantino (Módulo 2.10), passa a ser chamado de modelo de falha arbitrária ruidosa.

Implicações: algoritmos de quorum precisam de N maior ou igual a 3f mais 1 e de interseções maiores que um processo. Sem autenticação, processos arbitrários forjam mensagens em nome de outros e os protocolos não se sustentam. O consenso determinístico assíncrono continua impossível, então algoritmos BFT reais (PBFT) assumem sincronia parcial para liveness e mantêm safety incondicional.

### randomized (slides 10 e 11)

O slide diz que o modelo tem natureza distinta e pode ser considerado ortogonal a todos os outros. Os processos não são necessariamente determinísticos e podem usar uma fonte de aleatoriedade para escolher entre passos. Tipicamente o algoritmo implementa a abstração com uma certa probabilidade, que se espera elevada. Exemplos citados: difusão probabilística e consenso de Ben-Or.

Implicações: aleatoriedade é um recurso adicional, não uma suposição sobre falhas ou tempo. Ela permite escapar do FLP porque a prova depende do determinismo do passo. A garantia vira probabilística: terminação com probabilidade 1, não para toda execução.

### Quoruns de maioria para falhas de parada (slides 13 a 16)

- Quorum de maioria: qualquer subconjunto com mais de N/2 processos (slide 13).
- Se até f processos falham com f menor que N/2, ainda existe um quorum formado só por processos corretos.
- Consequência de projeto enunciada no slide 13: para manter progresso enquanto f menor que N/2 processos podem falhar, a safety deve valer para qualquer número de processos falhos.
- Exemplo: N igual a 3, f igual a 1 (slide 13); N igual a 5, f igual a 2 (slide 15).
- Contagem de quoruns (slides 14 e 16): o slide calcula C(n,f) igual a n! / (f! (n-f)!) e mostra C(5,2) igual a 10. Para N igual a 5 e quorum de tamanho 3, os quoruns são os 10 subconjuntos de tamanho 3.
- Quaisquer duas maiorias se intersectam em pelo menos um processo, porque cada uma tem mais de N/2 processos e a soma dos tamanhos ultrapassa N. Com f menor que N/2, o conjunto de processos corretos também é maioria, e pelo menos um processo da interseção é correto. É isso que impede duas decisões divergentes.

### Quoruns bizantinos (slides 17 a 23)

- A interseção de dois quoruns tem que conter pelo menos um processo correto, não basta ser não vazia (slides 17 e 19).
- Processos bizantinos podem não responder, então o progresso tem que ser possível com N menos f respostas (slide 18).
- Mesmo que entre as N menos f respostas existam f respostas de nós falhos, é preciso maioria de mensagens de corretos: (N - f) - f maior que f, ou seja, N maior que 3f (slide 18).
- O menor N é 3f mais 1 (slide 18). Equivalentemente, tolerância bizantina requer f menor que N/3, e adota-se N igual a 3f mais 1 (slide 19).
- Nessa configuração, quaisquer dois quoruns se intersectam em pelo menos f mais 1 processos, e entre eles existe pelo menos um correto (slides 18 e 23).
- Derivação alternativa do slide 19: o quorum tem que ter mais de (N mais f)/2 processos, e como f processos podem não responder, é preciso que N menos f seja maior que (N mais f)/2, o que leva a N maior que 3f.
- Tabela típica dos slides 20 e 21: N igual a 4, f igual a 1, Q igual a 3; N igual a 7, f igual a 2, Q igual a 5; N igual a 10, f igual a 3, Q igual a 7. Em geral Q igual a N menos f, que com N igual a 3f mais 1 dá Q igual a 2f mais 1.
- Exemplo do slide 22: f igual a 1, N igual a 4, quorum de tamanho 3, total de C(4,3) igual a 4 quoruns.
- Exemplo do slide 23: f igual a 2, N igual a 7, quorum de tamanho 5, total de C(7,5) igual a 21 quoruns, todos os pares com sobreposição de f mais 1 igual a 3 processos.

### Resumo comparativo das garantias por modelo

| Pergunta | fail-stop | fail-noisy | fail-silent | fail-recovery | fail-arbitrary |
| --- | --- | --- | --- | --- | --- |
| Crash detectado com exatidão? | sempre | eventualmente | nunca | eventualmente (via Omega) | eventualmente (líder bizantino) |
| Consenso determinístico? | sim | sim | não (FLP) | sim, com Omega e armazenamento estável | sim, se N maior ou igual a 3f mais 1 e com sincronia parcial |
| Quorum típico | maioria | maioria | maioria, mas não resolve consenso | maioria | 2f mais 1 de 3f mais 1 |
| Papel do tempo | explícito (bounded) | sincronia parcial | nenhum | sincronia parcial | sincronia parcial para liveness |

## Algoritmos

O deck não traz pseudocódigo. As construções abaixo são as técnicas padrão dos módulos do livro citados nos slides e o cálculo de quoruns que os slides desenvolvem. Cada item indica o que ele implementa e de que suposição depende.

### Detector de falhas com heartbeat e timeout adaptativo (padrão do Módulo 2.8)

```
para cada processo q diferente de mim:
    suspeito[q] := falso
    timeout[q] := valor inicial

periodicamente:
    enviar HEARTBEAT a todos

ao receber HEARTBEAT de q:
    se suspeito[q] então
        suspeito[q] := falso
        timeout[q] := timeout[q] * 2      // revisei a suspeita, o timeout era curto demais
    reiniciar temporizador[q]

ao expirar temporizador[q]:
    suspeito[q] := verdadeiro
```

Explicação passo a passo:
- Os heartbeats geram evidência de vida. Na ausência deles dentro do timeout, o processo entra na lista de suspeitos.
- No modelo assíncrono puro isso não implementa nada, porque não há valor correto para o timeout inicial nem para o crescimento.
- No modelo com sincronia parcial, existe um instante a partir do qual atrasos e velocidades respeitam limites. A partir daí o timeout cresce até ficar maior que o atraso real, para de gerar falsas suspeitas e o detector satisfaz acurácia forte eventual. É a implementação do detector-EP.
- Com um limite de atraso conhecido desde o início, o mesmo esqueleto com timeout fixo e folgado implementa o detector perfeito P do modelo fail-stop.
- O crescimento do timeout é a tradução algorítmica da hipótese temporal: sem crescimento não há convergência; com sincronia permanente, um timeout fixo bastaria.

### Eleição de líder eventual para crash-recovery (padrão do Módulo 2.9)

```
estado estável: incarnacao (contador que só cresce, gravado antes de usar)

ao recuperar:
    incarnacao := incarnacao + 1
    gravar incarnacao em armazenamento estável
    líder := eu
    começar a enviar ALIVE com (meu id, incarnacao)

ao receber ALIVE de q com incarnacao_q menor que a minha:
    parar de me anunciar e adotar q como líder
    reiniciar temporizador para q

ao expirar temporizador do líder atual:
    passar a desconfiar dele e considerar o próximo candidato
```

Explicação passo a passo:
- O número de incarnação distingue mensagens de uma vida anterior das mensagens da vida atual. É a resposta direta à amnésia: o processo que reinicia não pode reaproveitar o que esqueceu.
- O processo com menor incarnação entre os ativos tende a virar líder porque os outros desistem de se anunciar ao vê-lo.
- Mensagens de um líder antigo com incarnação menor são descartadas, o que evita que um processo recuperado seja reconduzido a um estado obsoleto.
- A mesma ideia aparece em Raft como term e em Paxos como ballot ou proposal number.

### Links stubborn na prática (padrão do Módulo 2.2)

```
ao enviar m para q:
    guardar (q, m) em enviados
    enviar m

periodicamente:
    para cada (q, m) em enviados:
        reenviar m

ao entregar m de p:
    entregar para a camada de cima      // duplicatas são possíveis
```

Explicação passo a passo:
- O reenvio periódico substitui a confirmação de recebimento: como o transmissor pode esquecer o que já foi confirmado, ele nunca para de reenviar.
- O receptor recebe cópias repetidas e a camada de cima descarta duplicatas por identificador.
- É a abstração certa para o modelo crash-recovery, no qual um ack recebido antes de um crash não sobrevive na memória do transmissor. Links perfeitos, que prometem entrega exatamente uma vez, exigem memória dos dois lados.

### Escolha de quorum por modelo

```
entrada: N (número de processos), modelo de falha

se modelo é crash (fail-stop, fail-noisy, fail-silent, fail-recovery):
    Q := piso(N/2) + 1                  // maioria
    progresso garantido se f < N/2
    safety vale para qualquer número de falhos

se modelo é bizantino (fail-arbitrary):
    exigir N >= 3f + 1                  // f < N/3
    Q := N - f                          // igual a 2f + 1 quando N = 3f + 1
    qualquer par de quoruns se intersecta em >= f + 1 processos
    ler respostas de Q processos e prosseguir; no mínimo Q - f são de corretos
```

Explicação passo a passo:
- No caso crash, dois quoruns de maioria se cruzam em pelo menos um processo, e como no máximo f menor que N/2 processos podem falhar, a interseção contém um correto.
- No caso bizantino, a interseção precisa ser maior que f, senão ela pode conter apenas processos bizantinos. A escolha Q igual a N menos f garante interseção de pelo menos 2Q menos N igual a N menos 2f, que é maior ou igual a f mais 1 quando N é maior ou igual a 3f mais 1.
- O progresso usa N menos f respostas porque f processos podem estar em silêncio. Entre as respostas, até f podem ser mentira; a contagem de corretos continua majoritária.
- Aritmética do slide 18: (N - f) - f maior que f implica N maior que 3f. Aritmética do slide 19: N - f maior que (N + f)/2 implica o mesmo.

### Mapa de decisão: qual algoritmo é possível

```
se assíncrono e sem detector (fail-silent):
    consenso determinístico: impossível (FLP)
    difusão confiável: possível
senão se crash com P (fail-stop):
    consenso determinístico imediato: possível
senão se crash com detector-EP ou Omega (fail-noisy, fail-recovery):
    consenso determinístico: possível
    liveness só depois que o detector para de errar
senão se bizantino com links autenticados:
    exigir N >= 3f + 1
    PBFT-style: safety sempre, liveness com sincronia parcial
    sem sincronia: usar aleatoriedade (Ben-Or, HoneyBadgerBFT)
```

## Intuição e por quês

Por que combinar três abstrações. Um algoritmo distribuído só pode ser tão forte quanto o que ele assume. Separar o modelo em processo, canal e detector deixa explícito cada pressuposto e permite comparar algoritmos: dois protocolos de consenso podem diferir apenas no detector que exigem. É a diferença entre dizer "assumimos que falhas são detectadas" e dizer "assumimos sincronia parcial e o detector é eventualmente perfeito".

Por que detectores em vez de relógios. Um modelo com limites de tempo obriga a especificar constantes de tempo em cada canal e processo, o que complica a especificação e amarra o algoritmo a uma implementação. O detector encapsula isso em propriedades de completude e acurácia. O slide 30 do deck do módulo 07 resume o argumento: dá para raciocinar com propriedades axiomáticas sem usar tempo explicitamente. A contrapartida é que a hipótese de tempo fica escondida dentro do detector, e um detector forte demais torna o algoritmo impossível de implementar.

Por que fail-noisy fica no meio. Com P, o algoritmo sabe imediatamente quem morreu; com nenhum detector, não sabe nada. Com detector-EP ou Omega, ele sabe a verdade eventualmente. Entre o "imediatamente" e o "nunca" existe uma hierarquia fina de detectores, e Omega é o ponto mais fraco que ainda resolve consenso com crash.

Por que amnésia força projeto diferente. No modelo crash-stop, o processo morto simplesmente não participa mais. No crash-recovery, ele volta sem memória. Quem responde por ele precisa aceitar que ele vai repetir pedidos, que vai perguntar de novo o que já foi decidido e que pode ter esquecido que era líder. Daí vêm os links stubborn (reenvio infinito com duplicatas), os números de época e a necessidade de gravar estado antes de agir.

Por que a interseção bizantina é maior. Dois quoruns de maioria podem se cruzar em um único processo; no modelo crash, esse processo é correto, desde que a minoria falhe. No modelo bizantino, o processo da interseção pode ser um mentiroso que conta histórias diferentes para cada lado. Com interseção de f mais 1, pelo menos um dos processos do cruzamento é correto, e a coerência entre os dois lados aparece.

Por que 3f mais 1. O algoritmo precisa ouvir N menos f respostas para progredir, porque f processos podem ficar em silêncio. Entre as respostas, f podem ser falsas. Para que as respostas corretas ainda sejam maioria dentro do conjunto ouvido, N menos 2f precisa ser maior que f, logo N maior que 3f. Com N igual a 3f mais 1, o quorum de N menos f igual a 2f mais 1 tem pelo menos f mais 1 corretos em qualquer interseção.

Por que aleatoriedade é ortogonal. Ela não descreve como os processos falham nem como as mensagens atrasam. Ela muda o que o processo pode fazer: em vez de um passo determinístico, ele sorteia. Como o FLP usa o determinismo para definir valência de configuração e para construir o escalonador, o sorteio abre uma porta diferente.

## Exemplos reais

Raft em etcd e Consul (fail-noisy com traços de fail-recovery). A eleição de líder usa timeouts aleatórios, que funcionam como um detector de líder eventual: enquanto o cluster está saudável, todos convergem no mesmo líder; sob atrasos, candidatos podem derrubar o líder sem necessidade. Os logs e o estado do termo ficam em disco, então um nó que reinicia volta e recupera o que sabia. Safety não depende de tempo; liveness sim.

Paxos em Chubby e Spanner (fail-recovery com sincronia parcial). Acceptors gravam promessas e valores aceitos em armazenamento estável antes de responder. Quoruns de maioria garantem a interseção de um processo em comum entre propostas concorrentes. A liveness depende de um proposer estável, que é o papel do detector de líder eventual. Ballots mais altos resolvem mensagens de uma vida anterior do processo.

Bancos com write-ahead log (crash-recovery). A transação só é confirmada depois que o registro foi gravado e sincronizado no log. Na recuperação, o sistema relê o log, refaz o que foi confirmado e desfaz o que não foi. É a aplicação canônica de armazenamento estável contra amnésia. No two-phase commit, o coordenador grava a decisão no log antes de respondê-la aos participantes; sem isso, um crash do coordenador deixa estados divergentes.

Elasticsearch (crash-recovery com detecção imperfeita). O estado do cluster e o translog são persistidos em disco. A eleição de mestre exige quorum entre os nós master-eligible, e o estado do cluster só avança com esse quorum. Um nó que reinicia recarrega o estado do disco e volta ao cluster. Nós que param de responder são removidos por timeouts, um detector imperfeito no sentido de fail-noisy.

Watchdog de hardware e sistemas TMR (fail-stop). Um watchdog reinicia a placa quando o software deixa de alimentar o temporizador, o que do ponto de vista do algoritmo transforma travamento em parada observável. Com três réplicas fail-stop, o votador decide pela maioria das saídas e ignora a réplica que parou de responder. A hipótese de fundo é que a réplica pare de forma limpa, sem produzir saída errada, exatamente o pacote do modelo fail-stop.

PBFT e blockchains permissionadas (fail-arbitrary). PBFT usa N maior ou igual a 3f mais 1 réplicas, quoruns de 2f mais 1 certificados e links autenticados entre réplicas; o view change troca o líder quando ele para de responder. A safety vale contra f réplicas bizantinas em qualquer momento; a liveness vale quando a rede se comporta (sincronia parcial). Serviços de ordenação BFT em Hyperledger Fabric seguem esse desenho, enquanto a ordenação Raft do mesmo Fabric é apenas tolerante a crash, com quoruns de maioria.

Bitcoin (modelo diferente de todos os anteriores). Não há filiação fixa, não há detector de falhas e não há eleição de líder clássica. A prova de trabalho faz o papel de sorteio, e a cadeia com mais trabalho acumulado define a ordem. A análise de segurança assume limite para a propagação de blocos e maioria de poder de hash honesto. A finalidade é probabilística: blocos podem ser revertidos em um reorg. Não é uma implementação do modelo fail-arbitrary do livro, justamente porque não há identidades autenticadas nem conjunto fechado de processos.

Ben-Or e HoneyBadgerBFT (randomized). Ben-Or é o exemplo do slide 11: o algoritmo sorteia moedas em rodadas para quebrar a simetria e termina com probabilidade 1. HoneyBadgerBFT é um protocolo BFT assíncrono que usa moeda comum e difusão confiável, sem depender de timeouts para o acordo. Nos dois casos, a terminação é probabilística em vez de garantida para toda execução, o que os livra do FLP.

## Conexões com outros módulos

Módulo 02 (módulos e especificações): o modelo de sistema é a base sobre a qual todo módulo do livro declara suas propriedades e os módulos que usa.

Módulo 06 (sincronia e assincronia): fornece os modelos de tempo. A sincronia parcial é o que viabiliza implementar detector-EP e Omega, e portanto é o que dá liveness a fail-noisy e fail-recovery.

Módulo 07 (FLP): o resultado que explica por que fail-silent não resolve consenso. Também é a origem do argumento de que detectores são a forma limpa de introduzir hipóteses temporais.

Módulo 08 (detectores de defeitos): entra como terceira dimensão do modelo de sistema. As classes P, detector-EP e Omega aparecem nos slides 4, 5 e 8 deste deck.

Módulo 10 (broadcast): cada abstração de difusão declara quais canais e detectores exige. Difusão confiável e difusão atômica com falhas bizantinas são exemplos diretos.

Módulo 11 (consenso): o consenso é resolvido ou não conforme o modelo. A tabela de possibilidades deste README é o resumo.

Módulo 12 (Paxos e Raft): implementações de fail-noisy e fail-recovery com quoruns de maioria, armazenamento estável e detector de líder eventual.

Módulo 13 (variações de consenso): consenso aleatorizado, consenso uniforme e variantes, cada uma exigindo um modelo.

Módulo 14 (PBFT): implementação de fail-arbitrary com quoruns bizantinos, links autenticados e view change.

## Pegadinhas e erros comuns

- Confundir crash-stop com fail-stop. Crash-stop descreve o comportamento do processo. Fail-stop é o pacote inteiro: processo crash-stop mais links perfeitos mais detector perfeito (slides 3 e 4).
- Achar que fail-silent significa "processo silencioso que pode mentir". No slide 6, fail-silent é crash-stop mais links perfeitos sem detector. Não há bizantinismo. A falha é silenciosa no sentido de que ninguém recebe informação sobre ela.
- Ler "noisy" do fail-noisy como perda de mensagens. O ruído está no detector, que pode errar a suspeita (slide 3). Os canais continuam perfeitos.
- Tratar detector-EP e Omega como equivalentes. Omega é mais fraco que o detector-EP e é suficiente para consenso. O slide 5 lista os dois como alternativas para o mesmo modelo, mas as classes são diferentes.
- Achar que fail-recovery permite recuperar memória. A amnésia é a regra (slide 7). Só sobrevive o que foi para armazenamento estável. Um processo que reinicia sem persistência começa de novo.
- Ignorar que armazenamento estável não é mágico. É preciso flush e escrita atômica. Um registro gravado pela metade pode ser lido como lixo depois.
- Usar quorum de maioria com processos bizantinos. Dois quoruns de maioria se cruzam em um processo, que pode ser o bizantino. A interseção precisa ser maior que f (slides 17 e 19).
- Achar que N menos f respostas já são todas de corretos. Não são; até f delas podem vir de falhos (slide 18). O que garante a coerência é a contagem final.
- Errar a aritmética: com N igual a 3f mais 1, o quorum é 2f mais 1 e não 2f; a interseção de dois quoruns é f mais 1 e não 1.
- Confundir safety com liveness ao comparar modelos. Todos os modelos preservam safety quando bem usados; o que muda é a capacidade de progresso.
- Esperar terminação garantida de algoritmo aleatorizado. A garantia é "com probabilidade 1", tipicamente com tempo esperado finito, e não para toda execução.
- Achar que fail-arbitrary exige sorteio sempre. Com links autenticados e quoruns corretos, algoritmos determinísticos funcionam, desde que a liveness possa depender de sincronia parcial.
- Esquecer a ligação com tempo: fail-stop esconde sincronia dentro de P; fail-noisy e fail-recovery escondem sincronia parcial dentro de Omega; fail-silent é o caso sem nenhuma hipótese temporal, e é onde o FLP morde.

## Resumo de bolso

- Modelo de sistema igual a abstração de processo mais canais mais, possivelmente, detector de defeitos (slide 2).
- fail-stop: crash-stop determinístico, links perfeitos, detector perfeito P (slide 4).
- fail-noisy: crash-stop, links perfeitos, detector eventualmente perfeito ou Omega; intermediário (slide 5).
- fail-silent: crash-stop, links perfeitos, nenhum detector; modelo do FLP (slide 6).
- fail-recovery: crash-recovery com amnésia, armazenamento estável, links stubborn, Omega (slides 7 e 8).
- fail-arbitrary: bizantino com links autenticados; com líder bizantino vira fail-arbitrary ruidoso (slide 9).
- randomized: ortogonal, passos não determinísticos, garantias probabilísticas; exemplos: difusão probabilística e Ben-Or (slides 10 e 11).
- Quorum: conjunto com propriedade de interseção, dimensionado pelo modelo de falha (slide 12).
- Crash: maioria com mais de N/2 processos; progresso com f menor que N/2; safety para qualquer número de falhas (slide 13).
- Bizantino: progresso com N menos f respostas; (N menos f) menos f maior que f implica N maior que 3f; adota-se N igual a 3f mais 1 e Q igual a 2f mais 1 (slides 18 e 19).
- Interseção bizantina de f mais 1 processos garante pelo menos um correto (slides 18 e 23).
- Contagem de quoruns: C(n,f), com C(5,2) igual a 10, C(4,3) igual a 4, C(7,5) igual a 21 (slides 14, 16, 22 e 23).
- A escolha do modelo determina quais algoritmos existem: mais hipóteses compram progresso, menos hipóteses preservam generalidade.

## Perguntas de autoavaliação

Cada pergunta tem resposta curta logo abaixo.

1. O que compõe um modelo de sistema distribuído?
   R: Abstração de processo, abstração de canal (enlace) e, possivelmente, abstração de detector de defeitos (slide 2).

2. Qual a diferença entre processo crash-stop e processo crash-recovery?
   R: Crash-stop para e não volta; crash-recovery pode voltar a participar do algoritmo depois da falha, com amnésia (slides 4 e 7).

3. Descreva o modelo fail-stop.
   R: Processos crash-stop determinísticos, canais perfeitos e detector de falhas perfeito P (slide 4).

4. O que o detector P garante?
   R: Completude forte (todo falho é permanentemente suspeitado por todo correto) e acurácia forte (nenhum correto é suspeitado). Ele nunca erra.

5. Descreva o modelo fail-noisy e por que ele é intermediário.
   R: Mesmos processos e canais do fail-stop, com detector eventualmente perfeito ou detector de líder eventual Omega. Fica entre o fail-stop (detecção exata) e o fail-silent (nenhuma informação) (slide 5).

6. Descreva o modelo fail-silent.
   R: Processos crash-stop, links perfeitos, nenhuma abstração de detecção ou eleição. Os processos não obtêm informação sobre falhas alheias (slide 6).

7. Por que fail-silent é o modelo em que o FLP se aplica?
   R: Porque é assíncrono, com processos que crasham sem recuperação, links perfeitos e nenhum detector. Um processo lento e um morto são indistinguíveis, e o consenso determinístico é impossível.

8. O que é amnésia e como o modelo fail-recovery lida com ela?
   R: É a perda da memória do processo ao recuperar. Usa-se armazenamento estável para persistir o estado, links stubborn para reenviar apesar de confirmações esquecidas e números de época para distinguir vidas do processo (slides 7 e 8).

9. Por que fail-recovery usa links stubborn?
   R: Porque o transmissor pode esquecer o que já foi confirmado antes de um crash. O link reenvia indefinidamente e o receptor filtra duplicatas.

10. O que são links perfeitos autenticados e por que o modelo bizantino precisa deles?
    R: São links perfeitos com autenticidade: uma mensagem entregue como sendo de p foi enviada por p e não foi alterada. Sem isso, processos bizantinos forjam mensagens em nome de outros (slide 9).

11. O que é o modelo fail-arbitrary ruidoso?
    R: O modelo de falha arbitrária combinado com o detector de líder eventual bizantino (slide 9).

12. O que significa dizer que o modelo aleatorizado é ortogonal?
    R: Ele não descreve falhas nem tempo; ele muda o processo, que pode dar passos não determinísticos. Pode ser combinado com qualquer um dos outros modelos (slides 10 e 11).

13. Defina quorum e diga qual propriedade fundamental ele tem.
    R: Conjunto de processos com propriedades especiais, dimensionado pelo modelo de falha. Quaisquer dois quoruns se intersectam em conjunto não vazio (slide 12).

14. Qual o quorum no modelo com crash e até quando há progresso?
    R: Maioria, mais de N/2 processos. Há progresso enquanto f for menor que N/2. A safety vale para qualquer número de processos falhos (slide 13).

15. Deduza o limite N maior que 3f para quoruns bizantinos.
    R: O progresso usa N menos f respostas; mesmo com f respostas falsas, os corretos precisam ser maioria: (N menos f) menos f maior que f, logo N maior que 3f. O menor N é 3f mais 1 (slide 18).

16. Com N igual a 3f mais 1, qual o tamanho do quorum e qual a interseção mínima entre dois quoruns?
    R: Quorum de N menos f igual a 2f mais 1 processos. Dois quoruns se intersectam em pelo menos f mais 1 processos, e entre eles há pelo menos um correto (slides 18 e 19).

17. Quantos quoruns existem com N igual a 7 e quorum de tamanho 5? O que o slide diz sobre as interseções?
    R: C(7,5) igual a 21 quoruns, e todos os pares se sobrepõem em f mais 1 igual a 3 processos (slide 23).

18. Como o modelo de sistema determina quais algoritmos são possíveis?
    R: Cada modelo fixa o que pode ser assumido sobre falhas, comunicação e tempo. Mais suposições compram progresso determinístico; menos suposições preservam generalidade, mas deixam problemas como o consenso fora de alcance sem detectores, aleatoriedade ou sincronia.
