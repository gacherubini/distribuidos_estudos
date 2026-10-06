# Módulo 01 - Fundamentos: motivação, modelo e pressupostos

Fontes: deck 1.a (motivação, abstrações, roadmap, 42 slides), deck 1.b (modelo de sistema e pressupostos, 32 slides) e o texto 1 (What Models Are Good And What Are Good Models, 11 slides). Citações no formato (A slide n), (B slide n) e (W slide n). Trechos marcados como complemento vêm da teoria padrão do livro Cachin, Guerraoui e Rodrigues, base dos slides.

## O que este módulo cobre

O módulo responde três perguntas: por que sistemas distribuídos existem, o que é um sistema distribuído do ponto de vista de modelo, e como os pressupostos escolhidos mudam o projeto dos algoritmos.

Tópicos cobertos:

- computação moderna e a noção de processo (A slides 4 e 5);
- distribuição inerente e distribuição como artefato: disponibilidade, balanceamento, acesso rápido (A slides 7 a 14);
- replicação máquina de estados, disponibilidade com réplicas independentes e a ligação com difusão atômica e consenso (A slides 15 a 18);
- abstrações de programação e a lista de abstrações distribuídas da disciplina (A slides 36 a 40);
- roadmap histórico: Lamport 1978, FLP 1985, detectores de defeitos 1996, Paxos 1998 e variantes (A slides 26 a 34);
- processos, mensagens, autômatos e passos atômicos (B slides 3 a 5);
- suposições temporais: sincronia, assincronia e sincronia parcial (B slides 6 a 19);
- taxonomia de defeitos de processo: crash, omissão, crash with recovery, eavesdropping e arbitrárias (B slides 20 a 26);
- links de comunicação e tipos de falhas: fair-loss, stubborn, perfect, logged perfect e authenticated (B slides 27 a 32);
- experimentos mentais do texto: problema de coordenação e eleição assíncrona contra síncrona (W slides 3 a 8), mais as perguntas de estudo do W slide 1.

## Conceitos e definições

### Computação moderna e processo (A slide 4)

Um sistema moderno usa múltiplos processos. Processo é a abstração que representa um computador físico ou virtual. Cada processo, sozinho, é um algoritmo centralizado. Os processos ficam distribuídos em ambientes diversos, nuvens, ao redor do globo, e se comunicam por troca de mensagens.

### Os três aspectos fundamentais (A slides 5, 22 a 25)

O slide 5 lista o que diferencia sistemas distribuídos dos demais:

- Tempo: não existe relógio global; computações coexistem com atrasos arbitrários.
- Estados locais: processos têm visões diferentes; decisões precisam ser homogêneas apesar disso.
- Ambientes: falhas parciais, benignas ou não.

O slide 22 complementa: a troca de mensagens traz atrasos não negligenciáveis; a rede é suscetível a atrasos e falhas; processos interagem em condições de execução diferentes, velocidade e indisponibilidade. O slide 25 fecha: esses elementos entram no projeto desde a concepção inicial. O slide 27 cita a definição de Lamport (1978): um sistema é distribuído quando o atraso de transmissão de mensagens não é negligenciável em relação ao tempo entre eventos de um único processo.

### Distribuição inerente e distribuição como artefato (A slides 7 a 14)

Distribuição inerente: o problema em si envolve vários participantes. Exemplos do slide 8: compartilhamento e disseminação de informação, engines de disseminação, sistemas cooperativos multiusuários, espaços compartilhados, controle de processos, editores cooperativos, bases de dados distribuídas, armazenamento distribuído.

Distribuição como artefato: a aplicação não é naturalmente distribuída, mas usa distribuição para obter tolerância a falhas, balanceamento de carga e compartilhamento rápido (A slides 7 e 14).

Os exemplos do deck mostram o tipo de garantia que cada aplicação exige:

- engine de disseminação (publish/subscribe): como garantir que todos os inscritos recebem o mesmo conjunto de mensagens, mesmo com falhas parciais (A slide 9). Se a plataforma não oferece isso, os processos de aplicação precisam se coordenar.
- áudio: tolera perdas, basta best-effort broadcast (A slide 10).
- dados de bolsa: exige reliable broadcast, todos os processos ativos recebem a mesma informação, e possivelmente na mesma ordem (A slide 10).
- controle de processos: cada processo conectado a um sensor; o sensor pode falhar; processos calculam valores com redundância e precisam concordar sobre o conjunto de valores de entrada (A slide 11).
- trabalho cooperativo: vários usuários leem e escrevem objetos compartilhados; é preciso concordar na ordem relativa das operações (A slide 12).
- bases de dados distribuídas: uma transação distribuída deve ser efetivada ou abortada em todas as bases; algoritmos de efetivação atômica (atomic commit) (A slide 13).

### Replicação máquina de estados (A slides 15 a 18)

SMR (state machine replication) torna um serviço centralizado altamente disponível usando replicação. Cópias do serviço rodam em máquinas diferentes, com padrão de falha independente; se uma réplica falha, as outras continuam (A slide 15).

As condições para as réplicas permanecerem consistentes (A slide 17):

- todas partem do mesmo estado inicial;
- todas processam a mesma ordem de entradas;
- o serviço é determinístico: mesmas entradas e mesmo estado levam ao mesmo próximo estado e às mesmas saídas;
- por indução, as réplicas se mantêm consistentes.

A pergunta que sobra é como garantir a mesma ordem. A resposta do slide é difusão confiável em ordem total, também chamada de difusão atômica, e equivalente ao problema do consenso (A slides 17 e 18).

### Disponibilidade com réplicas independentes (A slide 16)

O slide faz a conta com um serviço S com MTBF de 900 horas e MTTR de 100 horas:

```
P(ativo) = MTBF / (MTBF + MTTR) = 900 / 1000 = 0,9
P(falho) = 0,1
```

Com duas réplicas e falhas independentes:

```
P_r(falho) = P(falho)^2 = 0,01
P_r(ativo) = 1 - 0,01 = 0,99
```

O ganho existe porque o sistema só para quando as duas réplicas estão falhas ao mesmo tempo. A conta supõe independência entre as falhas e não contabiliza o tempo de failover.

### Abstrações de programação (A slides 36 a 40)

Programação sequencial usa vetores, registros, listas. Programação concorrente usa threads, semáforos, monitores, canais. Programação distribuída usa a lista do slide 38: estados locais e globais, relógios lógicos, detecção de defeitos, eleição, quóruns, difusões confiáveis, difusão atômica, consenso, variantes do consenso.

O slide 39 resume o espírito do curso: não é 'só' tecnologia. O slide 40 completa: são novas abstrações e novas formas de raciocínio. O slide 41 define a disciplina como os resultados sólidos atuais que permitem construir sistemas confiáveis e de alta funcionalidade a partir de ambientes de baixas garantias, mais a história de como a área se desenvolveu nas últimas três décadas.

### Processos, mensagens e o conjunto Pi (B slides 3 e 4)

O sistema tem N processos distintos, denotados p, q, r, s e assim por diante. O conjunto de processos é denotado por Π. A menos que se diga o contrário, esse conjunto é estático, não se altera, e cada processo conhece a identidade de todos os outros. Às vezes usa-se rank: Π → {1, ..., N} para dar a cada processo um índice único. Em um algoritmo, self denota o processo que executa o código. Tipicamente todos os processos executam o mesmo algoritmo local (B slide 3).

Não existe mapeamento específico da noção abstrata de processo para processadores ou threads reais. Toda comunicação acontece por troca de mensagens, e todas as mensagens trocadas por um algoritmo são únicas (B slide 4). A unicidade é uma suposição de modelagem: permite tratar cada mensagem como identificável e evita ambiguidade na entrega. Os canais que conectam processos são descritos por abstrações próprias.

### Autômatos, passos e passos atômicos (B slide 5)

Um algoritmo distribuído é uma coleção distribuída de autômatos, um por processo. O autômato de um processo regula a maneira como o processo executa seus passos de computação, isto é, como ele reage a uma mensagem. O modelo é reativo: não existe um programa com começo, meio e fim, e sim um conjunto de reações a eventos. Todos os processos são implementados pelo mesmo autômato (mesmo código local). A execução de um algoritmo é uma sequência de passos executados pelos processos (B slide 5).

O que é um passo atômico. O passo é a unidade indivisível de execução do autômato. Cada passo é a reação a uma mensagem de entrada: o processo atualiza seu estado local e envia um conjunto de mensagens. O modelo intercala passos de processos diferentes em ordem arbitrária, mas nunca divide um passo. Nenhum outro processo observa o processo no meio de um passo, e não existe estado intermediário visível. Como consequência, toda a dificuldade vem da ordem em que os passos se intercalam e das falhas, não de efeitos parciais dentro de um processo. Essa propriedade é o que torna viável raciocinar com configurações e provas por indução, como a indução da SMR (A slide 17).

O modelo abstrai o custo da execução local. No modelo síncrono, os limites temporais cobrem comunicação e processamento (B slide 7), e o exemplo de eleição simplifica assumindo processamento local sem custo (B slide 12).

### Suposições temporais (B slides 6 a 19)

O slide 6 separa duas perguntas: se é possível assumir limites temporais, e se existe uma noção temporal disponível para ordenar eventos distribuídos. A segunda pergunta é o assunto dos módulos de relógios físicos e lógicos. A primeira define os três modelos abaixo.

Sincronia (B slide 7). Assumir um sistema síncrono significa assumir que existem limites temporais conhecidos para tempos de comunicação e tempos de processamento. Alternativamente, assumir que existem relógios e que se conhece o desvio máximo de cada relógio em relação ao tempo real, ou seja, relógios sincronizados. O que a sincronia permite (B slide 8): detectar falhas com limites temporais conhecidos, medir atrasos de tráfego, estimar desempenho do pior caso, sincronizar relógios para acesso pelos processos, e fazer coordenação de protocolo baseada em tempo, com timestamps em decisões distribuídas.

Assincronia (B slide 9). Assumir um sistema assíncrono significa não fazer nenhuma suposição sobre tempos de comunicação e de processamento. Não existe limite superior para atraso de mensagem nem para duração de um passo.

Sincronia parcial (B slides 16 a 18). A sincronia parcial assume que as suposições temporais valem eventualmente, sem dizer exatamente quando. Existe um instante a partir do qual as suposições são verdadeiras, mas não se sabe qual. O nome em inglês é eventually synchronous. O slide 18 explica a motivação: sistemas não são sempre síncronos, têm comportamento assíncrono, mas para funcionar precisam que eventualmente o comportamento assíncrono cesse, ou seja, que mensagens sejam entregues e processos computem. Os algoritmos desse modelo devem garantir safety durante a assincronia e progresso durante a sincronia.

O slide 14 resume o dilema: sincronia gera ambientes difíceis de construir e caros; assincronia gera complexidade de protocolos e impossibilidade de terminação do consenso. O slide 15 explica por que a sincronia parcial é o modelo realista: ambientes reais têm comportamento previsível na maior parte do tempo, mas momentos de sobrecarga na rede ou nos nodos tornam o comportamento não previsível. O slide 19 conclui que sistemas assíncronos, parcialmente síncronos e síncronos dão origem a algoritmos diferentes.

Complemento do livro. A literatura clássica (Dwork, Lynch e Stockmeyer, 1988, mostrado no B slide 17) distingue dois casos dentro da sincronia parcial: limites fixos que existem mas não são conhecidos a priori, e limites conhecidos que passam a valer a partir de um instante desconhecido. Os slides usam o segundo caso, com o nome eventually synchronous. Para efeito de projeto, a diferença que importa é se o algoritmo pode depender de um limite que ele conhece, de um limite que existe mas ele não conhece, ou de um limite que só vale depois de um instante que ele não controla.

### Taxonomia de defeitos de processo (B slides 20 a 26)

Definição do slide 20: um defeito (failure) ocorre sempre que o processo não se comporta de acordo com o algoritmo. A unidade de falha é o processo: quando o processo falha, todos os seus componentes falham simultaneamente. A figura do slide 21 tem cinco nós: crash, omission, crash with recovery, eavesdropping e arbitrary.

- Crash (B slide 22). A forma mais simples de falha. O processo executa seu algoritmo corretamente, incluindo a troca de mensagens, até um instante t. A partir de t ele deixa de realizar qualquer computação local e não envia mais mensagens. Diz-se que o processo sofreu uma falha de parada em t, e ele jamais se recupera.
- Omissão (B slide 23). O processo não envia, ou não recebe, uma mensagem que deveria enviar, ou receber, de acordo com seu algoritmo. A omissão pode ser parcial: o processo continua executando outros passos. Complemento da literatura: chama-se send omission a falha que omite envios e receive omission a que omite recepções. O crash é o caso extremo de omissão, em que todas as mensagens a partir de t são omitidas.
- Crash with recovery (B slide 24). O processo pode parar de enviar mensagens e se recuperar depois. É parecido com omissão, com uma diferença: o processo pode sofrer amnésia ao falhar e perder o estado interno. Isso complica o projeto, porque ao se recuperar o processo pode enviar mensagens que contradizem mensagens enviadas antes da falha. Para lidar com isso, às vezes se assume que todo processo tem, além da memória volátil, um armazenamento estável (log), acessível por operações de armazenamento e recuperação.
- Eavesdropping (B slide 25). O ambiente é não confiável; componentes podem ficar expostos a um adversário ou cair sob seu controle. Um processo vaza informações obtidas durante a execução para uma entidade externa. O agente externo pode interceptar comunicações de vários processos e correlacionar tudo o que foi vazado. Esse tipo de falha compromete a confidencialidade dos dados.
- Arbitrárias ou bizantinas (B slide 26). O processo se desvia, de qualquer forma concebível, do algoritmo atribuído. É o comportamento de falha mais geral: nenhuma suposição é feita sobre o processo defeituoso, ele pode produzir qualquer saída e enviar qualquer mensagem. Os termos falha arbitrária e bizantino são sinônimos.

Relação entre as classes: crash é um caso particular de omissão, e omissão é um caso particular de falha arbitrária. Um algoritmo que tolera falhas bizantinas tolera as mais fracas, mas paga um preço maior (mais réplicas e criptografia). Eavesdropping é ortogonal às outras classes: um processo pode seguir o algoritmo em valores e ainda assim vazar informação.

Complemento: falhas temporais. A literatura clássica também classifica a falha temporal, em que o processo segue a especificação de valores mas viola as suposições de tempo, sendo mais lento ou mais rápido do que o modelo supõe. A figura do slide 21 não tem esse nó porque o deck trata o assunto na parte de suposições temporais: em um modelo síncrono, um processo que demora mais que o limite conhecido é, por definição do modelo, um processo com falha temporal, e o algoritmo pode violar suas propriedades por causa disso.

### Links de comunicação (B slides 27 a 32)

A abstração de enlace (link) diz que cada par de processos é conectado por um enlace bidirecional, com conectividade total entre os processos (B slide 27). Diferentes topologias de rede podem implementar essa abstração. As mensagens que trafegam por um enlace são únicas (B slide 28).

Quando os processos são do tipo crash-stop ou crash-recovery, a unicidade é implementável de forma trivial. Quando os processos estão sujeitos a falhas arbitrárias, a rede também pode apresentar tais falhas, e um processo correto pode aceitar e entregar uma mensagem inserida na rede por um adversário. Os algoritmos para esse modelo se apoiam em métodos criptográficos para assegurar a identificação correta do remetente (B slide 28).

Falhas de enlace (B slide 29):

- perda: mensagens podem ser perdidas em trânsito. É razoável supor que a probabilidade de entrega seja diferente de zero, porque é muito improvável que todas as mensagens entre dois processos sejam perdidas sistematicamente, a menos que ocorra uma partição de rede. Uma forma simples de superar a perda é retransmitir até a entrega.
- vazamento, modificação, inserção e retirada: um adversário pode inspecionar, modificar ou impedir a entrega de mensagens. A proteção exige métodos criptográficos. Também aqui se supõe que algumas mensagens chegam, porque impedir toda a comunicação entre dois processos é difícil.

O slide 30 organiza as cinco abstrações de enlace ponto a ponto: três servem ao modelo crash-stop, uma ao crash-recovery e uma ao modelo bizantino. Algumas são mais fortes que outras, no sentido de oferecerem mais garantias de confiabilidade. O slide 31 lista:

| Abstração | Modelo de processo | O que o slide diz |
| --- | --- | --- |
| fair loss links | crash-stop | links que podem perder |
| stubborn links | crash-stop | implementam retransmissão, mas permitem duplicatas entregues |
| perfect links | crash-stop | entregam exatamente uma vez cada mensagem enviada |
| logged perfect links | crash-recovery | adicionam gravação de mensagens para recuperação posterior, o que permite recuperar mensagens passadas |
| authenticated links | arbitrário | adicionam mecanismos criptográficos para impedir que um processo gere mensagens se passando por outro |

O slide 31 também trata os problemas do modelo arbitrário: forjar mensagens é contido por autenticação; vazamento é contido por codificação e criptografia, garantindo que só o destino abre a mensagem; retirada de mensagens só é possível se o processo bizantino estiver no caminho (for roteador), e retirar algumas mensagens equivale a fair loss links, enquanto retirar todas equivale a uma falha de processo; conteúdo errado pode ser tratado quando há vários destinatários, por difusão.

Complemento do livro: as propriedades que definem cada abstração.

| Abstração | Propriedades |
| --- | --- |
| fair-loss | fair-loss: se um processo correto p envia m a um processo correto q infinitas vezes, q entrega m infinitas vezes. Finite duplication: se p envia m um número finito de vezes, q entrega m um número finito de vezes. No creation: nenhuma mensagem é entregue sem ter sido enviada. |
| stubborn | Stubborn delivery: se um processo correto p envia m a um processo correto q infinitas vezes, q entrega m infinitas vezes. No creation. Duplicatas são permitidas. |
| perfect | Reliable delivery: se um processo correto p envia m a um processo correto q, então q eventualmente entrega m. No duplication: nenhuma mensagem é entregue mais de uma vez. No creation. |
| logged perfect | Perfect links mais armazenamento estável no emissor: mensagens sobrevivem à recuperação do emissor. |
| authenticated | Perfect links mais autenticidade: se um processo correto entrega uma mensagem com remetente q, então q enviou essa mensagem. |

As relações de força importam para o projeto. Stubborn é a mais fraca; fair-loss acrescenta duplicação finita, e é obtida de stubborn filtrando duplicatas; perfect acrescenta entrega garantida, e é obtida de fair-loss com retransmissão até ack e filtragem de duplicatas. O ganho de garantia sempre custa mensagens, estado ou suposições sobre o processo.

### Send e deliver (B slide 32)

As propriedades dos canais são definidas por eventos: um evento de solicitação Send para enviar uma mensagem e um evento de indicação Deliver para entregar uma mensagem. O deck prefere entregar (deliver) a receber (receive) para enfatizar que se trata de uma abstração de canal implementada sobre a rede. A mensagem é recebida em uma porta da rede e armazenada em um buffer; em seguida, um algoritmo roda para garantir que as propriedades da abstração exigida sejam satisfeitas, e só então a mensagem é efetivamente entregue. Quando o evento de indicação ocorre, diz-se que o processo p entrega a mensagem m. A diferença é operacional: receive é o que a placa de rede viu; deliver é o que a abstração aprovou e submeteu ao processo.

## Especificações e propriedades

### Problema de coordenação (W slide 3)

Dois processos, A e B, se comunicam por um canal bidirecional. Nenhum dos processos pode falhar. O canal pode sofrer falhas transitórias, que perdem um subconjunto das mensagens enviadas. Projete um protocolo em que uma de duas ações, alfa ou beta, seja possível, com duas condições: (i) os dois processos tomam a mesma ação; (ii) nenhum dos dois toma as duas ações. O texto afirma que esse problema não tem solução.

### Contrato de safety e progresso da sincronia parcial (B slide 18)

- Safety: vale durante a assincronia. Nada de errado acontece enquanto os limites não valem.
- Progresso: vale durante a sincronia. O sistema termina o que começou quando os limites passam a valer.

Algoritmos assíncronos concentram a garantia em safety e condicionam o progresso a suposições externas. Algoritmos síncronos podem usar os limites na prova de safety, o que é mais forte e mais frágil ao mesmo tempo.

### FLP (B slide 13)

Consenso em presença de falha não garante terminação. O slide remete ao resultado de Fischer, Lynch e Paterson (1985, mostrado no A slide 28): todo protocolo de consenso em sistema assíncrono tem possibilidade de não terminar, mesmo com apenas um processo falho, enquanto no caso síncrono existem soluções, como o problema dos generais bizantinos.

### Consistência da SMR (A slide 17)

Propriedade: se todas as réplicas partem do mesmo estado, aplicam a mesma sequência de entradas e o serviço é determinístico, então todas as réplicas permanecem no mesmo estado. A prova é por indução no número de entradas aplicadas. A obrigação do sistema é entregar a mesma ordem de entradas para todas as réplicas; a obrigação do serviço é o determinismo.

## Algoritmos

### Eleição assíncrona (B slide 11)

```
cada processo Pi:
    difunde (i, id(i))
    espera a mensagem de cada outro processo
    elege o processo com menor id(i) entre as mensagens recebidas
```

Passo a passo:

1. Todo processo difunde seu identificador uma vez.
2. Cada processo espera a mensagem de todos os outros.
3. Com o mesmo conjunto de mensagens em mãos, todos calculam o mesmo mínimo.
4. O eleito é o de menor identificador.

Custo: N mensagens, uma por processo. O algoritmo não usa relógio nem limite de tempo. A ordem de chegada das mensagens não importa, porque o critério é o menor identificador. A terminação depende de todos receberem todas as mensagens: se um processo falha ou uma mensagem nunca chega, a espera não termina. O W slide 8 registra o custo: resolver em sistema assíncrono não é difícil, mas é caro.

### Eleição síncrona (B slide 12)

```
seja T uma constante maior que o maior atraso de entrega de mensagens
    (execucao local sem custo, por simplicidade)

cada processo Pi:
    espera ate que:
        Pi receba um broadcast, ou
        passem T * id(i) unidades de tempo desde o inicio
    nesse momento: difunde id(i)

o primeiro processo a enviar o broadcast e eleito
```

Passo a passo:

1. Os processos começam juntos e cada um espera um tempo proporcional ao seu identificador.
2. O de menor identificador tem o menor tempo de espera e dispara primeiro.
3. Como T é maior que o atraso máximo, a mensagem dele chega aos demais antes do instante de disparo deles.
4. Quem recebe antes do próprio instante usa a recepção como fim da espera e não transmite.
5. O resultado é uma única mensagem, como anota o próprio slide: (1 mensagem).

Leitura do slide: o texto literal diz que o processo difunde ao receber um broadcast ou ao atingir T * id(i). Lido ao pé da letra, quem recebe também difundiria. A anotação (1 mensagem) fixa a leitura correta: o primeiro que dispara transmite, os demais usam a recepção como fim da espera. O algoritmo depende de relógio e de os processos começarem juntos. Se T deixar de ser maior que o atraso máximo, mais de um processo transmite e processos diferentes podem concluir coisas diferentes sobre quem foi o primeiro.

### Problema de coordenação: por que não existe solução (W slides 3 a 5)

Enunciado no W slide 3, prova no W slide 4. O argumento usa duas observações do W slide 5: todo protocolo entre dois processos equivale a uma série de rodadas de troca de mensagens; e as ações de um processo dependem apenas da sequência de mensagens que ele recebeu.

1. Se existisse solução, ela seria equivalente a rodadas A envia para B, B envia para A, A envia para B, e assim por diante.
2. Escolha o protocolo que resolve o problema com o menor número de rodadas.
3. Seja m a última mensagem enviada por qualquer um dos dois. Suponha, sem perda de generalidade, que m foi enviada por A.
4. A ação de A não pode depender de B ter recebido m, porque A nunca poderia saber disso: m é a última mensagem e não há resposta depois dela.
5. A ação de B também não pode depender de receber m, porque o canal pode perder m e o protocolo precisa funcionar mesmo assim. B tem que tomar a mesma decisão com ou sem m.
6. Se nem A nem B dependem de m, então m é supérflua. Removendo m, obtém-se um protocolo com uma rodada a menos.
7. Isso contradiz a escolha do protocolo com o menor número de rodadas. Logo, não existe protocolo que resolva o problema.

O valor do argumento está no método: um modelo informal mínimo, com duas suposições explícitas, já basta para provar impossibilidade. Acks não resolvem, apenas acrescentam rodadas e repetem o argumento na última mensagem.

### Receita da replicação máquina de estados (A slides 15 a 18)

```
replicas partem do mesmo estado inicial
todas aplicam a mesma sequencia de entradas
servico deterministico: (mesmo estado, mesma entrada) -> (proximo estado, saidas)
por inducao, todas as replicas permanecem consistentes

para garantir a mesma sequencia: difusao confiavel em ordem total
que e equivalente a difusao atomica
que e equivalente ao problema do consenso
```

Passo a passo:

1. Replicar o serviço em máquinas com padrão de falha independente.
2. Ordenar todas as requisições em uma sequência única, igual para todas as réplicas.
3. Aplicar a sequência na mesma ordem em todas.
4. Se uma réplica falha, as outras continuam e o estado sobrevive.

A parte difícil é o passo 2, que o curso resolve nos módulos de broadcast e consenso.

### Construção de links mais fortes (complemento)

A hierarquia de links é o menor exemplo do padrão de abstração mais forte sobre camada mais fraca:

```
fair-loss sobre stubborn:
    receptor: guarda as mensagens ja entregues; entrega cada mensagem uma unica vez

perfect sobre fair-loss:
    emissor: envia m e reenvia ate receber ack(m)
    receptor: na primeira chegada de m, entrega para cima e responde ack(m);
              nas repeticoes, descarta
```

A garantia de entrega do perfect link usa a propriedade fair-loss: se o emissor correto insiste, alguma tentativa passa. A ausência de duplicatas usa o conjunto de mensagens já entregues. A construção depende de o emissor ser correto, porque é ele que insiste; é por isso que a propriedade do perfect link é condicionada a processos corretos nos dois lados.

## Intuição e por quês

Por que distribuir. Distribuição resolve tolerância a falhas, balanceamento de carga e proximidade do usuário (A slide 7). A replicação troca a confiabilidade de uma máquina pela coordenação entre várias. A conta do A slide 16 mostra o ganho quando as falhas são independentes, e mostra também o preço: sem independência, o ganho desaparece.

Por que abstrações. A rede crua é um fair-loss link com falhas arbitrárias possíveis. Ninguém quer programar aplicações diretamente sobre ela. A disciplina constrói camadas com propriedades precisas: links confiáveis, difusão, consenso. Cada camada esconde a falha da camada de baixo e oferece um contrato que o programador usa sem pensar em retransmissão, deduplicação ou quorum. O slide 40 chama isso de novas formas de raciocínio: o programador passa a pensar em termos de propriedades garantidas, não de pacotes.

Por que pressupostos mais fortes simplificam o algoritmo. Compare as duas eleições. No modelo assíncrono, ninguém sabe quanto tempo esperar, então a única saída é esperar a mensagem de todos: N mensagens e terminação dependente de todos os canais. No modelo síncrono, o limite T transforma esperar para sempre em esperar um tempo conhecido, e a ordem temporal dos disparos vira o critério de decisão: 1 mensagem. O mesmo padrão aparece em outros lugares: sincronia permite concluir falha pelo silêncio, permite ordenar eventos por timestamp sem rodadas extras, permite estimar o pior caso. O preço é que a garantia vale apenas enquanto o pressuposto vale. Sincronia é cara e difícil de construir (B slide 14); se o limite é violado, o algoritmo síncrono pode violar safety, não só performance.

Por que assincronia é a base. O W slide 6 argumenta que postular assincronia é uma não-suposição: todo sistema é assíncrono, inclusive um sistema em lock step com entrega instantânea, que satisfaz a definição de assíncrono e também a de síncrono. Como todo sistema é assíncrono, um protocolo projetado para assincronia funciona em qualquer sistema. Esse é o argumento para estudar assincronia primeiro. O preço aparece no FLP e na complexidade dos protocolos.

Por que passos atômicos. Se um passo pudesse ser observado no meio, seria preciso raciocinar sobre estados parcialmente atualizados e mensagens parcialmente enviadas. Com passos atômicos, o espaço de execuções é o conjunto de intercalações de passos, e cada intercalação leva de uma configuração a outra. Provas de corretude viram indução sobre a sequência de passos, como na SMR. É a simplificação mais importante do modelo.

Por que a coordenação de dois processos é impossível. A informação só anda em mensagens, e a última mensagem de uma rodada nunca tem confirmação. Qualquer decisão que dependa dela é uma aposta. O argumento por rodadas mínimas generaliza isso: sempre dá para apagar a última mensagem sem mudar as decisões, o que é absurdo em um protocolo mínimo. A mesma estrutura de raciocínio reaparece no FLP, com argumentos de indistinguibilidade mais elaborados.

Por que sincronia parcial. Os sistemas reais passam a maior parte do tempo dentro dos limites e têm episódios de sobrecarga (B slide 15). O modelo que corresponde a isso mantém safety o tempo todo e promete progresso apenas depois que os limites voltam a valer. É o modelo que a maioria dos sistemas de consenso em produção assume.

## Exemplos reais

- Kubernetes e etcd. O estado do cluster fica no etcd, que replica por Raft: líder eleito, log replicado, maioria para confirmar. É SMR com difusão em ordem total e consenso, com timeouts de eleição como instanciação de sincronia parcial.
- ZooKeeper. Serviço de coordenação com escritas em ordem total por um protocolo de difusão atômica (Zab) e quorum de maioria. Escritas passam pelo líder; leituras podem ser servidas por seguidores e vir desatualizadas. Usado para locks, configuração e eleição de líder.
- Kafka. Cada partição tem um líder e seguidores que replicam o log. Com acks=all e min.insync.replicas, a escrita só confirma com réplicas suficientes. É replicação primário-secundário com ordem total por partição; o metadado do cluster usa Raft (KRaft). Retransmissão com deduplicação por idempotência do produtor é o padrão fair-loss mais dedup na prática.
- Cassandra e DynamoDB. Replicação sem líder, com quóruns ajustáveis. A regra R + W > N garante sobreposição entre leitura e escrita; hinted handoff, read repair e anti-entropy com Merkle trees reparam réplicas atrasadas. Coerência eventual por padrão, fortemente consistente sob demanda. É o mundo sem consenso, com pressupostos temporais fracos.
- Google Spanner. Usa TrueTime, que devolve intervalos de tempo com incerteza limitada, mais Paxos por fragmento e commit-wait para obter consistência externa. É o exemplo canônico de comprar sincronia (limites de relógio) para simplificar a ordenação e reduzir coordenação.
- NTP. Sincroniza relógios em hierarquia de estratos, com troca de mensagens carimbadas e descarte de amostras ruins. Converte o modelo síncrono em algo concreto: sem limites de atraso e de deriva, não existe limite de erro.
- Bitcoin. Consenso por prova de trabalho com finalidade probabilística. Os nodos podem se comportar de forma arbitrária e a rede não tem limite conhecido de atraso, então não há terminação determinística: o protocolo entrega safety de forma probabilística e progresso sob sincronia parcial.
- DNS. Consultas por UDP com retry, caches com TTL e servidores raiz replicados com anycast. Mostra um sistema de larga escala construído sobre comunicação best-effort, com replicação para disponibilidade e sem ordem total entre servidores.

## Conexões com outros módulos

- Módulo 02 (módulos e especificações): o formalismo de módulo, com eventos e propriedades, é o que permite especificar abstrações como as deste módulo sem falar em implementação.
- Módulo 03 (relógios físicos): dá substância à suposição de relógios sincronizados do B slide 7 e mostra NTP e TrueTime.
- Módulo 04 (relógios lógicos): responde à segunda pergunta do B slide 6, ordenar eventos sem relógio global. O paper de Lamport do A slide 27 é a base.
- Módulo 05 (estados globais): parte da distinção entre estado local e visão global do A slide 5.
- Módulo 06 (sincronia e assincronia): expande os B slides 6 a 19 e o W slide 6, com as duas eleições em detalhe.
- Módulo 07 (FLP): prova o resultado citado no B slide 13.
- Módulo 08 (detectores de defeitos): nasce da pergunta de como detectar falhas quando não há sincronia; o paper de Chandra e Toueg aparece no A slide 29.
- Módulo 09 (modelo de sistema): retoma o modelo e as abstrações de comunicação deste módulo.
- Módulo 10 (broadcast): best-effort, reliable e atomic broadcast são as abstrações pedidas pelos exemplos do A slide 10; os links deste módulo são a base de implementação.
- Módulo 11 (consenso): a equivalência com difusão atômica do A slide 18 é o ponto de partida.
- Módulo 12 (Paxos e Raft): instanciações do consenso, no roadmap do A slide 31 e no mundo real de etcd e ZooKeeper.
- Módulo 13 (variações de consenso): a lista de variantes do consenso do A slide 38.
- Módulo 14 (PBFT): o modelo de falhas arbitrárias do B slide 26 e os authenticated links do B slide 31.
- Módulo 15 (exercícios): o W slide 1 lista as perguntas de estudo deste texto.

## Pegadinhas e erros comuns

- Tratar defeito como sinônimo de processo parado. Defeito é qualquer desvio do algoritmo (B slide 20), incluindo omissão, vazamento e comportamento arbitrário.
- Achar que crash e omissão são a mesma coisa. Crash para para sempre e omite tudo a partir de t; omissão pode ser parcial e o processo segue executando.
- Esquecer que crash with recovery permite amnésia. O processo recuperado pode contradizer mensagens anteriores; sem armazenamento estável, o algoritmo tem que tolerar isso.
- Ordenar as classes de falha ao contrário. Crash está contido em omissão, que está contida em arbitrária. Tolerar bizantino é mais caro, não mais barato.
- Supor que eavesdropping só importa com processo bizantino. Um processo que segue o algoritmo em valores pode vazar dados e quebrar confidencialidade (B slide 25).
- Confundir fair-loss com perder de forma justa. A propriedade é sobre insistência: envios repetidos infinitas vezes garantem entrega infinita. Um envio único pode se perder.
- Achar que stubborn entrega sem duplicatas. Stubborn permite duplicatas; quem remove duplicatas é o fair-loss construído sobre ele.
- Achar que perfect link garante entrega de mensagem enviada por processo que crashou. A propriedade é condicional: vale quando os dois lados são corretos.
- Trocar receive por deliver. Deliver é o evento da abstração, depois de a mensagem passar pelo buffer e pelas checagens do canal (B slide 32). Mensagem recebida pela rede pode nunca ser entregue ao processo.
- Ler assíncrono como lento e síncrono como rápido. Os modelos falam de suposições, não de velocidade. Um sistema instantâneo satisfaz a definição de assíncrono (W slide 6).
- Concluir que assincronia é sempre pior. Um algoritmo assíncrono roda em qualquer modelo mais forte; o que ele perde é eficiência, não corretude.
- Achar que o FLP prova que consenso é impossível na prática. Ele proíbe terminação garantida no modelo assíncrono puro com uma falha. Randomized consensus e sincronia parcial contornam isso.
- Achar que ack extra resolve o problema de coordenação. O argumento se repete na nova última mensagem: sempre sobra uma mensagem sem confirmação (W slide 4).
- Esquecer o determinismo na SMR. Réplica que usa aleatoriedade, tempo ou identificador local sem coordenação diverge, mesmo com a mesma ordem de entradas (A slide 17).
- Supor independência de falhas na conta de disponibilidade. Réplicas no mesmo rack, mesmo provedor ou mesmo bug correlacionam falhas, e a multiplicação de probabilidades deixa de valer (A slide 16).
- Ignorar que Π é estático e conhecido. A suposição de que cada processo conhece a identidade de todos (B slide 3) cai em sistemas com entrada e saída dinâmica de nodos, e o algoritmo precisa mudar.
- Esquecer a unicidade das mensagens. Todo o raciocínio de deduplicação assume mensagens identificáveis e únicas (B slide 4).

## Resumo de bolso

- Processo é a abstração de um computador físico ou virtual; cada um roda um algoritmo centralizado; comunicação só por mensagens (A slide 4).
- Três aspectos fundamentais: tempo sem relógio global, estados locais com visões diferentes, falhas parciais (A slide 5).
- Distribuição pode ser inerente ao problema ou artefato para disponibilidade, balanceamento e proximidade (A slides 7 e 14).
- SMR: mesmo estado inicial, mesma ordem de entradas, serviço determinístico, consistência por indução (A slide 17). A ordem vem de difusão confiável em ordem total, equivalente a difusão atômica e a consenso (A slide 18).
- Disponibilidade de duas réplicas independentes: 1 - P(falho)^2; com 0,9 vira 0,99 (A slide 16).
- Abstrações da disciplina: estados locais e globais, relógios lógicos, detecção de defeitos, eleição, quóruns, difusões, consenso (A slide 38).
- Modelo: N processos, conjunto Π estático e conhecido, rank, self, mensagens únicas (B slides 3 e 4).
- Algoritmo distribuído é coleção de autômatos, um por processo, modelo reativo; execução é sequência de passos (B slide 5).
- Passo atômico: unidade indivisível, reação a uma mensagem, atualiza estado e envia mensagens; passos de processos diferentes se intercalam, mas não se dividem.
- Síncrono: limites conhecidos de comunicação e processamento, ou relógios com desvio máximo conhecido (B slide 7). Permite detectar falhas, medir atrasos, estimar pior caso, coordenar por tempo (B slide 8).
- Assíncrono: nenhuma suposição temporal (B slide 9). É uma não-suposição: todo sistema é assíncrono (W slide 6).
- Sincronia parcial: os limites valem eventualmente, sem hora marcada; safety durante a assincronia, progresso durante a sincronia (B slides 16 a 18).
- Falhas de processo: crash, omissão (send e receive), crash with recovery (com amnésia e armazenamento estável), eavesdropping, arbitrárias ou bizantinas (B slides 20 a 26).
- Contenção entre classes: crash é caso particular de omissão, que é caso particular de arbitrária; eavesdropping é ortogonal.
- Links: fair loss, stubborn e perfect (crash-stop); logged perfect (crash-recovery); authenticated (bizantino) (B slides 30 e 31).
- Propriedades: stubborn promete entrega sob insistência e permite duplicatas; fair-loss acrescenta duplicação finita; perfect acrescenta entrega garantida e proíbe duplicatas e criação (complemento do livro).
- Send é a solicitação, deliver é a indicação depois das checagens da abstração (B slide 32).
- Eleição assíncrona custa N mensagens; a síncrona custa 1, porque usa o limite T (B slides 11 e 12).
- Problema de coordenação com canal que perde não tem solução: a última mensagem sempre pode ser apagada sem mudar as decisões (W slides 3 a 5).
- FLP: no modelo assíncrono, consenso com uma falha de crash pode não terminar (B slide 13).
- Roadmap: Lamport 1978 (ordem e relógios), FLP 1985, Chandra-Toueg 1996, Paxos 1998 e variantes (A slides 27 a 33).

## Perguntas de autoavaliação

1. O que é um processo no modelo e o que ele executa?
Resposta: a abstração de um computador físico ou virtual; individualmente é um algoritmo centralizado; processos se comunicam por troca de mensagens (A slide 4).

2. Quais são os três aspectos fundamentais que distinguem sistemas distribuídos?
Resposta: tempo sem relógio global e com atrasos arbitrários; estados locais com visões diferentes e necessidade de decisões homogêneas; ambientes com falhas parciais, benignas ou não (A slide 5).

3. O que é um passo atômico e por que o modelo o exige?
Resposta: é a unidade indivisível de execução do autômato, uma reação a uma mensagem que atualiza o estado local e envia mensagens; passos de processos diferentes se intercalam, mas um passo nunca é dividido nem observado no meio. Isso reduz a análise a intercalações e viabiliza provas por indução (B slide 5).

4. Qual a diferença entre distribuição inerente e distribuição como artefato?
Resposta: na inerente o problema envolve vários participantes por natureza (disseminação, cooperação, bases distribuídas); no artefato a aplicação usa distribuição para obter tolerância a falhas, balanceamento de carga ou acesso rápido (A slides 7, 8 e 14).

5. Quais condições garantem que réplicas de uma SMR permanecem consistentes?
Resposta: mesmo estado inicial, mesma ordem de entradas e serviço determinístico; a consistência segue por indução. A ordem vem de difusão confiável em ordem total (A slide 17).

6. Com MTBF de 900 horas e MTTR de 100 horas, qual a disponibilidade de uma réplica e de duas réplicas independentes?
Resposta: uma réplica tem P(ativo) = 0,9; com duas independentes, P_r(falho) = 0,1^2 = 0,01 e P_r(ativo) = 0,99 (A slide 16).

7. O que significa assumir um sistema síncrono e o que isso permite?
Resposta: assumir limites temporais conhecidos para comunicação e processamento, ou relógios com desvio máximo conhecido. Permite detectar falhas por timeout, medir atrasos, estimar pior caso, sincronizar relógios e coordenar por tempo com timestamps (B slides 7 e 8).

8. O que significa assumir um sistema assíncrono?
Resposta: não fazer nenhuma suposição sobre tempos de comunicação e de processamento (B slide 9).

9. Por que o texto chama a assincronia de não-suposição?
Resposta: porque todo sistema é assíncrono, inclusive um sistema em lock step com entrega instantânea; logo, um protocolo assíncrono funciona em qualquer sistema (W slide 6).

10. O que a sincronia parcial garante durante a assincronia e durante a sincronia?
Resposta: safety durante a assincronia e progresso durante a sincronia; os limites passam a valer em um instante desconhecido (B slides 16 a 18).

11. Qual a diferença entre falha de crash, falha de omissão e falha arbitrária?
Resposta: crash para de executar passos para sempre a partir de t; omissão deixa de enviar ou receber mensagens específicas, podendo continuar executando; arbitrária se desvia de qualquer forma concebível do algoritmo. Crash é caso particular de omissão, que é caso particular de arbitrária (B slides 22, 23 e 26).

12. O que distingue send omission de receive omission?
Resposta: send omission omite envios que o algoritmo deveria fazer; receive omission omite recepções que deveria processar. Os slides tratam as duas como falha de omissão (B slide 23).

13. Por que crash with recovery complica o projeto?
Resposta: o processo pode voltar com amnésia e enviar mensagens que contradizem mensagens anteriores. A mitigação usual é assumir armazenamento estável (log) com operações de armazenamento e recuperação (B slide 24).

14. O que é eavesdropping e o que ele compromete?
Resposta: um processo vaza para um agente externo informações obtidas durante a execução; o agente pode correlacionar vazamentos de vários processos. Compromete a confidencialidade (B slide 25).

15. O que é uma falha temporal?
Resposta: o processo segue a especificação de valores mas viola as suposições de tempo, sendo mais lento ou mais rápido do que o modelo supõe; em modelo síncrono, isso basta para o algoritmo violar propriedades. A figura da taxonomia dos slides não lista esse nó porque o tema é tratado nas suposições temporais (complemento).

16. Quais são as cinco abstrações de link e a que modelo de processo cada uma serve?
Resposta: fair loss, stubborn e perfect para crash-stop; logged perfect para crash-recovery; authenticated para o modelo bizantino (B slides 30 e 31).

17. Enuncie as propriedades de fair-loss, stubborn e perfect links.
Resposta: stubborn promete entrega sob envios infinitos e proíbe criação, mas permite duplicatas; fair-loss promete entrega sob envios infinitos, duplicação finita e proíbe criação; perfect promete entrega garantida para processos corretos, sem duplicação e sem criação (complemento do livro).

18. Qual a diferença entre receber e entregar (deliver)?
Resposta: receber é o evento da rede, que coloca a mensagem em um buffer; entregar é o evento de indicação da abstração, emitido depois que o algoritmo do canal verifica que as propriedades da abstração valem (B slide 32).

19. Por que o problema de coordenação de dois processos sobre canal com perdas não tem solução?
Resposta: em qualquer protocolo com rodadas, a última mensagem pode ser perdida e sua recepção nunca é confirmável, então nenhuma das decisões pode depender dela; a mensagem é supérflua e o protocolo poderia ter uma rodada a menos, contradizendo a minimalidade (W slides 3 a 5).

20. Por que pressupostos mais fortes simplificam o algoritmo? Use a eleição como exemplo.
Resposta: a eleição assíncrona precisa esperar a mensagem de todos e custa N mensagens; a síncrona usa o limite T para decidir pelo primeiro disparo e custa 1. O pressuposto substitui espera e coordenação por tempo conhecido, mas a garantia só vale enquanto o pressuposto vale (B slides 11, 12 e 14).
