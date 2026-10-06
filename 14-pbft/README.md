# Módulo 14 - PBFT

Fonte e convenções: deck 12 do curso (slides de Miguel Castro e Barbara Liskov, "Practical Byzantine Fault Tolerance", OSDI 1999, cedidos pelos autores e usados por Fernando Dotti na PUCRS). O deck tem 33 páginas. As citações (slide N) apontam para páginas desse PDF, cujo texto extraído está em texto/12-consenso-pbft-slides.txt. Vários trechos vêm de OCR de figuras e perderam símbolos; a notação de mensagens foi reconstruída a partir dos slides e do paper original, e o que é complemento do paper está marcado como tal.

## O que este módulo cobre

O paper descreve um algoritmo de replicação que tolera falhas bizantinas (slide 2). A motivação é direta: ataques maliciosos e erros de software são cada vez mais comuns e podem fazer nós falhos exibirem comportamento arbitrário (slide 2). O algoritmo é replicação de máquina de estados, provê safety e liveness com no máximo f de n réplicas falhas ao mesmo tempo (slide 3) e é prático: uma rodada de ida e volta para operações somente de leitura e duas rodadas para operações de escrita (slide 3).

O deck percorre o modelo de sistema (slides 4 e 5), as propriedades do serviço (slides 6 e 7), a derivação de 3f mais 1 réplicas (slides 8 a 12), o algoritmo com as três fases do caso normal (slides 13 a 23), checkpointing (slide 24), view change (slides 25 a 27), argumentos de correção (slides 28 a 30) e conclusão (slide 31). O slide 32 lista o que ficou de fora: explicações detalhadas, otimizações, experimentos e trabalhos relacionados.

## Conceitos e definições

### Falha bizantina

O nó falho se comporta de forma arbitrária. Ele pode mentir, omitir, atrasar, duplicar ou enviar mensagens inconsistentes para destinatários diferentes. A falha pode vir de ataque ou de bug. O slide 2 argumenta que algoritmos tolerantes a falhas bizantinas tendem a ficar mais importantes justamente porque essas duas origens são cada vez mais frequentes.

### Modelo de sistema (slides 4 e 5)

Rede: pode falhar em entregar, atrasar, duplicar ou entregar fora de ordem (slide 4). Isso é assincronia de rede.

Falhas de nó: assumidas independentes, com implementações diferentes e N-versioning como forma de evitar falhas correlacionadas (slide 4).

Criptografia: assinaturas de chave pública, códigos de autenticação de mensagem (MACs) e digests de mensagem produzidos por funções de hash resistentes a colisão (slide 4). Todas as réplicas conhecem as chaves públicas umas das outras para verificar assinaturas (slide 4).

Adversário (slide 5): muito forte. Ele coordena os nós falhos, atrasa comunicação e pode atrasar nós corretos para causar o maior dano possível ao serviço replicado. O modelo assume que o adversário não consegue atrasar nós corretos indefinidamente e não consegue subverter as técnicas criptográficas acima. A primeira suposição é a sincronia parcial que dá liveness ao protocolo.

### Autenticação na prática (complemento do paper)

O paper usa MACs no caso normal e assinaturas de chave pública em view change e checkpoints. MACs são mais baratos porque exigem apenas chaves compartilhadas entre pares; assinaturas são necessárias quando uma mensagem precisa ser verificável por qualquer réplica, como nos certificados que sobrevivem de uma visão para outra. O slide 4 cita as três técnicas sem entrar nesse detalhe de uso.

### Réplicas, visões e primário (slides 13 e 19)

Réplicas são os processos que implementam o serviço. O conjunto R tem tamanho 3f mais 1 (slide 13). Cada réplica mantém o estado do serviço, executa de forma determinística e começa no mesmo estado (slide 13). As réplicas atravessam uma sequência de configurações chamadas visões, numeradas a partir de 1 (slide 19). Em cada visão uma réplica é o primário e as demais são backups. O primário da visão v é a réplica p tal que p = v mod |R| (slide 19). View change ocorre quando parece que o primário falhou.

### Digest e número de sequência

d é o digest da mensagem m, v é a visão e n é o número de sequência (slides 18 e 21). O par (v, n) identifica a posição de uma requisição no log de cada réplica. O digest identifica o conteúdo, o que permite comparar mensagens sem reenviar o payload.

### prepared e committed-local (slides 20 a 22)

`prepared(m, v, n, i)`: a réplica i tem m no log, tem o pre-prepare de m na visão v com número de sequência n e recebeu 2f mensagens PREPARE de backups diferentes que casam com o pre-prepare (slide 20). Casar significa mesma visão, mesmo número de sequência e mesmo digest. Com o próprio pre-prepare, são 2f mais 1 réplicas alinhadas.

`committed-local(m, v, n, i)`: `prepared(m, v, n, i)` vale e a réplica recebeu 2f mais 1 mensagens COMMIT (slide 22). No paper, o próprio COMMIT entra na conta. É nesse estado que a réplica executa a operação na ordem n.

### Checkpoint estável (slide 24)

Cada nó mantém três coisas: uma cópia do último checkpoint provado, zero ou mais checkpoints não provados e o estado de trabalho atual. Um nó envia mensagem de checkpoint quando gera um checkpoint novo. O checkpoint é provado quando um quorum concorda e então vira estável. Nesse momento o log é truncado e checkpoints antigos são descartados.

### View change (slides 25 a 27)

Backups monitoram o primário. Se um backup recebeu uma requisição que ainda não executou e o timer expira, ele para de aceitar novas operações e inicia a mudança para a visão v mais 1 (slide 25).

A mensagem de view change carrega (slide 25): n, o número de sequência do último checkpoint estável; C, o conjunto de 2f mais 1 mensagens de checkpoint que provam o estado s; P, para cada mensagem m preparada depois de n, o conjunto Pm de mensagens que permitem preparar m na réplica i.

O novo primário da visão v mais 1 junta 2f mensagens de view change válidas (com a sua, o quorum de 2f mais 1) e faz multicast da mensagem new-view (slides 26 e 29). A new-view contém V, o conjunto das mensagens de view change válidas, e O, o conjunto de mensagens pre-prepare (slide 26). O novo primário determina o checkpoint mais recente (min-s) e o maior número de sequência presente nas mensagens prepare (max-s), e cria um pre-prepare na visão nova para cada número de sequência no intervalo min-s até max-s (slide 26). Lacunas viram pre-prepares de requisição nula. Backups verificam O, adicionam ao log, enviam prepare para cada mensagem de O e retomam a operação normal (slide 27).

## Especificações e propriedades

### Propriedades do serviço (slides 6 e 7)

- Clientes emitem requisições ao serviço replicado, que é implementado por n réplicas (slide 6).
- Safety: o serviço satisfaz linearizabilidade e não depende de sincronia (slide 6).
- Liveness: depende de sincronia (slide 6).
- Ambas valem quando no máximo f de n réplicas estão falhas simultaneamente (slides 3 e 6).
- Não há privacidade: uma réplica falha pode vazar informação para o atacante. Não é viável oferecer privacidade tolerante a falhas no caso geral, porque as operações podem fazer computações arbitrárias sobre os argumentos e o estado, e as réplicas precisam da informação em claro para executar com eficiência (slide 7).

### De onde vem 3f mais 1 (slides 8 a 12)

O slide 8 cita Bracha e Toueg para o resultado de otimalidade: 3f mais 1 é o número mínimo de réplicas que permite a um sistema assíncrono prover safety e liveness com até f falhas. A derivação do slide 9 é esta:

1. O progresso tem que ser possível com n menos f réplicas, porque f réplicas podem estar falhas e não responder (slide 9).
2. Em um sistema assíncrono, é possível que as f réplicas que não responderam não estejam falhas, apenas atrasadas. Logo, das n menos f que responderam, até f podem ser falhas (slide 9).
3. As respostas de réplicas não falhas precisam superar em número as respostas falhas: n menos 2f maior que f (slide 9).
4. Isso dá n maior que 3f. O menor valor inteiro é n igual a 3f mais 1 (slide 9).

O slide 12 dá a leitura por interseção de quoruns: quaisquer dois quoruns de n menos f réplicas se intersectam em f mais 1 nós, e portanto pelo menos um nó da interseção é honesto.

Com n igual a 3f mais 1, o quorum de n menos f é 2f mais 1 e dois quoruns quaisquer se intersectam em pelo menos f mais 1 réplicas, das quais pelo menos uma é correta.

### Garantias de cada fase (slides 20, 22 e 23)

- Pre-prepare mais prepare garantem que réplicas não falhas concordam na ordem total das requisições dentro de uma visão (slide 20).
- Commit leva a `committed-local`, e a execução determinística na ordem n produz a resposta r (slides 22 e 23).
- O cliente espera f mais 1 respostas iguais de réplicas diferentes, todas com o mesmo timestamp t e o mesmo resultado r (slide 15). As f mais 1 respostas garantem pelo menos uma resposta de réplica correta.
- O cliente só considera respostas com assinatura válida, e cada resposta carrega a visão v da réplica (slide 15).

### Correção (slides 28 a 30)

Safety, caso normal (slide 28): duas réplicas não falhas concordam no número de sequência das requisições que fazem commit local na mesma visão.

Safety, view change (slide 28): réplicas não falhas também concordam no número de sequência das requisições que fazem commit local em visões diferentes.

O argumento do slide 29: o view change exige 2f mensagens de view change; a mensagem new-view para v' maior que v contém mensagens de view change de um conjunto de 2f mais 1 réplicas. Assim, qualquer mensagem m que ficou preparada em v é propagada para v'. A interseção de quoruns é o que sustenta a propagação: um certificado de preparação em v tem 2f mais 1 réplicas e cruza o quorum de view change em f mais 1 réplicas, com pelo menos uma correta que carrega o certificado.

Liveness (slide 30): assume que os atrasos de mensagem não crescem mais rápido que o período de timeout indefinidamente. Réplicas falhas que não são primário não conseguem impedir o progresso com view changes frequentes: para forçar mudanças é preciso pelo menos f mais 1. O primário falho pode causar view change, mas como o primário roda, ele não pode ser falho por mais de f visões consecutivas. Medidas evitam trocar de visão rápido demais.

### Custo em mensagens

Caso normal: cada fase é um multicast de todas as réplicas para todas, o que dá O(N ao quadrado) mensagens (e O(N ao quadrado) verificações de autenticador). O paper mede duas rodadas de ida e volta para escrita e uma para leitura (slide 3).

View change: o slide 26 descreve a new-view com o conjunto V de view changes e o conjunto O de pre-prepares, e os slides 25 e 27 mostram que cada view change carrega certificados P. A conta padrão de volume de mensagens dá O(N ao cubo):

1. Cada mensagem de view change carrega, para cada requisição preparada depois do checkpoint, um certificado com 2f mais 1 mensagens prepare. Isso já são O(N) mensagens embutidas por requisição, e o conjunto P pode ter O(N) requisições.
2. O novo primário coleta 2f mais 1 dessas mensagens, então só a coleta já movimenta O(N ao cubo) mensagens embutidas.
3. A new-view é um multicast para N réplicas e contém O pre-prepares com seus certificados. Cada pre-prepare ou é a requisição com o certificado de O(N) prepares, ou é a requisição nula; o conjunto inteiro é grande, e multiplicá-lo por N destinatários fecha O(N ao cubo).

O slide não escreve O(N ao cubo); a conta sai da estrutura descrita nos slides 25 a 27 e é o número que a literatura usa para o view change do PBFT. É esse custo que motivou protocolos posteriores com view change linear, como HotStuff, e as otimizações de sincronização do BFT-SMaRt.

### Conclusão do paper (slide 31)

Algoritmo de replicação de máquina de estados para tolerância bizantina. Melhora o desempenho de algoritmos anteriores em mais de uma ordem de magnitude. Protótipo BFS (Byzantine-fault-tolerant NFS), com experimentos e resultados.

## Algoritmos

Nota: o deck mostra o fluxo de mensagens e os predicados, não pseudocódigo no estilo do livro do módulo 13. Os trechos abaixo reconstroem o algoritmo a partir dos slides 14 a 27 e da notação do paper. Nomes de mensagens e variáveis seguem os slides: REQUEST, PRE-PREPARE, PREPARE, COMMIT, REPLY, VIEW-CHANGE, NEW-VIEW, d, v, n, C, P, V, O, min-s, max-s.

### Visão geral do serviço replicado (slide 14)

```
1. O cliente envia a requisição de uma operação ao primário
2. O primário faz multicast da requisição para os backups
3. As réplicas executam a requisição e enviam a resposta ao cliente
4. O cliente espera f + 1 respostas de réplicas diferentes com o mesmo resultado
   esse é o resultado da operação
```

Passo a passo: o protocolo garante safety fazendo todas as réplicas não falhas concordarem com uma ordem total para a execução das requisições, apesar das falhas (slide 14). A ordem total é o que permite execução determinística idêntica em todas as réplicas.

### Cliente (slide 15)

```
estado do cliente: última resposta por cliente no lado das réplicas; timer local

ao executar a operação o:
    envia (REQUEST, o, t, c)σc em ponto a ponto ao primário que acredita ser o atual
        t é o timestamp que dá semântica exactly once
        a mensagem é assinada

espera:
    f + 1 mensagens (REPLY, v, t, c, i, r)σi de réplicas i diferentes,
    com assinatura válida, mesmo t e mesmo resultado r
    quando isso ocorre: r é o resultado da operação

se não recebe respostas a tempo:
    difunde a requisição para todas as réplicas
    réplicas que já processaram a requisição simplesmente reenviam a última resposta
    (cada réplica lembra a última resposta dada a cada cliente)
```

Passo a passo: o timestamp t permite que a réplica reconheça uma retransmissão e responda de novo sem executar duas vezes. As f mais 1 respostas iguais garantem que pelo menos uma réplica correta respondeu, porque no máximo f são falhas. Como todas as réplicas corretas executam a mesma ordem determinística, respostas iguais vêm de execuções iguais.

### Primário e réplica ao receber a requisição (slide 16)

```
Primário:
    ao receber (REQUEST, o, t, c)σc:
        faz multicast atômico da requisição para todos os backups
        usando o protocolo de três fases descrito a seguir

Réplica i:
    ao receber (REQUEST, o, t, c)σc:
        se já tratou esse pedido:
            envia cópia da resposta (exactly once)
        senão:
            calcula r = execute(o) quando a requisição for ordenada
            envia (REPLY, v, t, c, i, r)σi ao cliente
```

Passo a passo: o primário atribui a ordem na fase de pre-prepare. A réplica não responde no instante em que a requisição chega; ela responde depois que a requisição fica committed-local e é executada. O slide 16 resume em "calcula r e envia"; a ordem exata está nos slides 17 a 23.

### Caso normal: pre-prepare, prepare, commit, reply (slides 17 a 23)

Estado de cada réplica (slide 17): estado do serviço, log de mensagens e visão atual.

```
Réplica i na visão v, primário p:

1. pre-prepare
   p recebe REQUEST e atribui um número de sequência n
   p envia (PRE-PREPARE, v, n, d)σp, m para os backups
       d = D(m), o digest de m

2. prepare
   se i aceita o pre-prepare:
       i envia (PREPARE, v, n, d, i)σi para as outras réplicas

   prepared(m, v, n, i) vale quando:
       i tem m no log
       i tem o pre-prepare de m na visão v com número de sequência n
       i recebeu 2f mensagens PREPARE de backups diferentes que casam com o pre-prepare
           casar = mesma visão v, mesmo número de sequência n, mesmo digest d

3. commit
   se prepared(m, v, n, i):
       i envia (COMMIT, v, n, D(m), i)σi para as outras réplicas

   committed-local(m, v, n, i) vale quando:
       prepared(m, v, n, i)
       i recebeu 2f + 1 mensagens COMMIT
           no paper, o próprio COMMIT entra na conta

4. reply
   se committed-local(m, v, n, i):
       r := execute(o)                 // execução determinística, na ordem n
       i envia (REPLY, v, t, c, i, r)σi ao cliente
```

Passo a passo: o pre-prepare fixa (v, n) para a requisição e distribui o digest. O prepare confirma que um quorum de 2f mais 1 réplicas aceitou a mesma (v, n, d); como dois quoruns se cruzam em f mais 1 réplicas e uma é correta, duas réplicas corretas não podem preparar conteúdos diferentes para o mesmo (v, n). O commit confirma que um quorum de 2f mais 1 réplicas está preparado. Isso prepara o terreno para o view change: um pedido que chegou a committed-local em uma visão tem certificado suficiente para sobreviver na visão seguinte. Sem o commit, uma réplica poderia executar uma requisição, falhar, e a requisição reaparecer em posição diferente depois do view change.

### Checkpoints e truncamento do log (slide 24)

```
Periodicamente:
    a réplica gera um checkpoint do estado
    a réplica envia uma mensagem de checkpoint para as outras

Checkpoint provado:
    quando um quorum concorda com o checkpoint (mesmo número de sequência e mesmo estado)
    então o checkpoint fica estável

Cada nó mantém:
    uma cópia do último checkpoint provado
    0 ou mais checkpoints não provados
    o estado de trabalho atual

Depois do checkpoint estável:
    o log é truncado
    checkpoints antigos são descartados
```

Passo a passo: sem checkpoint o log cresce sem limite e os certificados carregados no view change cresceriam junto. As mensagens de checkpoint de um quorum de 2f mais 1 réplicas provam o estado no número de sequência do checkpoint; é esse C que a mensagem de view change carrega (slide 25). O log só pode ser cortado quando a prova existe, senão a réplica perde a capacidade de justificar preparações antigas em uma visão futura.

### View change (slides 25 a 27)

```
Backup i, quando o timer expira com requisição pendente:
    para de aceitar novas operações
    começa a mudança para a visão v + 1
    envia (VIEW-CHANGE, v+1, n, C, P)σi ao novo primário
        n = número de sequência do último checkpoint estável
        C = conjunto de 2f + 1 mensagens de checkpoint que provam o estado s
        P = para cada mensagem m preparada depois de n, o conjunto Pm
            Pm = mensagens necessárias para preparar m na réplica i

Novo primário p da visão v + 1, ao receber 2f VIEW-CHANGE válidas
(mais a sua, formando 2f + 1):
    faz multicast de (NEW-VIEW, v+1, V, O)σp
        V = conjunto das mensagens de view change válidas
        O = conjunto de mensagens pre-prepare
    determina:
        min-s = número de sequência do checkpoint mais recente
        max-s = maior número de sequência presente nas mensagens prepare
    cria um pre-prepare na visão v + 1 para cada número de sequência de min-s até max-s
    anexa O ao seu log
    anexa a prova de estabilidade do checkpoint de sequência min-s, se necessário
    entra na visão v + 1

Backups, ao receber a NEW-VIEW:
    verificam o conjunto O
    adicionam ao log
    enviam prepare para cada mensagem de O
    retomam a operação normal
```

Passo a passo: o view change existe para destituir um primário que não progride. A segurança entre visões vem do conjunto P. Uma mensagem preparada em v tem certificado com 2f mais 1 réplicas; o novo primário recebe view changes de 2f mais 1 réplicas, e a interseção de f mais 1 garante que pelo menos uma réplica correta reporta a preparação. Por isso a NEW-VIEW repropõe tudo entre min-s e max-s, preservando os números de sequência já atribuídos. O primário novo preenche os buracos com requisições nulas, para que a numeração não desloque pedidos posteriores. Se a new-view não chega, um novo timer dispara e a visão avança de novo.

## Intuição e por quês

Por que o cliente espera f mais 1 respostas. Com no máximo f réplicas falhas, qualquer conjunto de f mais 1 respostas contém pelo menos uma réplica correta. Como as réplicas corretas executam a mesma ordem determinística, qualquer resposta correta tem o mesmo resultado. O cliente aceita o valor confirmado por pelo menos uma correta.

Por que prepare precisa de 2f mais 1 no total. Um primário falho pode enviar pre-prepares diferentes para backups diferentes com o mesmo (v, n). Se cada réplica só contasse com a palavra do primário, metade poderia preparar um conteúdo e metade outro. Com 2f mais 1 prepares, dois grupos divergentes se cruzariam em f mais 1 réplicas, com pelo menos uma correta, e uma réplica correta não emite dois prepares com o mesmo (v, n) e digests diferentes.

Por que commit precisa de 2f mais 1. É o certificado que permite a uma requisição sobreviver ao view change. O novo primário coleta view changes de 2f mais 1 réplicas. Se a requisição tem commit de 2f mais 1, a interseção com o quorum do view change tem f mais 1 réplicas, com pelo menos uma correta que carrega o certificado. Sem o commit, a requisição poderia ter sido executada por uma réplica que falhou e não ter prova suficiente para reaparecer na visão nova.

Por que 3f mais 1 e não 2f mais 1. O progresso tem que acontecer com n menos f respostas, e entre essas até f podem ser mentiras. Para que as respostas corretas ainda sejam maioria: n menos 2f maior que f, logo n maior que 3f. A leitura por quorum é equivalente: com n igual a 3f mais 1 e quorum de 2f mais 1, qualquer interseção de dois quoruns tem f mais 1 réplicas, e uma delas é honesta.

Por que o projeto separa safety de sincronia. O slide 6 diz que a safety é linearizabilidade e não depende de sincronia; a liveness depende. Isso responde ao FLP: em assincronia pura, consenso determinístico não termina, mas dá para manter a safety sempre e adiar a decisão. O timeout do view change é uma aposta temporal que afeta apenas o progresso. Se o timeout dispara cedo demais, ocorre uma troca de visão desnecessária, e a safety continua intacta.

Por que o primário roda. Um primário falho pode provocar view changes, mas não pode ser o primário para sempre. A cada visão o primário é outra réplica, então no máximo f visões consecutivas têm primário falho. É isso que torna o liveness possível sob sincronia parcial: cedo ou tarde a vez chega a uma réplica correta, ela recebe as mensagens dentro do timeout e o protocolo volta ao caso normal.

Por que o log é truncado com checkpoints. Quanto maior o log, maiores os conjuntos P que cada view change carrega e maior a prova necessária para estabilizar o estado. O checkpoint prova o estado em um ponto e permite jogar fora tudo antes dele. É também a base para uma réplica que fica para trás recuperar o estado sem reproduzir toda a história.

Por que não há privacidade. As réplicas precisam ver a operação e o estado em claro para executar. Uma réplica falha pode vazar tudo o que viu. Privacidade tolerante a falhas no caso geral exigiria computação sobre dados cifrados em todas as réplicas, o que o paper descarta como inviável para o serviço genérico (slide 7).

## Exemplos reais

BFS, o protótipo do paper (slide 31). O paper implementa um NFS tolerante a falhas bizantinas para mostrar que o algoritmo é prático. É o exemplo canônico de duas rodadas para escrita e uma para leitura, com cliente, primário e backups como nos slides.

Hyperledger Fabric (ordenação de transações). O serviço de ordenação do Fabric entrega os mesmos blocos na mesma ordem para todos os peers, ou seja, oferece atomic broadcast. Nas versões 1.x a ordenação é tolerante a crash (Kafka nas primeiras versões, Raft a partir da 1.4.1). O Fabric v0.6 tinha uma implementação de PBFT, descontinuada na reescrita da arquitetura 1.x. A partir do Fabric v3.0 existe um BFT orderer com a biblioteca SmartBFT, inspirada no BFT-SMaRt, que por sua vez é uma versão não pipelined do PBFT. O mecanismo concreto é o mesmo do módulo: comitê com quóruns de 2f mais 1, troca de líder por view change e certificados de progresso.

BFT-SMaRt (biblioteca de replicação bizantina). Biblioteca Java de replicação de máquina de estados, criada por Bessani e colegas em Lisboa, usada em pesquisas e em um serviço de ordenação BFT para o Hyperledger Fabric (Sousa, Bessani e Vukolić). O mecanismo concreto é uma fase de sincronização para troca de líder derivada do view change do PBFT, com otimizações para redes de longa distância. O SmartBFT do Fabric segue essa linha.

Tendermint e CometBFT (BFT em blockchain). Validadores com peso conhecido, conjunto de tamanho 3f mais 1 na prática e quóruns de 2f mais 1 para prevote e precommit. Não há um primário fixo por toda a execução: cada altura tem um proponente que roda, e a rodada muda quando o proponente não progride, o que é o análogo do view change. Safety não depende de sincronia, liveness depende. O CometBFT é a base de redes Cosmos e também do Global Synchronizer do Canton.

Digital Asset e Canton (ordenação BFT permissionada). O Global Synchronizer do Canton usa consenso BFT com maioria de dois terços para ordenar e confirmar mensagens. Para synchronizers privados, a Digital Asset desenvolveu o CantonBFT (antes chamado DA BFT), um protocolo de ordenação multi-líder inspirado em Narwhal e ISS, no qual cada época tem líderes paralelos rodando instâncias de um algoritmo de ordenação BFT, descrito como uma variante de PBFT. O mecanismo concreto é o mesmo problema do PBFT: comitê fechado, quorum maior que dois terços e troca de líder com timeout.

Blockchains permissionadas em geral. Com conjunto de validadores conhecido, o consenso bizantino clássico rende finalidade determinística, diferente da finalidade probabilística do Bitcoin. É por isso que Fabric, Tendermint, BFT-SMaRt e Canton aparecem quando o requisito é tolerar nós maliciosos sem esperar confirmações probabilísticas.

Sistemas de aviação (redundância com votação). O Boeing 777 usa arquitetura triple-triple: três canais independentes e, dentro de cada canal, três lanes com hardware e software dissimilares, com votação por comparação para mascarar uma lane que discorde. A Airbus usa pares comando/monitor com lanes dissimilares nas leis de controle de voo, e um comparador isola a lane discordante. O princípio que liga isso ao PBFT é a votação com redundância acima do limite de falhas toleradas; a diferença é que a aviação resolve em hardware dedicado e por comparação local, sem protocolo de acordo entre réplicas distribuídas.

N-versioning (slide 4). Escrever o mesmo serviço em implementações independentes é uma tentativa de tornar as falhas independentes, pré-requisito do modelo. É o análogo em software das lanes dissimilares da aviação. O PBFT não exige N-versioning, mas assume que as falhas não são correlacionadas acima do limite f.

## Conexões com outros módulos

Módulo 09 (modelo de sistema): o PBFT vive no modelo fail-arbitrary com links autenticados, quoruns de 2f mais 1 e n igual a 3f mais 1. A derivação n menos 2f maior que f dos slides 9 a 12 é a mesma do módulo de quoruns.

Módulo 10 (broadcast): a difusão bizantina (fase com eco e ready) é a base de disseminação confiável sob falhas arbitrárias. O PBFT resolve a difusão e a ordenação dentro do serviço replicado, e o pre-prepare mais prepare faz o papel de disseminação certificada.

Módulo 11 (consenso): o PBFT é a versão bizantina do mesmo problema do consenso e do atomic broadcast. A diferença estrutural é o custo: em vez de quorum de maioria, quorum de 2f mais 1 de um total de 3f mais 1.

Módulo 12 (Paxos e Raft): são os primos tolerantes a crash. A eleição de líder do Raft e o view change do PBFT resolvem o mesmo problema com aritméticas diferentes: maioria para crash, dois terços para bizantino.

Módulo 13 (variações de consenso): o PBFT implementa o serviço replicado por trás do TO-broadcast e da máquina de estados replicada, com cliente, primário e backups. O view change do PBFT troca o líder; o view change do group membership muda a composição de membros. São coisas diferentes com o mesmo nome.

Módulo 15 (exercícios): a lista de consenso cobre f menor que N/2, f menor que N/3, as fases do PBFT e o custo O(N ao cubo) do view change. Este módulo e o 13 dão a matéria para essas questões.

## Pegadinhas e erros comuns

- Trocar n com o quorum. n igual a 3f mais 1 é o número de réplicas; 2f mais 1 é o tamanho dos quoruns de prepare, commit e view change; f mais 1 é o número de respostas que o cliente espera.
- Achar que o cliente espera 2f mais 1 respostas. Ele espera f mais 1, porque isso já garante uma resposta correta.
- Confundir prepared com committed-local. prepared usa 2f prepares de backups mais o próprio pre-prepare (2f mais 1 réplicas); committed-local pede 2f mais 1 commits.
- Achar que prepare e commit fazem a mesma coisa. Prepare ordena dentro da visão e protege contra primário que equivoque; commit protege a execução através de view changes.
- Achar que dá para executar a requisição logo depois do prepare. Sem o commit, a requisição pode não sobreviver a uma troca de visão e duas réplicas executariam histórias diferentes.
- Confundir os 2f do slide 26 com um quorum incompleto. O novo primário recebe 2f view changes de outros e soma a sua, formando 2f mais 1, como o slide 29 explica.
- Esquecer min-s e max-s. O novo primário repropõe todo o intervalo entre o checkpoint estável e o maior número preparado, com requisições nulas nos buracos. Repropôr apenas até o último número visto deslocaria a numeração.
- Achar que o timeout afeta a safety. Ele só afeta a liveness. Timeout curto gera view change desnecessário, mas nenhuma decisão divergente.
- Achar que f réplicas falhas podem forçar view change infinito. O slide 30 diz que forçar view changes frequentes exige pelo menos f mais 1 réplicas, e o primário roda, então ele não é falho por mais de f visões seguidas.
- Dizer que o PBFT termina em assincronia pura. Não termina. Safety sempre, liveness sob sincronia parcial, no espírito do FLP.
- Achar que 3f mais 1 é folga. É o mínimo; com menos réplicas não dá para prover safety e liveness com f falhas em sistema assíncrono (slides 8 e 9).
- Confundir o O(N ao quadrado) do caso normal com o O(N ao cubo) do view change. O custo cúbico vem do volume de certificados embutidos nas mensagens de view change e new-view, não do número de mensagens soltas.
- Ignorar o checkpoint. Sem checkpoint estável, o log cresce, os certificados P crescem e o view change fica ainda mais caro; além disso, réplicas atrasadas não têm por onde recuperar o estado.
- Achar que o protocolo oferece privacidade. O slide 7 é explícito: réplica falha pode vazar. O modelo oferece safety e liveness, não confidencialidade.
- Achar que assinatura e MAC são intercambiáveis em qualquer lugar. MACs bastam entre pares com chave compartilhada no caso normal; certificados que precisam ser verificáveis por terceiros, como os do view change, exigem assinatura.
- Esquecer que a rede pode duplicar e reordenar. Digest, número de sequência e visão são o que permitem descartar mensagens antigas e reconhecer repetições.
- Achar que o timestamp do cliente é relógio sincronizado. Ele serve para identificar a requisição e dar exactly once, não para ordenar execuções.

## Resumo de bolso

- PBFT é replicação de máquina de estados que tolera falhas bizantinas, com n igual a 3f mais 1 e até f réplicas falhas simultâneas (slides 3, 6 e 13).
- Safety é linearizabilidade e não depende de sincronia; liveness depende de sincronia; não há privacidade (slides 6 e 7).
- Rede pode perder, atrasar, duplicar e reordenar; a autenticação usa assinaturas, MACs e digests resistentes a colisão (slide 4).
- Adversário forte, que coordena falhos e atrasa corretos, mas não indefinidamente e não quebra criptografia (slide 5).
- Derivação de 3f mais 1: progresso com n menos f; até f dos que responderam podem ser falhos; n menos 2f maior que f; logo n maior que 3f (slide 9). Dois quoruns de n menos f se cruzam em f mais 1, e um é honesto (slide 12).
- Visões numeradas, primário p igual a v mod |R|, backups monitoram o primário (slide 19).
- Caso normal em três fases: pre-prepare, prepare, commit, e então reply. O primário propõe (v, n, d); cada réplica prepara com 2f prepares casando; commita com 2f mais 1 commits; executa na ordem n (slides 17 a 23).
- prepared significa 2f prepares de backups mais o pre-prepare; committed-local significa prepared mais 2f mais 1 commits (slides 20 e 22).
- Cliente espera f mais 1 respostas iguais e assinadas; timestamp t dá exactly once; sem resposta a tempo, difunde o pedido e réplicas reenviam a resposta (slide 15).
- Checkpoints periódicos; checkpoint é provado por quorum, vira estável, e permite truncar o log e descartar checkpoints antigos (slide 24).
- View change: backup com pedido pendente e timer expirado para de operar e envia VIEW-CHANGE com n, C (2f mais 1 checkpoints) e P (certificados de preparação); o novo primário com 2f view changes válidas mais a sua emite NEW-VIEW com V e O, calcula min-s e max-s e repropõe o intervalo (slides 25 a 27).
- Safety do view change: o certificado preparado em v cruza o quorum de view change em f mais 1, uma correta carrega a informação, e a mensagem é reproposta em v mais 1 (slides 28 e 29).
- Liveness: atrasos limitados pelos timeouts; primário roda; falhos sem ser primário precisam de f mais 1 para perturbar (slide 30).
- Custo: O(N ao quadrado) no caso normal e O(N ao cubo) no view change em volume de mensagens. Uma leitura e duas rodadas para escrita (slides 3 e 26).

## Perguntas de autoavaliação

Cada pergunta tem resposta curta logo abaixo.

1. O que caracteriza uma falha bizantina e por que o paper a considera cada vez mais relevante?
   R: O nó se comporta de forma arbitrária. Ataques maliciosos e erros de software são cada vez mais comuns e produzem esse comportamento (slide 2).

2. O que a rede pode fazer no modelo do PBFT?
   R: Falhar em entregar, atrasar, duplicar e entregar fora de ordem (slide 4).

3. Quais técnicas criptográficas o modelo usa?
   R: Assinaturas de chave pública, MACs e digests de mensagem com hash resistente a colisão; todas as réplicas conhecem as chaves públicas (slide 4).

4. O que o adversário pode e o que não pode fazer?
   R: Pode coordenar falhos, atrasar comunicação e atrasar corretos; não pode atrasar corretos indefinidamente nem subverter a criptografia (slide 5).

5. Quais são as propriedades do serviço e como se relacionam com sincronia?
   R: Safety é linearizabilidade e não depende de sincronia; liveness depende de sincronia; o serviço não oferece privacidade (slides 6 e 7).

6. Deduza o limite n maior que 3f.
   R: O progresso usa n menos f respostas; até f das respondentes podem ser falhas; as corretas precisam superar as falhas: n menos 2f maior que f, logo n maior que 3f (slide 9).

7. Qual a leitura por interseção de quoruns para o mesmo limite?
   R: Dois quoruns de n menos f se cruzam em f mais 1 réplicas, então a interseção tem pelo menos uma honesta (slide 12).

8. Como o primário de uma visão é escolhido?
   R: p igual a v mod |R|, onde v é o número da visão e R é o conjunto de réplicas (slide 19).

9. Quais são as três fases do caso normal e o que cada mensagem carrega?
   R: pre-prepare com (v, n, d) assinada pelo primário e a mensagem; prepare com (v, n, d, i); commit com (v, n, D(m), i) (slides 18, 21 e 23).

10. Quando uma réplica está prepared?
    R: Quando tem m, o pre-prepare de m em (v, n) e 2f prepares de backups diferentes que casam em visão, número de sequência e digest (slide 20).

11. Quando uma réplica está committed-local e o que ela faz então?
    R: Quando está prepared e recebeu 2f mais 1 commits; então executa r igual a execute(o) e envia a resposta ao cliente (slides 22 e 23).

12. Quantas respostas o cliente espera e por quê?
    R: f mais 1 respostas iguais com assinatura válida, o que garante pelo menos uma resposta de réplica correta (slide 15).

13. Por que o commit é necessário se o prepare já ordena dentro da visão?
    R: Porque o commit cria o certificado que faz a requisição sobreviver a um view change; sem ele, uma requisição executada por uma réplica que falha poderia desaparecer ou mudar de posição (slides 20 e 29).

14. Para que servem os checkpoints?
    R: Truncar o log e descartar checkpoints antigos depois que o estado foi provado por um quorum, evitando crescimento ilimitado e certificados gigantes no view change (slide 24).

15. O que uma mensagem de view change carrega?
    R: O número de sequência do último checkpoint estável, o conjunto C de 2f mais 1 mensagens de checkpoint que provam o estado e o conjunto P de certificados das mensagens preparadas depois do checkpoint (slide 25).

16. O que o novo primário faz ao receber 2f view changes válidas?
    R: Soma a sua, emite a NEW-VIEW com V e O, calcula min-s e max-s, cria pre-prepares para cada número de sequência entre eles preenchendo buracos, anexa ao log e entra na visão nova (slide 26).

17. Por que o view change custa O(N ao cubo) em volume de mensagens?
    R: Cada view change carrega certificados de preparação com O(N) mensagens cada e pode haver O(N) requisições; a new-view com esses certificados é enviada por multicast para N réplicas, o que dá O(N ao cubo) mensagens embutidas (slides 25 a 27).

18. Por que o PBFT tem liveness apesar do FLP?
    R: Porque a liveness depende de sincronia parcial: com atrasos dentro dos timeouts o primário correto progride; em assincronia pura o protocolo preserva safety mas pode não terminar (slides 6 e 30).
