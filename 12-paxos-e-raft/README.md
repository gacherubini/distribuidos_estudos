# Módulo 12 - Paxos e Raft

## O que este módulo cobre

Três decks formam o material.

- 10-Consenso-FamiliaPaxos-v3: contexto de consenso, a metáfora da Ilha de Paxos, o protocolo de decreto único, o papel do líder, multi-decree, a economia da fase 1, as variantes da família (Disk, Cheap, Fast, Generalized, Stoppable, Mencius, Vertical, Egalitarian) e, no fim, o deck de Raft. As citações (Paxos slide N) se referem a este arquivo.
- 10-Consenso-Paxos-MMC: o artigo Paxos Made Moderately Complex, de van Renesse e Altinbuken, com pseudocódigo completo, invariantes e exercícios. As citações (MMC slide N) se referem a este arquivo.
- 10-Consenso-Raft: o deck de Ongaro e Ousterhout sobre Raft, com eleição, replicação de log, safety e mudança de configuração. As citações (Raft slide N) se referem a este arquivo.

O roteiro de Paxos: o problema de consenso e suas formas (Paxos slides 5 a 7), a metáfora do parlamento (slides 9 a 19), papéis e rodadas (slides 22 a 26), o exemplo trivial e o livelock (slides 27 a 30 e 54 a 70), a análise de acceptors e proposers que entram e saem (slides 42 a 47), o líder (slides 71 e 72), multi-decree (slides 74 a 77), a economia da fase 1 (slides 78 a 80) e as variantes (slides 81 a 107).

O roteiro de Raft: limitações atribuídas ao Paxos (Raft slide 2), máquinas de estado replicadas (slide 3), objetivo de compreensibilidade (slide 4), visão geral (slide 5), servidores e estados (slides 6 e 7), termos (slides 8 e 9), RPCs (slide 10), eleição (slides 11 a 20), estado e regras completas (slide 21), replicação (slides 22 a 30), safety (slides 31 a 40), mudança de configuração (slides 41 e 42), resumo e suposições (slides 43 e 44).

A lista de exercícios do MMC (MMC slides 28, 32 e 33) cobra: explicar o Paxos em cenário sem falhas, explicar a figura 9 (livelock), mostrar os invariantes e exercícios práticos de implementação (redução de estado no acceptor e nos p1b, ballot numbers simplificados como inteiros, aplicação de banco replicada, troca de mensagens por TCP, detecção de falhas com backoff, colocation de líder e réplica, estado em disco, garbage collection de pvalues e leasing para leituras).

## Conceitos e definições

### Consenso

Definição (Paxos slide 5): um conjunto de processos precisa decidir um valor entre os propostos, e todos adotam esse valor.

Abstração (Paxos slide 6): dois eventos, Propose e Decide. Cada processo tem um valor inicial v que propõe via propose request.

- Consenso regular: o valor decidido é o mesmo para todos os processos corretos. Consenso uniforme: o valor decidido é o mesmo para todos os processos que decidem, inclusive os que falham depois de decidir.

Os algoritmos se dividem por modelo (Paxos slide 7):

- fail-stop: detector perfeito e f < N, com variantes regular e uniforme; fail-noisy: detector eventualmente perfeito ou eventual leader election e N > 2f, na variante uniforme.

### O parlamento de tempo parcial

Lamport conta a história de uma ilha grega em que o parlamento aprova decretos numerados (Paxos slides 10 a 19).

- Legisladores são processos e sair do parlamento é falhar. Mensageiros são o sistema de mensagens, com perdas, atrasos e duplicações.
- Cada legislador mantém um registro não apagável (ledger). O decreto 155 tem sempre o mesmo texto em qualquer registro. Pode faltar em algum registro, nunca divergir.
- O problema a evitar: um grupo decide o decreto 37 de uma forma, sai do parlamento, outro grupo entra e decide o mesmo decreto de outra forma.
- Progresso exige maioria de legisladores presentes por tempo suficiente, o que corresponde a sincronia parcial (Paxos slide 15).
- O algoritmo do parlamento é o protocolo de decreto único. Multi-decree usa a mesma estrutura para uma sequência de decretos numerados, com um presidente único para todas as instâncias (Paxos slide 74).

### Papéis (Paxos slide 22)

- Proposer: propõe valores para decisão e coordena o processo de decisão.
- Acceptor: aceita as propostas dos proposers e persiste os valores em que votou.
- Learner: aprende e recebe os valores decididos.

Instanciações (Paxos slide 23): um processo pode ter os três papéis. Em uma SMR, as réplicas podem ser os learners e um conjunto diferente de processos pode ser os acceptors, responsáveis pela ordenação (consenso). O líder é um proposer distinguido (Paxos slide 72).

### Ballot numbers e rodadas

Paxos tem rodadas, e cada rodada tem um ballot ID, chamado de cédula nos slides (Paxos slide 24).

- As rodadas são assíncronas. Não há sincronização entre processos.
- Um processo atrasado na rodada j que ouve uma mensagem da rodada j + 1 abandona tudo e vai para a rodada j + 1.
- O acceptor só adota ballots estritamente maiores, só responde a mensagens do ballot corrente e, no MMC, o ballot é um par (rodada, id do líder) comparado em ordem lexicográfica (Paxos slides 42 e 43; MMC slide 32, exercício 2).

### As duas fases (Paxos slide 25)

- Fase 1: inicia nova votação. Fase 1A é o prepare, Fase 1B é o promise.
- Fase 2: o líder propõe um valor. Fase 2A é o accept, Fase 2B é o accepted.

### Multi-decree e Multi-Paxos

Multi-decree (Paxos slides 74 a 77): um presidente único é eleito para todas as instâncias; quem quer propor manda para o presidente; ele escolhe o número do decreto e inicia a instância de consenso. Antes de propor, o presidente sincroniza seu estado: pergunta a uma maioria todos os decretos conhecidos a partir do último ponto estável, e fecha com valor nulo os decretos em andamento sem decisão (fill gap). O NextBallot(b, n) do multi-decree reserva todos os próximos ballots para o coordenador.

Multi-Paxos (Paxos slides 78 a 80): com um líder proposer estável, a fase 1 fica vazia na maioria das vezes, porque os acceptors não têm valores novos a informar. O líder estável omite a fase 1 e vai direto à fase 2 para cada novo valor. Se o líder falha, outro proposer líder é escolhido, inicia no modo clássico, usa a fase 1 para sincronizar com os acceptors e, quando a liderança estabiliza, volta ao modo Multi-Paxos.

### Paxos Made Moderately Complex: a visão de SMR

O artigo descreve o multi-Paxos reconfigurável (MMC slide 6) em cima de state machine replication (MMC slide 5): réplicas de uma máquina de estados determinística recebem a mesma sequência de operações e chegam ao mesmo estado. A ordem da máquina de estados é o que o consenso decide.

Tipos de processo e quantidades mínimas para tolerar f falhas (MMC slide 7):

| Tipo | Papel | Mínimo |
| --- | --- | --- |
| Replica | mantém o estado da aplicação, recebe clientes e responde | f + 1 |
| Leader | serializa os pedidos e coordena os acceptors | f + 1 |
| Acceptor | mantém a memória tolerante a falhas do Paxos | 2f + 1 |

O cliente κ executa um comando c = ⟨κ, cid, op⟩ difundindo ⟨request, c⟩ às réplicas e esperando ⟨response, cid, result⟩ de qualquer réplica (MMC slide 8). O par ⟨κ, cid⟩ é único.

Slots e propostas (MMC slides 9 e 10): as réplicas têm uma sequência de slots a preencher com comandos. Ao receber ⟨request, c⟩, a réplica propõe c para o seu slot não usado mais baixo. O par (s, c) é uma proposta para o slot s. Com clientes concorrentes, réplicas diferentes podem propor comandos diferentes para o mesmo slot, e o consenso escolhe um único comando entre as propostas.

Configuração do slot (MMC slide 13): o conjunto de processos que roda o consenso. Contém líderes e acceptors, não contém réplicas. Em geral a configuração é a mesma para slots consecutivos, e muda quando um processo é suspeito de ter falhado.

Slots e ballots são ortogonais (MMC slide 21): um ballot decide vários slots, e um slot pode precisar de vários ballots.

### Raft: servidores, estados e termos

Um cluster Raft tem tipicamente cinco servidores, cada um em um de três estados (Raft slides 6 e 7): leader, follower e candidate.

- Followers são passivos e respondem a pedidos do líder; candidate disputa a eleição e pede votos; leader recebe comandos dos clientes, replica o log e manda heartbeats.

Transições (Raft slide 7): follower vira candidate por timeout de eleição; candidate vira leader ao receber votos de uma maioria; candidate ou leader voltam a follower ao descobrir um líder atual ou um termo maior.

Termos (Raft slides 8 e 9): épocas de tamanho arbitrário. Um termo começa com a eleição de um líder e termina quando o líder fica indisponível ou quando nenhum líder é eleito (split vote). Servidores podem observar transições de termo em momentos diferentes ou nem observá-las.

RPCs (Raft slide 10): os servidores trocam RPCs idempotentes. RequestVote é iniciado por candidatos nas eleições. AppendEntry é iniciado pelo líder para replicar entradas e para servir de heartbeat, com chamadas vazias. O nome completo aparece como AppendEntries na tabela do slide 21.

### Raft: replicação, commit e log

Replicação normal (Raft slides 22 a 26): o líder aceita comandos, anexa ao seu log, dispara os AppendEntry em paralelo aos followers e aplica a entrada à máquina de estados quando ela está replicada de forma segura. A entrada então está committed. Os followers guardam a entrada e confirmam. O commit do líder é espalhado nos heartbeats seguintes, e os followers aplicam.

Log (Raft slide 27): cada entrada tem índice e o termo em que foi recebida pelo líder. Cores identificam termos.

Propriedades do commit (Raft slides 29 e 30):

- entradas commitadas são duráveis e eventualmente executadas por todas as máquinas de estados disponíveis, e commitar uma entrada também commita todas as anteriores;
- todos os AppendEntry, inclusive heartbeats, carregam o índice da entrada mais recentemente commitada, e o commit do Raft é estritamente sequencial, sem pular entradas, o que simplifica o protocolo.

Followers lentos (Raft slide 28): o líder reenvia o AppendEntry. As chamadas são idempotentes, então a repetição não causa efeito colateral.

Estados persistentes e voláteis (Raft slide 21):

- persistente em todo servidor: currentTerm, votedFor e log[]; atualizados em armazenamento estável antes de responder qualquer RPC;
- volátil em todo servidor: commitIndex e lastApplied, ambos crescentes;
- volátil no líder: nextIndex[] e matchIndex[], reinicializados após a eleição.

### Termo, ballot e época

Os três nomes apontam para o mesmo mecanismo: um número monotônico que ordena as tentativas e permite descartar mensagens velhas.

| Mecanismo | Onde aparece | Estrutura | Regra |
| --- | --- | --- | --- |
| ballot | Paxos de decreto único e MMC | inteiro em The Part-Time Parliament, com owner(b) = proposer; par (rodada, id do líder) no MMC | acceptor só adota ballot maior; mensagem de ballot menor é ignorada ou gera preempted |
| termo | Raft | inteiro monotônico; um líder por termo | termo maior faz o servidor virar follower e atualizar currentTerm; RequestVote e AppendEntry carregam o termo e são recusados se forem de termo menor |
| época | leader-driven consensus do livro (módulo 5.3) | inteiro que identifica a tentativa do líder; valores carregam a época em que foram propostos | o processo adota a época maior e ignora mensagens de época menor; o novo líder coleta de uma maioria e adota o valor com a época mais alta |

As três ideias resolvem o mesmo problema: um processo antigo não pode impor decisões depois que outro assumiu. A diferença está no que cada número governa. No Paxos ele governa apenas a instância (ou o conjunto de instâncias reservadas pelo líder). No Raft ele governa a eleição inteira e a validade de todo RPC. Na época do livro ele governa a liderança enquanto a instância de consenso está em andamento.

## Especificações e propriedades

### Propriedades do consenso aplicadas ao Paxos

Safety (Paxos slides 44 e 45):

- no máximo um valor é escolhido por instância, um valor escolhido não muda depois e o valor decidido foi proposto por algum processo.

O argumento de unicidade é a interseção de quóruns: todo quórum tem interseção não vazia com qualquer outro quórum. Cada escolha precisa de um quórum, e todo quórum tem ao menos um acceptor em comum com qualquer outro, e esse acceptor tem um valor único. Logo dois valores diferentes nunca são escolhidos em ballots diferentes.

Liveness (Paxos slides 44 e 72):

- decisão precisa de um quórum presente, e sem líder as propostas podem entrar em duelo;
- com mais de um líder o duelo pode acontecer mas a safety se mantém;
- a escolha de líder deve acontecer e é tratada em conjunto com o protocolo por Lamport, que não foca no mecanismo.

Tolerância a falhas de comunicação (Paxos slide 47):

- perdas: suporta a saída e o retorno de participantes e a perda de mensagens;
- atrasos: atrasos excessivos podem provocar o início de um novo ballot; mensagens antigas são desconsideradas por serem de ballots anteriores;
- duplicações: não têm efeito colateral; o protocolo é idempotente e a repetição gera a mesma atribuição de estado.

Persistência (Paxos slides 31 a 33): cada participante mantém variáveis persistentes que sobrevivem entre ballots (outcome, lastTried, prevBal, prevDec, nextBal) e variáveis do ballot corrente (status, prevVotes, quorum, voters, decree). Quem perde o estado reinicia em status igual a idle e as demais variáveis do ballot corrente não importam mais. A decisão é escrita no registro e não muda.

### Invariantes do MMC (MMC slides 29 a 31)

Replica:

- R1: não existem dois comandos diferentes decididos para o mesmo slot: ∀s, p1, p2, c1, c2, se (s, c1) ∈ p1.decisions e (s, c2) ∈ p2.decisions então c1 = c2.
- R2: todos os comandos até slot_out estão no conjunto de decisões: ∀p, s, 1 ≤ s < p.slot_out implica ∃c: (s, c) ∈ p.decisions.
- R3: para toda réplica p, p.state é o resultado de aplicar os comandos (s, c) ∈ p.decisions ao estado inicial, em ordem de slot, até slot_out.
- R4: p.slot_out não decresce com o tempo.
- R5: a réplica propõe comandos só para slots cuja configuração ela conhece: p.slot_in < p.slot_out + WINDOW.

Acceptor:

- A1: um acceptor só adota ballot numbers estritamente crescentes.
- A2: um acceptor a só aceita (b, s, c) se b = a.ballot_num.
- A3: um acceptor a não pode remover pvalues de accepted. É a restrição impraticável que o artigo relaxa depois com garbage collection.
- A4: se (b, s, c) ∈ a.accepted e (b, s, c') ∈ a'.accepted, então c = c'. Para um ballot e um slot, no máximo um comando está em consideração.
- A5: se (b, s, c) ∈ a.accepted para cada a de uma maioria, e (b', s, c') ∈ a'.accepted com b' > b, então c = c'. Um valor aceito por uma maioria em um ballot vence em todos os ballots maiores.

Commander:

- C1: para qualquer ballot b e slot s, no máximo um comando c é selecionado e no máximo um commander para (b, s, c) é criado.
- C2: se (b, s, c) ∈ a.accepted para cada a de uma maioria, e um commander é criado para (b', s, c') com b' > b, então c = c'.

As invariantes A5 e C2 são a safety do Paxos na linguagem do MMC: o valor escolhido por uma maioria em um ballot se propaga para todos os ballots maiores.

### Propriedades do Raft

Do deck e do artigo:

- Election safety: no máximo um líder por termo (Raft slides 8 e 9). Leader append-only: o líder nunca sobrescreve nem apaga entradas do próprio log.
- Log matching: se duas entradas em logs diferentes têm o mesmo índice e o mesmo termo, então elas guardam o mesmo comando e todas as entradas anteriores nos dois logs são idênticas (Raft slide 31).
- Leader completeness: se uma entrada está commitada em algum termo, ela está presente no log de todo líder dos termos seguintes (Raft slides 32 a 34).
- State machine safety: se um servidor aplicou uma entrada no índice i, nenhum outro servidor aplica um comando diferente no mesmo índice.

O mecanismo de commit do líder (Raft slide 21): se existe N tal que N > commitIndex, uma maioria de matchIndex[i] ≥ N e log[N].term == currentTerm, então commitIndex := N. A checagem do termo corrente é obrigatória, como mostram os slides 35 a 40.

Mudança de configuração (Raft slides 41 e 42): não dá para trocar a membresia atomicamente. A solução é a configuração de joint consensus em duas fases: primeiro a configuração conjunta, que exige maiorias da configuração antiga e da nova para eleição e commit; depois de commitada a conjunta, transita para a nova. As configurações são armazenadas e replicadas em entradas especiais do log.

## Algoritmos (pseudocódigo fiel aos slides + explicação passo a passo)

### Paxos decreto único: as duas fases (Paxos slide 26)

```
Fase 1a, prepare:
    o proposer escolhe um numero de proposta N (registra em armazenamento estavel)
    envia prepare(N) a um quorum de acceptors

Fase 1b, promise:
    o acceptor, se N > numero de qualquer promise ou accept anterior,
        promete nunca aceitar proposta futura com numero menor que N
        responde promise(N, U), onde U e a proposta de maior numero ja aceita (se houver)

Fase 2a, accept:
    o proposer, se recebeu promise de um quorum,
        envia accept(N, W) a esses acceptors,
        onde W e o valor da proposta de maior numero entre as promises,
        ou qualquer valor se nenhuma promise continha proposta

Fase 2b, accepted:
    o acceptor, se N >= numero de qualquer promise anterior,
        aceita a proposta
        envia accepted ao learner
```

Passo a passo do caminho feliz:

1. O proposer escolhe N maior que qualquer número que ele já tentou e envia prepare(N) a um quórum.
2. Cada acceptor compara N com o maior número que já prometeu ou aceitou. Se N é maior, ele promete não aceitar nada com número menor e devolve o maior valor que já aceitou, se existir.
3. O proposer espera promises de um quórum e escolhe W: o valor de maior número entre as promises, ou qualquer valor se nenhuma promise trouxe valor. No slide 66, promises com (2, B), (3, C) e (4, D) obrigam a propor D, e é isso que impede um proposer novo de sobrescrever um valor já escolhido.
4. O proposer envia accept(N, W); cada acceptor aceita se N é igual ao seu ballot corrente e registra a aceitação de forma persistente.
5. Quando o quórum de accepted se forma, o valor está escolhido e pode ser entregue aos learners. A decisão é o valor escolhido de forma estável.

### O algoritmo do parlamento na forma dos slides (Paxos slides 17, 31 e 48)

Variáveis persistentes (ledger), por processo: outcome (a decisão escrita, ou BLANK), lastTried (número do último ballot que p tentou iniciar, ou -inf), prevBal (número do último ballot em que p votou, ou -inf), prevDec (decreto do último voto de p, ou BLANK), nextBal (número do último ballot em que p concordou em participar, ou -inf).

Variáveis não persistentes (do ballot corrente): status (idle, trying ou polling), prevVotes (conjunto de votos recebidos via LastVote para o ballot lastTried), quorum (conjunto de processos que responderam LastVote), voters (membros do quórum que já votaram com este processo), decree (o decreto da rodada).

```
Try New Ballot (sempre habilitada)
    lastTried[p] := ballot b maior que o anterior, com owner(b) = p; status[p] := trying; prevVotes[p] := vazio

Send NextBallot (quando status[p] = trying)
    envia NextBallot(lastTried[p]) a qualquer priest

Receive NextBallot(b)
    se b >= nextBal[p]: nextBal[p] := b

Send LastVote (quando nextBal[p] > prevBal[p])
    envia LastVote(nextBal[p], v) a owner(nextBal[p]), com v.pst = p, v.bal = prevBal[p], v.dec = prevDec[p]

Receive LastVote(b, v)
    se b = lastTried[p] e status[p] = trying: prevVotes[p] := prevVotes[p] uniao {v}

Start Polling Majority Set Q (quando status[p] = trying e Q contido em {v.pst : v em prevVotes[p]}, Q maioria)
    status[p] := polling; voters[p] := vazio
    decree[p] := d, onde v e o maximo de prevVotes[p]:
        se v.bal diferente de -inf entao d = v.dec, senao d pode ser qualquer decreto
    B := B uniao {B}, com B.dec = d, B.qrm = Q, B.vot = vazio, B.bal = lastTried[p]

Send BeginBallot (quando status[p] = polling)
    envia BeginBallot(lastTried[p], decree[p]) a qualquer priest em quorum[p]

Receive BeginBallot(b, d)
    se b = nextBal[p] > prevBal[p]: prevBal[p] := b; prevDec[p] := d; B.vot := B.vot uniao {p}

Send Voted (quando prevBal[p] diferente de -inf)
    envia Voted(prevBal[p], p) a owner(prevBal[p])

Receive Voted(b, q)
    se b = lastTried[p] e status[p] = polling: voters[p] := voters[p] uniao {q}

Succeed (quando status[p] = polling, quorum[p] contido em voters[p] e outcome[p] = BLANK)
    outcome[p] := decree[p]

Send Success (quando outcome[p] diferente de BLANK)
    envia Success(outcome[p]) a qualquer priest

Receive Success(d)
    se outcome[p] = BLANK: outcome[p] := d
```

Leitura: as fases 1 e 2 do slide 25 viram, neste pseudocódigo, NextBallot/LastVote (fase 1, com BeginBallot vindo depois para iniciar a votação) e BeginBallot/Voted (fase 2). O Succeed grava a decisão e o Success espalha a notícia.

### Paxos MMC: acceptor (MMC slides 25 e 27)

```
process Acceptor
    var ballot_num := 1, accepted := conjunto vazio
    for ever
        switch receive()
        case (p1a, lambda, b):
            if b > ballot_num then
                ballot_num := b
            end if
            send(lambda, (p1b, self(), ballot_num, accepted))
        case (p2a, lambda, (b, s, c)):
            if b = ballot_num then
                accepted := accepted uniao {(b, s, c)}
            end if
            send(lambda, (p2b, self(), ballot_num))
        end switch
    end for
```

Passo a passo: p1a carrega o ballot do scout. O acceptor atualiza ballot_num se e somente se b é maior, e responde p1b com o ballot_num vigente e todo o conjunto accepted, que é a memória da fase 1. p2a carrega o ballot, o slot e o comando. O acceptor só aceita se b é igual ao ballot_num corrente, o que garante a invariante A2. A resposta p2b volta com o ballot_num para o commander comparar.

### Paxos MMC: leader (MMC slides 15 e 26)

```
process Leader(acceptors, replicas)
    var ballot_num := (0, self()), active := false, proposals := conjunto vazio
    spawn Scout(self, acceptors, ballot_num)
    for ever
        switch receive()
        case (propose, s, c):
            if nao existe c' com (s, c') em proposals then
                proposals := proposals uniao {(s, c)}
                if active then
                    spawn Commander(self, acceptors, replicas, (ballot_num, s, c))
                end if
            end if
        case (adopted, ballot_num, pvalues):
            proposals := proposals uniao pmax(pvalues)
            para todo (s, c) em proposals:
                spawn Commander(self, acceptors, replicas, (ballot_num, s, c))
            active := true
        case (preempted, (r', lambda')):
            if (r', lambda') > ballot_num then
                active := false
                ballot_num := (r' + 1, self())
                spawn Scout(self, acceptors, ballot_num)
            end if
        end switch
    end for
```

Passo a passo, na ordem do slide 15: o líder inicia um scout para aprovar o ballot; guarda cada (slot, comando) recebido de uma réplica em proposals e, se já está ativo, dispara um commander na hora; quando o scout devolve adopted, o líder fica ativo, incorpora os valores já aceitos (pmax) e dispara commanders para tudo que está em proposals; se um preempted chega a qualquer momento, ele fica inativo, incrementa o ballot para além do preemptor e começa um novo scout, continuando a querer ser líder.

pmax escolhe, para cada slot, a proposta de maior ballot no conjunto pvalues devolvido pelos acceptors. É a condição de escolha de valor aplicada em lote.

### Paxos MMC: scout e commander (MMC slides 16, 17 e 27)

```
process Scout(lambda, acceptors, b)
    var waitfor := acceptors, pvalues := conjunto vazio
    para todo a em acceptors: send(a, (p1a, self(), b))
    for ever
        switch receive()
        case (p1b, a, b', r):
            if b' = b then
                waitfor := waitfor - {a}; pvalues := pvalues uniao r
                if |waitfor| < |acceptors| / 2 then
                    send(lambda, (adopted, b, pvalues))
                    exit()
                end if
            else
                send(lambda, (preempted, b'))
                exit()
            end if
        end switch
    end for

process Commander(lambda, acceptors, replicas, (b, s, c))
    var waitfor := acceptors
    para todo a em acceptors: send(a, (p2a, self(), (b, s, c)))
    for ever
        switch receive()
        case (p2b, a, b'):
            if b' = b then
                waitfor := waitfor - {a}
                if |waitfor| < |acceptors| / 2 then
                    para toda replica rho em replicas: send(rho, (decision, s, c))
                    exit()
                end if
            else
                send(lambda, (preempted, b'))
                exit()
            end if
        end switch
    end for
```

### Paxos MMC: replica (MMC slide 24)

```
process Replica(leaders, initial_state)
    var state := initial_state, slot_in := 1, slot_out := 1
    var requests := vazio, proposals := vazio, decisions := vazio

    function propose()
        while slot_in < slot_out + WINDOW e existe c em requests do
            if existe op: (slot_in - WINDOW, (kappa, cid, op)) em decisions e isreconfig(op) then
                leaders := op.leaders
            end if
            if nao existe c com (slot_in, c) em decisions then
                requests := requests - {c}; proposals := proposals uniao {(slot_in, c)}
                para todo lambda em leaders: send(lambda, (propose, slot_in, c))
            end if
            slot_in := slot_in + 1
        end while
    end function

    function perform((kappa, cid, op))
        if (existe s: s < slot_out e (s, (kappa, cid, op)) em decisions) ou isreconfig(op) then
            slot_out := slot_out + 1
        else
            (next, result) := op(state); atomically: state := next; slot_out := slot_out + 1
        end if
        send(kappa, (response, cid, result))
    end function

    for ever
        switch receive()
        case (request, c):
            requests := requests uniao {c}
        case (decision, s, c):
            decisions := decisions uniao {(s, c)}
            while existe c com (slot_out, c) em decisions do
                if existe c' com (slot_out, c') em proposals then
                    proposals := proposals - {(slot_out, c')}
                    if c' diferente de c then
                        requests := requests uniao {c'}
                    end if
                end if
                perform(c)
            end while
        end switch
        propose()
    end for
```

Passo a passo da execução determinística:

1. O cliente manda o pedido às réplicas. Cada réplica acumula em requests e chama propose no final de cada ciclo.
2. propose avança slot_in enquanto ele fica abaixo de slot_out + WINDOW. Se o slot ainda não tem decisão conhecida, tira um comando de requests, registra em proposals e manda propose ao líder.
3. A reconfiguração é lida na decisão do slot slot_in - WINDOW. Assim uma entrada de reconfiguração commitada passa a valer uma janela depois.
4. Quando chega (decision, s, c), a réplica grava em decisions e aplica em ordem estrita de slot enquanto o próximo slot a aplicar estiver decidido.
5. Se o comando decidido para o slot difere do que a réplica havia proposto, ela devolve o comando derrotado para requests. O comando não se perde e será proposto em outro slot.
6. perform deduplica por (client id, command id): se um comando com o mesmo par já foi decidido em algum slot anterior, ele não é aplicado de novo, e a réplica apenas avança slot_out e responde. Retransmissões do cliente não executam a operação duas vezes (MMC slides 8 e 24).

### Raft: RequestVote e AppendEntries (Raft slide 21)

```
RequestVote RPC (invocado por candidatos para coletar votos)
Argumentos:
    term            termo do candidato
    candidateId     candidato que pede o voto
    lastLogIndex    indice da ultima entrada do log do candidato
    lastLogTerm     termo da ultima entrada do log do candidato
Resultados:
    term            currentTerm, para o candidato se atualizar
    voteGranted     true se o candidato recebeu o voto
Receptor:
    1. responde false se term < currentTerm
    2. se votedFor e null ou candidateId, e o log do candidato esta pelo menos tao atualizado quanto o do receptor, concede o voto

AppendEntries RPC (invocado pelo lider para replicar entradas; tambem serve de heartbeat)
Argumentos:
    term            termo do lider
    leaderId        para o follower redirecionar clientes
    prevLogIndex    indice da entrada imediatamente anterior as novas
    prevLogTerm     termo da entrada em prevLogIndex
    entries[]       entradas a armazenar (vazio no heartbeat)
    leaderCommit    commitIndex do lider
Resultados:
    term            currentTerm, para o lider se atualizar
    success         true se o follower tinha entrada casando com prevLogIndex e prevLogTerm
Receptor:
    1. responde false se term < currentTerm
    2. responde false se o log nao contem entrada em prevLogIndex com termo prevLogTerm
    3. se uma entrada existente conflita com uma nova (mesmo indice, termo diferente), apaga a existente e todas as seguintes
    4. anexa qualquer entrada nova que ainda nao esteja no log
    5. se leaderCommit > commitIndex, commitIndex := min(leaderCommit, indice da ultima entrada nova)
```

Regras dos servidores (Raft slide 21):

- todos: se commitIndex > lastApplied, incrementa lastApplied e aplica log[lastApplied]; se uma RPC traz termo T > currentTerm, atualiza currentTerm e vira follower;
- followers: respondem a RPCs de candidatos e líderes; se o election timeout expira sem AppendEntry do líder e sem conceder voto, vira candidate;
- candidates: ao virar candidate, incrementa currentTerm, vota em si, reinicia o election timer e manda RequestVote a todos; com maioria de votos vira leader; com AppendEntry de um novo líder vira follower; se o timeout expira, começa nova eleição;
- leaders: ao ser eleito, manda AppendEntry vazio (heartbeat) a todos e repete em períodos ociosos; ao receber comando de cliente, anexa ao log local e responde depois de aplicar; para cada follower, manda AppendEntry a partir de nextIndex e, em caso de sucesso, atualiza nextIndex e matchIndex, em caso de inconsistência de log, decrementa nextIndex e tenta de novo; commita conforme a regra de maioria de matchIndex com log[N].term == currentTerm.

### Custo de comunicação com líder estável

O caminho do MMC com líder já ativo (o caso do diagrama da figura 8, MMC slide 18) tem seis mensagens unidirecionais: (request, c) do cliente para as réplicas em broadcast, (propose, s, c) da réplica para o líder, (p2a, b, s, c) do líder para os acceptors em paralelo, (p2b, a, b) dos acceptors para o líder, (decision, s, c) do líder para as réplicas depois do quórum e (response, cid, result) da réplica para o cliente.

São três idas e voltas encadeadas: cliente e serviço, réplica e líder, líder e acceptors. A fase 1 não aparece porque o ballot do líder já foi aprovado pelo scout. Quando o líder começa, o scout acrescenta p1a e p1b, ou seja, mais uma ida e volta ao caminho da primeira proposta. Se o líder estiver colocado junto de uma réplica (colocation, uma das otimizações do artigo), os passos do meio ficam locais e o caminho cai para quatro mensagens de rede.

Numa formulação clássica de decreto único com líder distinguido e sem a camada de réplicas, o caminho é cliente para líder (propose), líder para acceptors (accept), acceptors para o líder ou learners (accepted) e resposta ao cliente. Com líder estável e fase 1 omitida, são duas idas e voltas completas: uma no par líder e acceptors e uma no par cliente e serviço.

No Raft com líder estável o caminho é: cliente para líder (comando), líder para followers (AppendEntry em paralelo), followers para líder (ACK) e líder para cliente (response). São quatro mensagens unidirecionais, duas idas e voltas. O heartbeat seguinte é que espalha o novo commitIndex aos followers que ainda não aplicaram.

O Fast Paxos economiza um delay porque o proposer manda a fase 2a direto aos acceptors, sem passar pelo líder (Paxos slides 85, 88 e 94). O caminho proposer, leader, acceptors, learners perde o salto pelo líder, ao custo de quóruns fast maiores e mais colisões.

## Intuição e por quês

### Por que a fase 1 é necessária

O slide 78 diz a função direta: a fase 1 serve para o proposer aprender os valores existentes entre os acceptors. Um proposer novo não sabe se algum valor já foi aceito por um quórum em um ballot anterior. Se ele fosse direto à fase 2 propondo qualquer coisa, poderia escolher um segundo valor e quebrar a unicidade. A fase 1 faz duas coisas ao mesmo tempo: os acceptors prometem não aceitar nada com número menor que o do novo ballot, e informam o maior valor que já aceitaram. Com essas respostas, o proposer é obrigado a propor o valor de maior número entre as promises.

Quando a fase 1 é dispensável: com um líder estável, a fase 1 fica vazia porque os acceptors não têm valores a informar. O líder já reservou a faixa de ballots e ninguém mais está propondo. Ele vai direto à fase 2. Toda vez que um líder novo assume, a fase 1 volta, porque o novo líder precisa se sincronizar com o que os acceptors já sabem (Paxos slides 78 e 80).

### Por que quóruns de maioria

Duas maiorias de um conjunto sempre se intersectam. Como cada valor escolhido exige um quórum de acceptors e cada acceptor vota em um valor único por ballot, a interseção carrega o valor escolhido para dentro da próxima escolha. Sem interseção não há garantia: dois grupos disjuntos poderiam escolher valores diferentes sem se encontrar. Com 2f + 1 acceptors, a maioria é f + 1 e qualquer conjunto de f falhas ainda deixa uma maioria viva. Um quórum não é "todos os acceptors": exigir todos mataria a liveness, porque qualquer acceptor lento travaria a decisão.

### Por que existe o líder

Sem um proposer distinguido, dois proposers podem ficar em duelo aumentando o ballot um contra o outro. O exemplo de livelock (Paxos slides 54 a 60) mostra P1 com prepare(10) e P2 respondendo prepare(11), depois prepare(12), prepare(13), e assim por diante, com o accept(10) de P1 sempre atrasado em relação ao ballot vigente. O progresso para. A safety se mantém, porque nenhum acceptor aceita dois valores no mesmo ballot e a fase 1 obriga o valor de maior número a sobreviver.

O líder é a solução prática para o progresso (Paxos slide 72). Com um líder estável, não há duelo e a fase 1 é amortizada. Se dois líderes aparecem, o duelo é possível mas continua seguro. O MMC formaliza a questão e reconhece que a solução do duelo está fora da especificação do Paxos (MMC slide 20): a proposta do artigo é monitorar o líder concorrente com pings regulares e só tentar um ballot maior quando ele parar de responder. Na prática, backoff aleatório e eleição de líder com detector de falhas (módulo 8) cumprem esse papel.

### Por que o líder propõe em lote e o que são slots

No MMC, o líder ativo decide um comando por commander, e cada commander é uma instância da fase 2 sobre um slot. Vários commanders rodam em paralelo para slots diferentes. Isso separa duas escalas: o ballot numera a tentativa de liderança e os slots numeram as decisões. O slide 21 do MMC destaca que slot e ballot são ortogonais: um ballot decide vários slots, e um slot pode atravessar vários ballots. O resultado é throughput alto com o custo de um estado por slot no líder.

### Por que deduplicar por cliente e command id, e por que reconfigurar por janela

O cliente retransmite quando não recebe resposta. A réplica repropõe quando o seu comando perde a disputa por um slot. Os dois caminhos podem colocar o mesmo comando em mais de um slot. Sem deduplicação, um saque seria debitado duas vezes. O par (κ, cid) identifica a operação, e a réplica verifica se aquele par já está em decisions antes de aplicar (MMC slide 24).

Trocar a configuração de um slot muda quem conta para o quórum. Se a decisão de reconfiguração valesse no próprio slot, dois conjuntos poderiam contar quóruns diferentes para o mesmo slot. O artigo usa a janela WINDOW: a reconfiguração decidida no slot s vale a partir de s + WINDOW. A réplica lê a reconfiguração na decisão do slot slot_in - WINDOW antes de propor para slot_in.

### Por que o Raft usa termos e exige log atualizado do candidato

O Raft quer uma regra única e simples para descartar mensagens velhas e garantir um único líder por época. O termo faz isso: todo RPC carrega o termo do emissor; quem recebe termo maior atualiza e vira follower; quem recebe termo menor recusa. O termo também limita a regra de commit: o líder só conta réplicas para entradas do próprio termo (Raft slides 35 a 40).

Se qualquer servidor pudesse virar líder, um servidor atrasado poderia apagar entradas commitadas. A election restriction exige que o log do candidato esteja pelo menos tão atualizado quanto o do votante, comparando primeiro o termo da última entrada e depois o tamanho do log (Raft slides 33 e 34). O argumento usa interseção de maiorias: quem detém a última entrada commitada e quem elegeu o novo líder são duas maiorias do mesmo cluster, então se cruzam. O eleito tem, no seu log, tudo que foi commitado, e o candidato desatualizado não consegue votos suficientes.

### Por que não commitar entradas de termos anteriores contando réplicas

O slide 35 enuncia a regra e os slides 36 a 39 mostram o contra-exemplo. Uma entrada do termo 2 pode estar em um servidor da maioria de um termo seguinte, mas ainda assim ser sobrescrita: S1 replica a entrada do termo 2 em parte do cluster, cai, S5 vira líder do termo 3 e grava outra entrada no mesmo índice, cai, S1 volta e é eleito, depois cai de novo e S5 vence a eleição e sobrescreve a entrada do termo 2. A lição é que a maioria observada em um termo antigo não garante presença no próximo líder. O líder só commita entradas do termo corrente por contagem de réplicas. Ao commitar uma entrada do termo corrente, todas as anteriores ficam commitadas de forma indireta (Raft slide 40).

### Por que o Raft é considerado mais fácil de entender

O objetivo é explícito no slide 4: sempre que possível, escolher a alternativa mais fácil de entender. As técnicas são dividir o problema em subproblemas e reduzir o número de estados do sistema. O resultado aparece no resumo (Raft slide 43): o Raft separa etapas (eleição, replicação, safety), o que reduz o espaço de estados, e entrega uma descrição de implementação mais detalhada. O slide 2 abre o deck com as críticas: a piada do revisor da NSDI sobre poucas pessoas entenderem todo o Paxos e a frase dos autores do Chubby sobre lacunas entre a descrição do Paxos e as necessidades de um sistema real. Paxos e Raft resolvem o mesmo problema; a diferença de engenharia está na especificação e na decomposição.

### Por que Fast Paxos e Generalized Paxos existem

Fast Paxos troca uma ida e volta a menos por um risco maior de colisão. Os acceptors podem receber valores de proposers diferentes na fase 2a any, e qualquer colisão exige que o coordenador retome o caminho clássico com quóruns maiores. Generalized Paxos ataca a colisão por outro lado: identifica valores independentes, cuja ordem de decisão não afeta a consistência da aplicação. Valores comutativos podem ser decididos sem conflito, e comandos dependentes continuam ordenados (Paxos slides 100 e 101). Mencius troca o líder único por líderes rotativos com slots pré-divididos, evitando colisão e usando só mensagens de fase 2 (slide 102).

## Exemplos reais

- etcd: usa Raft para replicar o key-value store e para eleger o líder. Cada Raft group tem tipicamente 3 ou 5 membros, e a maioria define o commit. O etcd é a base de estado do Kubernetes, então o mecanismo de termos e eleições do Raft sustenta a operação do cluster.
- Consul: usa Raft para o catálogo de serviços e para o KV consistente. O líder Raft atende as escritas, e a leitura consistente passa pela confirmação do líder.
- TiKV e TiDB: os dados são divididos em regiões, e cada região é um Raft group com réplicas. O padrão é chamado de Multi-Raft: muitos grupos compartilham a mesma máquina e o mesmo transporte, e o PD coordena a distribuição. O CockroachDB segue o mesmo desenho com ranges de 3 ou 5 réplicas e lease do range leader para leituras.
- Chubby: o serviço de lock do Google replica a sua base com Paxos entre cinco réplicas. O master atende os clientes e mantém um lease. As críticas dos autores do Chubby ao Paxos aparecem no slide 2 do deck de Raft.
- Spanner: cada shard ou diretório é replicado com um grupo de Paxos entre zonas. O Paxos por shard garante a ordem das escritas, e o TrueTime fornece os timestamps externamente consistentes.
- Kafka KRaft: o metadata do cluster passa a ser um log replicado por Raft no quorum de controllers, substituindo o ZooKeeper. O mecanismo concreto é o mesmo do Raft: eleição de líder, termo, AppendEntries e commitIndex.

## Conexões com outros módulos

- Módulo 06 (sincronia e assincronia): Paxos e Raft mantêm safety sem suposições de tempo e condicionam a liveness à sincronia parcial. Os timeouts de eleição do Raft são a suposição temporal explícita.
- Módulo 07 (FLP): o resultado explica por que os protocolos precisam de um mecanismo de liderança e por que a terminação é condicional. Paxos e Raft não contradizem o FLP; eles não prometem terminação em sistema puramente assíncrono.
- Módulo 08 (detectores de defeitos): o líder do Paxos é um proposer distinguido obtido por um detector eventual (Omega é suficiente). O MMC usa detecção de falhas para manter um líder ativo a maior parte do tempo (exercício prático 5) e pings para resolver o duelo (MMC slide 20).
- Módulo 09 (modelo de sistema): os slides de Paxos separam fail-stop (detector perfeito, f < N) de fail-noisy (detector eventualmente perfeito, N > 2f). O MMC assume crash com recuperação, armazenamento estável e quóruns de 2f + 1 acceptors.
- Módulo 10 (broadcast): um log replicado com ordem total é atomic broadcast. O consenso resolve a ordem; o broadcast confiável sozinho não garante ordem nem acordo sobre a sequência. O módulo 11 (consenso) define consenso regular e uniforme e a construção liderada por época, que aparece aqui em versão de engenharia.
- Módulo 13 (variações de consenso): consenso rápido, quóruns flexíveis, um passo e variantes bizantinas continuam a linha de Fast Paxos e Generalized Paxos. O módulo 14 (PBFT) usa views e sequence numbers no lugar de ballots e slots, com quóruns de 3f + 1 por causa das falhas bizantinas.
- Módulo 15 (exercícios): a lista de consenso cobra Paxos MMC (cenário sem falhas, figura 9, invariantes), Raft (eleição, safety, commit de entradas antigas) e a comparação entre época, ballot e termo, além da contagem de mensagens com líder estável.

## Pegadinhas e erros comuns

- Confundir ballot com slot. Ballot é a rodada de consenso; slot é a posição no log. Um ballot decide vários slots, e um slot pode consumir vários ballots (MMC slide 21).
- Achar que promise é accepted. Promise é fase 1 e significa "não aceitarei nada menor que N". Accepted é fase 2 e significa "aceitei este valor neste ballot".
- Achar que accepted significa decidido. O valor só está escolhido quando um quórum de acceptors aceitou, não quando um acceptor qualquer aceitou.
- Trocar a comparação da fase 2b. O acceptor aceita quando N é igual ao ballot_num corrente, não quando N é maior (MMC slide 25). Uma condição de maior aceitaria mensagens de ballots já substituídos.
- Achar que Multi-Paxos dispensa a fase 1 para sempre ou que o líder é exigido para safety. A fase 1 volta a cada troca de líder, e o líder serve à liveness; com dois líderes a safety continua e o duelo só custa progresso (Paxos slide 72).
- Achar que quórum é a maioria dos processos totais. O quórum é a maioria do conjunto de acceptors da configuração do slot, que não inclui as réplicas (MMC slide 13).
- Esquecer que mensagens duplicadas são inofensivas, mas mensagens de ballot antigo são descartadas. O protocolo é idempotente e filtra por número (Paxos slide 47).
- Achar que Fast Paxos é sempre rápido ou que o duelo de proposers viola safety. Em caso de colisão ele volta ao caminho clássico, com quóruns maiores e mais mensagens, e o duelo é um problema de liveness cuja solução fica fora da especificação do Paxos (Paxos slides 88 a 99; MMC slide 20).
- Confundir o nome do RPC. O deck escreve AppendEntry nos slides 10, 22 e 24, e AppendEntries na tabela de estado do slide 21. É o mesmo RPC.
- Achar que um follower pode votar em dois candidatos no mesmo termo ou que o termo reinicia quando o líder cai. votedFor registra o voto por termo, e o termo só cresce; eleições sucessivas produzem termos cada vez maiores e podem terminar sem líder (split vote).
- Achar que timeout aleatório é detalhe estético. É o que quebra o empate da eleição e evita que dois candidatos se bloqueiem para sempre (Raft slides 17 e 18).
- Contar réplicas para commitar entrada de termo anterior. O líder só usa a contagem para o termo corrente; o resto commita por consequência (Raft slides 35 a 40).
- Achar que o log do follower sempre casa com o do líder ou que "log mais longo" basta para ser líder. O líder encontra o ponto de divergência via prevLogIndex e prevLogTerm e apaga o sufixo conflitante, e a comparação de atualidade olha primeiro o termo da última entrada (Raft slide 21, lastLogTerm).
- Esquecer que entradas commitadas são duráveis, mas ainda não aplicadas. commitIndex e lastApplied são variáveis diferentes (Raft slide 21).

## Resumo de bolso

- Consenso: propor, decidir, todos adotam o mesmo valor; formas regular e uniforme (Paxos slides 5 e 6).
- Paxos de decreto único: fase 1A prepare, 1B promise, 2A accept, 2B accepted, com rodadas identificadas por ballot; o proposer propõe o valor de maior número entre as promises, ou qualquer valor se nenhuma trouxe valor (Paxos slides 25 e 26).
- Quórum de maioria: qualquer par de quóruns se intersecta; isso garante no máximo um valor escolhido (Paxos slide 45).
- Fase 1 serve para aprender valores existentes e reservar o ballot; com líder estável ela é vazia e pode ser omitida (Paxos slide 78).
- Líder é proposer distinguido, necessário para progresso e não para safety; sem líder pode haver livelock (Paxos slide 72).
- Multi-Paxos: fase 1 uma vez por liderança, fase 2 por decisão; novo líder reentra no modo clássico (Paxos slides 79 e 80).
- MMC: réplica f + 1, líder f + 1, acceptors 2f + 1; slots numeram decisões, ballots numeram tentativas, e a configuração contém líderes e acceptors; scout aprova ballot e devolve valores, commander decide um slot, e adopted e preempted sinalizam o resultado (MMC slides 7, 16 e 17).
- MMC: com líder ativo, o cliente até a resposta são seis mensagens unidirecionais: request, propose, p2a, p2b, decision, response (MMC slide 18).
- MMC: deduplicação por (κ, cid); comando derrotado volta para requests; reconfiguração vale WINDOW slots depois (MMC slide 24).
- Invariantes centrais: A5 e C2, o valor aceito por maioria em um ballot vence em todos os ballots maiores (MMC slides 30 e 31).
- Raft: três estados, termos monotônicos e um líder por termo; log matching, election restriction com lastLogTerm e lastLogIndex, e maiorias de matchIndex que commitam apenas entradas do termo corrente, com commit indireto das antigas (Raft slides 21, 31, 33 e 40).
- Raft com líder estável: comando do cliente, AppendEntry em paralelo, ACK, resposta; o heartbeat leva o commit aos followers (Raft slides 22 a 26).
- Fast Paxos economiza um delay ao mandar 2a direto aos acceptors e paga com quóruns fast maiores e colisões; as outras variantes são Disk (discos no lugar de acceptors), Cheap (f + 1 ativos mais f idle), Mencius (líder rotativo) e EPaxos (sem líder coordenador) (Paxos slides 83 a 107).

## Perguntas de autoavaliação

Cada pergunta tem resposta curta logo abaixo.

1. Qual é o problema do consenso e quais são as duas formas citadas nos slides?
   R: Processos propõem valores e todos precisam adotar o mesmo valor decidido. Regular: o valor é o mesmo para todos os processos corretos. Uniforme: o valor é o mesmo para todos os que decidem, inclusive quem falha depois de decidir (Paxos slides 5 e 6).

2. Quais são os papéis do Paxos e o que cada um faz?
   R: Proposer propõe e coordena; acceptor aceita propostas e persiste os valores em que votou; learner aprende os valores decididos. Um processo pode acumular os três papéis (Paxos slides 22 e 23).

3. O que é um ballot number e como o acceptor reage a ballots menores e maiores?
   R: É o identificador da rodada de consenso. O acceptor só adota ballots estritamente maiores e ignora mensagens de ballots menores. Quem está na rodada j e ouve a rodada j + 1 abandona a rodada antiga (Paxos slides 24, 42 e 43).

4. Descreva as fases 1A, 1B, 2A e 2B do Paxos de decreto único.
   R: 1A prepare: o proposer manda prepare(N) a um quórum. 1B promise: o acceptor promete não aceitar nada menor que N e devolve o maior valor que já aceitou. 2A accept: o proposer manda accept(N, W). 2B accepted: o acceptor aceita se N é igual ao seu ballot corrente e avisa o learner (Paxos slides 25 e 26).

5. Como o proposer escolhe o valor na fase 2A?
   R: W é o valor da proposta de maior número entre as promises recebidas. Se nenhuma promise trouxe proposta, ele pode propor qualquer valor. No exemplo do slide 66, promises com (2, B), (3, C) e (4, D) obrigam a propor D (Paxos slide 26).

6. Por que a fase 1 é necessária e quando ela pode ser omitida?
   R: Ela faz o proposer aprender os valores já aceitos e reservar o ballot, evitando que ele sobrescreva um valor escolhido. Com um líder estável, os acceptors não têm valores novos a informar e a fase 1 fica vazia, então o líder vai direto à fase 2. A fase 1 volta quando um novo líder assume (Paxos slides 78 e 80).

7. Por que quóruns de maioria garantem a safety?
   R: Dois quóruns de maioria sempre se intersectam. Cada valor escolhido exige um quórum, e os acceptors comuns carregam o valor escolhido para a próxima decisão, porque cada acceptor tem um valor único por ballot (Paxos slide 45).

8. O que é o livelock de proposers e qual é o papel do líder?
   R: Dois proposers aumentam o ballot um contra o outro e nenhum accept completa. O líder, um proposer distinguido, elimina o duelo na prática e dá progresso. A safety se mantém mesmo com dois líderes, então o líder é uma questão de liveness (Paxos slides 54 a 60 e 72).

9. No MMC, o que é um slot e quem propõe para ele?
   R: Slot é a posição na sequência de comandos que a máquina de estados replicada executa. A réplica que recebe um request propõe o comando para o seu slot não usado mais baixo, formando a proposta (s, c); o consenso escolhe um comando quando réplicas propõem comandos diferentes para o mesmo slot (MMC slides 9 e 10).

10. Quais são os tipos de processo do MMC e quantos de cada para tolerar f falhas?
    R: Réplica (mínimo f + 1), líder (f + 1) e acceptor (2f + 1). A configuração do slot contém líderes e acceptors, não réplicas (MMC slides 7 e 13).

11. O que fazem scout e commander, e o que significam adopted e preempted?
    R: Scout roda a fase 1 em nome do líder e devolve adopted com os valores encontrados quando obtém quórum, ou preempted quando encontra ballot maior. Commander roda a fase 2 para um (ballot, slot, comando) e manda decision às réplicas quando obtém quórum, ou preempted em caso de ballot maior. O líder só fica ativo depois do adopted (MMC slides 15 a 17).

12. Como o MMC deduplica comandos do cliente e o que faz quando perde um slot?
    R: Identifica a operação pelo par (κ, cid). Em perform, se o mesmo par já está em decisions em um slot anterior, não aplica de novo e só avança slot_out. Se o comando que a réplica propôs para um slot perdeu para outro comando, ele volta para requests e será proposto em outro slot (MMC slides 8 e 24).

13. Quantos passos de comunicação existem do cliente até a resposta com líder estável no MMC?
    R: Seis mensagens unidirecionais: request, propose, p2a, p2b, decision, response. São três idas e voltas: cliente e serviço, réplica e líder, líder e acceptors. A fase 1 não entra, porque o ballot já foi aprovado pelo scout. Com colocation de líder e réplica, caem duas mensagens (MMC slide 18).

14. No Raft, quantos passos de comunicação entre o comando do cliente e a resposta, com líder estável?
    R: Quatro mensagens unidirecionais: comando para o líder, AppendEntry em paralelo aos followers, ACK de volta e resposta ao cliente. Depois, os heartbeats levam o novo commitIndex, e os followers aplicam (Raft slides 22 a 26).

15. Compare ballot, termo e época.
    R: Os três são números monotônicos que ordenam tentativas e filtram mensagens velhas. O ballot do Paxos governa a instância e é comparado por acceptor (no MMC é o par (rodada, id do líder)). O termo do Raft governa a eleição inteira e a validade de todo RPC, com um líder por termo. A época do leader-driven consensus do livro identifica a tentativa do líder, e valores carregam a época em que foram propostos, com o novo líder adotando o valor de época mais alta.

16. Descreva a eleição do Raft.
    R: O servidor começa follower. Se o election timeout expira sem contato do líder, ele vira candidate, incrementa currentTerm, vota em si, reinicia o timer e manda RequestVote a todos. Com maioria de votos vira leader e manda heartbeats. Sem maioria, após um atraso aleatório entre 150 e 300 ms, tenta de novo em um termo maior (Raft slides 11 a 20).

17. O que é a log matching property e o que ela garante?
    R: Se duas entradas em logs diferentes têm o mesmo índice e o mesmo termo, então guardam o mesmo comando e todos os prefixos anteriores são idênticos. É a base do mecanismo de prevLogIndex e prevLogTerm, que localiza e corrige divergências (Raft slide 31).

18. O que é a election restriction e por que ela é necessária?
    R: O candidato envia lastLogIndex e lastLogTerm, e o votante só concede o voto se o log do candidato estiver pelo menos tão atualizado quanto o seu. Isso garante que todo novo líder carrega todas as entradas commitadas. O argumento usa a interseção das maiorias que commitam e das maiorias que elegem (Raft slides 32 a 34).

19. Por que o líder do Raft não pode commitar entrada de termo anterior contando réplicas, e como essas entradas são commitadas?
    R: Uma entrada de termo antigo pode estar em uma maioria e ainda ser sobrescrita por um líder futuro, como o contra-exemplo dos slides 36 a 39 mostra. O líder só commita por contagem entradas do termo corrente; ao commitar uma delas, todas as anteriores ficam commitadas de forma indireta (Raft slides 35 a 40).

20. O que o Fast Paxos economiza e o que ele custa?
    R: Economiza um delay, porque o proposer manda a fase 2a direto aos acceptors, sem passar pelo líder. O custo é o uso de quóruns fast maiores, cuja interseção de dois quóruns fast com qualquer outro quórum é não vazia, e o risco maior de colisão, que exige voltar ao caminho clássico (Paxos slides 85 a 99).
