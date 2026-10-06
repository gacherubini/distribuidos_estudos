# Módulo 02 - Módulos e especificação de propriedades

## O que este módulo cobre

- Modelo composicional: N processos, cada processo é um conjunto de módulos, módulos interagem por eventos (slides 2 a 4).
- Programação reativa com `upon` e `trigger` (slide 2).
- Camadas: eventos de request descem, eventos de indication sobem (slide 5).
- Especificação por interface de eventos e propriedades de segurança e vivacidade, relacionando eventos de processos diferentes (slides 6, 11 e 12).
- Caso 1, comunicação ponto a ponto: fair-loss, stubborn, perfect e logged perfect (slides 10 a 31).
- Caso 2, confiabilidade em difusão: best-effort, reliable e uniform reliable (slides 33 a 63).
- Caso 3, ordem em difusão: FIFO, causal e total (slides 65 a 77).
- Caso 4, multicast com ordem global acíclica: algoritmo de Skeen (slides 79 a 97).
- Caso 5, exclusão mútua distribuída: Ricart-Agrawala (slides 99 a 124).

Base: Cachin, Guerraoui e Rodrigues, capítulos 2, 3 e 6 (slide 1).

## Conceitos e definições

### Processos

- O sistema tem N processos: `Π = {p, q, r ...}`, `Π -> {1, ... N}` ou `Π = {p1, ... pN}` (slide 2). Os processos se conhecem.
- Algoritmo simétrico: o mesmo código roda em todos; módulos de mesmo nível interagem entre processos distintos (slides 3 e 4).
- Todo processo consiste em um conjunto de módulos e interage por eventos (slide 2).
- Em uma execução, um processo falho pode falhar em algum ponto; um processo correto não falha (slide 43). Em links e difusão, "correto" significa não falhar durante a execução, e as propriedades costumam valer só para corretos.

### Módulos e programação reativa

Módulo é a unidade de abstração: nome, instância, interface de eventos e propriedades. O algoritmo que o implementa pode usar outros módulos (slides 2, 5 e 22).

```text
upon event <Evento | att1, att2 ...> do
    faça alguma coisa;
    trigger <Evento' | att'1, att'2 ...>;
```

- `upon` trata o evento, `trigger` gera o evento. Eventos são a única forma de interação.
- Eventos de request fluem para baixo; eventos de indication fluem para cima (slide 5).
- Exemplo do slide 5: M1 usa request/indication do nível de baixo (send/deliver); M2 traduz para invoke/receive na interface de M3. O fluxo é o mesmo, muda o vocabulário da camada.

### Como ler uma especificação

Toda especificação tem três blocos (o exemplo mais limpo é o slide 11):

1. Module: nome da abstração e nome local da instância, por exemplo `FairLossPointToPointLinks, instância fll`.
2. Events: um request e um indication, com atributos: `Request: [ fll, Send | q, m ]` solicita envio de m para q; `Indication: [ fll, Deliver | p, m ]` entrega m enviada por p.
3. Properties: rótulos (`FLL1`, `PL2`, ...) escritos como implicações sobre eventos de processos diferentes.

Notação usada nos slides: `[ modulo, Evento | atributos ]`, `<Modulo, Evento | atributos>` ou `(modulo, Evento | atributos)`, com o mesmo conteúdo nos três formatos (slides 11, 14, 73 e 101). Instâncias em minúsculas (`fll`, `sl`, `pl`, `lpl`, `beb`, `rb`, `urb`, `frb`, `crb`, `tob`, `utob`, `dmx`). Mensagens podem ser tuplas: `[ reqEntry, id, reqTs ]`, `[ respOk ]`, `[ DATA, self, m, lsn ]` (slides 66, 106 e 115). `self`, `id` e `#processes` são o processo local, seu identificador e o número de processos (slide 118). Conjuntos e atualizações: `enviadas := enviadas U {(q,m)}`, `∅`; vetores: `next := [1]^N`, abreviado `[x]^N` (slides 66 e 71). `m.dst`, `Dest(m)` e `sender(m)` aparecem no multicast (slides 84 e 89). Funções auxiliares usam `function nome(args) : return ...` (slide 115).

Para ler uma propriedade, responda quatro perguntas: qual é a interface; quais são as suposições (modelo de falha, canais, detectores); quais eventos de quais processos ela relaciona; se ela é de segurança ou de vivacidade.

### Segurança e vivacidade

- Safety: manter o estado correto, nada de ruim acontece; em geral vale em todo prefixo de execução (slide 6).
- Liveness: progresso, algo bom eventualmente acontece (slide 6).
- As propriedades relacionam eventos locais, nas interfaces dos módulos correspondentes, de processos diferentes (slide 6). A especificação fala de eventos globais; cada instância atua sobre dados locais, e a composição tem que satisfazer a propriedade global (slide 12).
- Exemplos: FLL1, BEB1 e RB4 são vivacidade; FLL2, FLL3, BEB2 e BEB3 são segurança (slides 11 e 39).

### Composição

- Um módulo implementa a especificação A usando as propriedades de B (slides 22 a 25): pl sobre sl sobre fll é a cadeia canônica do curso.
- A hierarquia de suposições é explícita: o nível de baixo não pode supor as propriedades do nível de cima.

### Modelos de falha

Taxonomia (slide 41): crash, crash with recovery, omission, eavesdropping, arbitrary (bizantina). Modelo de sistema = modelo de processos + canais + possivelmente detector de defeitos (slide 42):

- fail-stop: processos determinísticos, crash sem recuperação, canais perfeitos, detector perfeito.
- fail-noisy: igual, com detector eventualmente perfeito (pode errar por um tempo).
- fail-silent: igual, sem detector.
- fail-recovery: crash e recuperação, amnésia; links stubborn e eventual leader election.
- fail-arbitrary: falhas bizantinas.
- randomized: passos não determinísticos conforme probabilidades; ortogonal aos demais.

## Especificações e propriedades

### Links ponto a ponto

Todos compartilham o mesmo par de eventos, mudando nome da instância e propriedades: `Request: [ x, Send | q, m ]` e `Indication: [ x, Deliver | p, m ]` (slides 11, 14 e 21).

Fair-loss (`fll`, slide 11):

- FLL1 (perda justa): se um processo p envia m infinitas vezes para um processo q, então q entrega m um número infinito de vezes.
- FLL2 (duplicação finita): se m é enviada um número finito de vezes, então m não pode ser entregue infinitas vezes.
- FLL3 (não criação): uma mensagem não é entregue se não tiver sido enviada.

O livro precisa a versão do slide: FLL1 e FLL2 exigem processos corretos; FLL3 vale sempre (slide 23).

Stubborn (`sl`, slide 21):

- SL1 (entrega repetida): se um processo correto p envia m uma vez para um processo correto q, então q entrega m um número infinito de vezes.
- SL2 (não criação): se q entrega m com remetente p, então m foi previamente enviada a q por p.

Perfect (`pl`, slides 14, 19 e 28), também chamado reliable link:

- PL1 (entrega confiável): se um processo correto p envia m para um processo correto q, então q entrega m em algum momento.
- PL2 (sem duplicação): nenhuma mensagem é entregue mais de uma vez.
- PL3 (sem criação): se um processo entrega m com remetente p, então p enviou m.

Logged perfect (`lpl`, slides 30 e 31), para crash-recovery: `Indication: [ lpl, Deliver | delivered ]` notifica a camada de cima de atualizações do conjunto `delivered` em memória estável; no evento `[ lpl, Recovery ]` o conjunto é relido e entregue.

- LPL1 (entrega confiável): se um processo que nunca crasha envia m para um processo correto q, então q log-delivers m em algum momento. Ser correto não basta para o remetente.
- LPL2 (sem duplicação) e LPL3 (sem criação): iguais às de pl.

Autenticado (slide 30, livro 2.4.6): com processos bizantinos, fair-loss e stubborn não garantem no creation, porque um bizantino insere mensagens alegando qualquer remetente. `AuthenticatedPerfectLinks` tem a mesma interface, mantém reliable delivery e no duplication e troca no creation por authenticity, que impede forja entre processos corretos.

### Difusão

Best-effort (`beb`, slide 39): `Request: [ beb, Broadcast | m ]`, `Indication: [ beb, Deliver | p, m ]`.

- BEB1 (validity): se um processo correto difunde m, todo processo correto eventualmente entrega m.
- BEB2 (no duplication): nenhuma mensagem é entregue mais de uma vez.
- BEB3 (no creation): se um processo entrega m com remetente s, então s difundiu m antes.

A confiabilidade fica só no remetente; se ele falha, alguns entregam e outros não (slide 50). A difusão é endereçada a todos, incluindo o próprio remetente.

Reliable (`rb`, slide 50): RB1 a RB3 iguais a BEB1 a BEB3, com RB1 valendo para o remetente, mais:

- RB4 (agreement): se m é entregue por algum processo correto, então m é eventualmente entregue por todo processo correto.

Se o remetente falha antes de transmitir, ninguém entrega (livro 3.3.1).

Uniform reliable (`urb`, slide 61): URB1 a URB3 iguais a RB1 a RB3, mais:

- URB4 (uniform agreement): se m é entregue por algum processo, correto ou falho, então m é eventualmente entregue por todo processo correto.

Lazy e Eager Reliable Broadcast não dão agreement uniforme; All-Ack Uniform Reliable Broadcast dá, no modelo fail-stop (slide 61).

FIFO (`frb`, slide 66): FRB1 a FRB4 iguais a RB1 a RB4, mais:

- FRB5 (FIFO delivery): se um processo difunde m1 antes de difundir m2, nenhum processo correto entrega m2 antes de ter entregado m1.

Causal (`crb`, slide 70): CRB1 a CRB4 iguais a RB1 a RB4, mais:

- CRB5 (causal delivery): se `m1 -> m2`, nenhum processo entrega m2 antes de ter entregado m1.

A relação `m1 -> m2` (slide 69) vale se: p difunde m1 antes de difundir m2; ou p entrega m1 e depois difunde m2; ou existe m' com `m1 -> m'` e `m' -> m2`. Não pode haver buraco no passado causal. Causal implica FIFO, porque o primeiro caso é a ordem FIFO por remetente. Existe a variante uniforme `curb` (CURB1 a CURB4 iguais a URB, CURB5 igual a CRB5).

Total order (`tob`, slide 73):

- TOB1 (validity): se um processo correto p difunde m, então p eventualmente entrega m.
- TOB2 (no duplication) e TOB3 (no creation): iguais às de BEB.
- TOB4 (agreement): se m é entregue por algum processo correto, então m é eventualmente entregue por todo processo correto.
- TOB5 (total order): se p e q, corretos, entregam m1 e m2 e p entrega m1 antes de m2, então q entrega m1 antes de m2.

Uniforme (`utob`, slide 74): UTOB1 a UTOB3 iguais a TOB1 a TOB3; UTOB4 (uniform agreement) cobre qualquer processo que entrega; UTOB5 (uniform total order) vale para quaisquer dois processos, corretos ou falhos. Ordem total equivale à propriedade de prefixo: para quaisquer p e q, hist(p) é prefixo de hist(q) ou hist(q) é prefixo de hist(p) (slide 82).

### Multicast atômico

Multicast generaliza broadcast: mensagens diferentes podem ter destinatários diferentes, com sobreposições (slide 83). Propriedades de ordem (slides 84 a 87):

- local total order: se `Dest(m) = Dest(m')` e p e q corretos entregam as duas, então p entrega m antes de m' se e somente se q entrega m antes de m'.
- pairwise total order: se p e q corretos entregam m e m', então p entrega m antes de m' se e somente se q entrega m antes de m'.
- global total order: a relação `<` é acíclica, onde `m < m'` se e somente se algum processo correto entrega m e m' nessa ordem.
- strong minimality (genuinidade): a execução para m envolve apenas `sender(m)` e os processos de `Dest(m)`. É forte demais, porque proíbe processos auxiliares de ordenação, como em árvores de disseminação.

Skeen (slide 89): validity (algum processo correto em `m.dst` entrega), agreement (todos os corretos em `m.dst` eventualmente entregam), integrity (no máximo uma entrega, só se `p ∈ m.dst` e m foi multicastada antes) e global total order (a relação `≺` "algum processo entrega m antes de m'" é acíclica).

### Exclusão mútua distribuída

Módulo `DistributedMutualExclusion, instância dmx` (slide 101):

```text
Request:     [ dmx, Entry | r ]   solicita acesso ao recurso r
Request:     [ dmx, Exit | r ]    avisa o fim do acesso a r
Indication:  [ dmx, resp | r ]    permite o acesso
```

- DMX1 (não-postergação e não bloqueio): se um processo solicita Entry, decorrido um tempo ele entregará resp.
- DMX2 (mutex): se p entregou resp, nenhum outro processo entrega resp antes que p sinalize Exit.

O módulo usuário segue o protocolo Entry, espera resp, Exit. O Ricart-Agrawala supõe links perfeitos ponto a ponto e processos que não falham (slide 99).

## Algoritmos (pseudocódigo fiel aos slides + explicação passo a passo)

### PL sobre FLL com retransmissão e deduplicação (slide 18)

```text
enviadas:  conjunto de mensagens enviadas
entregues: conjunto de mensagens entregues
DeltaT:    tempo para repetir mensagens

upon event [ pl, Init ] do
    entregues := {} ; enviadas := {}
    DeltaT := tempo para repetir mensagens
upon event [ pl, Send | q, m ] do
    trigger [ fll, Send | q, m ]
    enviadas := enviadas U {(q, m)}
upon event [ fll, Deliver | p, m ] do
    se m não pertence a entregues então
        entregues := entregues U {m}
        trigger [ pl, Deliver | p, m ]
upon event [ Timeout ] do
    para todo (q, m) pertencente a enviadas
        trigger [ fll, Send | q, m ]
    reinicia timer para gerar Timeout em DeltaT
```

1. Na inicialização, zera `enviadas` e `entregues` e arma o timer local com período DeltaT.
2. Em `pl, Send`, repassa a mensagem para a camada fair-loss e guarda `(q, m)` em `enviadas`.
3. Em `fll, Deliver`, testa se a mensagem é nova; se for, registra em `entregues` e entrega para cima.
4. A cada Timeout, reenvia pela fair-loss tudo que está em `enviadas` e rearma o timer. O envio passa a ser infinito.
5. FLL1 então garante entrega infinita no destinatário correto; a deduplicação dá PL2; a camada de baixo preserva o remetente, dando PL3. A composição dá PL1.
6. O livro separa o mesmo mecanismo em duas camadas, `sl` sobre `fll` e `pl` sobre `sl`; o slide 18 mostra a versão achatada.

### Retransmit Forever: stubborn links sobre fair-loss (slides 22 a 24)

```text
Implements: StubbornPointToPointLinks, instância sl.
Uses:       FairLossPointToPointLinks, instância fll.

upon event <sl, Init> do
    sent := ∅
    starttimer(∆)
upon event <Timeout> do
    forall (q, m) ∈ sent do
        trigger <fll, Send | q, m>
    starttimer(∆)
upon event <sl, Send | q, m> do
    trigger <fll, Send | q, m>
    sent := sent ∪ {(q, m)}
upon event <fll, Deliver | p, m> do
    trigger <sl, Deliver | p, m>
```

1. `sl, Init` zera `sent` e arma o timer com atraso ∆.
2. `sl, Send` envia uma vez pela fair-loss e registra o par `(q, m)` em `sent`.
3. A cada Timeout, reenvia tudo que está em `sent` e rearma o timer.
4. `fll, Deliver` repassa a mensagem para cima sem tratamento: o link stubborn entrega repetidas vezes de propósito.
5. Correção: a propriedade fair-loss garante que, se o destinatário é correto, cada mensagem sl-sent por um processo correto é entregue infinitas vezes, porque o remetente reenvia enquanto executa. No creation é preservada pela camada de baixo.
6. O timer é puramente local, implementável com um contador, sem sincronização global (slide 24). Ack para parar de reenviar é possível, mas tem que ficar fora do módulo: a noção de "já consumida" não faz parte da especificação do link stubborn (slide 22).

### Eliminate Duplicates: perfect links sobre stubborn (slides 25 a 27)

```text
Implements: PerfectPointToPointLinks, instância pl.
Uses:       StubbornPointToPointLinks, instância sl.

upon event <pl, Init> do
    delivered := ∅
upon event <pl, Send | q, m> do
    trigger <sl, Send | q, m>
upon event <sl, Deliver | p, m> do
    if m ∉ delivered then
        delivered := delivered ∪ {m}
        trigger <pl, Deliver | p, m>
```

1. `pl, Send` delega para o link stubborn, que já retransmite.
2. Cada mensagem que chega do nível de baixo é testada contra o conjunto `delivered`.
3. Só mensagens novas sobem com `pl, Deliver`.
4. PL1 vem de SL1, PL2 vem do teste `m ∉ delivered`, PL3 vem de sl.
5. Desempenho: `delivered` cresce sem limite. Ack periódico não resolve sozinho, porque mensagens antigas ainda podem estar em trânsito e chegar depois do ack, violando no creation; timestamps permitem reconhecer mensagens velhas (slide 26).

### Log Delivered: logged perfect links (slide 31)

```text
Implements: LoggedPerfectPointToPointLinks, instância lpl.
Uses:       StubbornPointToPointLinks, instância sl.

upon event <lpl, Init> do
    delivered := ∅ ; store(delivered)
upon event <lpl, Recovery> do
    retrieve(delivered)
    trigger <lpl, Deliver | delivered>
upon event <lpl, Send | q, m> do
    trigger <sl, Send | q, m>
upon event <sl, Deliver | p, m> do
    if not exists (p', m') ∈ delivered such that m' = m then
        delivered := delivered ∪ {(p, m)}
        store(delivered)
        trigger <lpl, Deliver | delivered>
```

1. O conjunto de entregues fica em memória estável, não em memória volátil.
2. Em `Recovery`, o processo relê o conjunto e notifica a camada de cima.
3. A deduplicação consulta o conjunto persistido, então sobrevive a crash.
4. LPL1 exige remetente que nunca crasha, porque do lado do remetente o mecanismo continua sendo o link stubborn, que depende de o processo estar executando. Cada mensagem nova custa uma operação de log (slide 30).

### Broadcast com número de sequência: FIFO sobre reliable broadcast (slide 66)

```text
Implements: FIFOReliableBroadcast, instância frb.
Uses:       ReliableBroadcast, instância rb.

upon event <frb, Init> do
    lsn := 0 ; pending := ∅ ; next := [1]^N
upon event <frb, Broadcast | m> do
    lsn := lsn + 1
    trigger <rb, Broadcast | [DATA, self, m, lsn]>
upon event <rb, Deliver | p, [DATA, s, m, sn]> do
    pending := pending ∪ {(s, m, sn)}
    while exists (s, m', sn') ∈ pending such that sn' = next[s] do
        next[s] := next[s] + 1
        pending := pending \ {(s, m', sn')}
        trigger <frb, Deliver | s, m'>
```

1. Cada processo mantém um `lsn` local, incrementado a cada difusão, e envia `[DATA, self, m, lsn]` ao reliable broadcast.
2. O vetor `next` guarda, por remetente, o próximo número esperado.
3. Mensagens recebidas ficam em `pending` até que o número esperado daquele remetente chegue.
4. O laço entrega em ordem todas as mensagens que se tornam elegíveis, inclusive as que já estavam em `pending`.
5. FRB1 a FRB4 vêm do reliable broadcast; FRB5 vem da numeração por remetente e do buffer. O algoritmo não adiciona mensagens ao rb (slide 66).

### Ordem causal e ordem total: noções dos slides 69 a 77

- Ordem causal: cada processo mantém um relógio vetorial V, incrementado a cada difusão; a mensagem carrega o vetor do remetente (slide 71 mostra `[0,0,0,0]`, `[1,0,0,0]`, `[1,1,0,0]`). A entrega de m espera que todas as mensagens que a precedem causalmente já tenham sido entregues. A versão waiting segura a mensagem e limita o tamanho; a versão no-waiting evita a espera com mensagens maiores (slide 71). A ordem causal implica FIFO.
- Ordem total sobre consenso: a pilha do slide 77 mostra TO-broadcast sobre consenso e reliable broadcast, sobre best-effort broadcast, sobre perfect point-to-point links, com failure detector alimentando o consenso. Cada rodada do TO-broadcast é uma instância de consenso (slide 75): o consenso decide o próximo valor e as rodadas definem a ordem; o reliable broadcast garante que nada se perca.

### Algoritmo de Skeen (slide 90)

```text
Algoritmo no processo Px:
    clock ← 0 ; local[] ← ∅ ; final[] ← ∅ ; del ← ∅

multicast(m):
    send (START, m) to m.dst
when receive (START, m):
    clock ← clock + 1
    local[m] ← (clock, Px)
    send (LOCAL-TS, m, local[m]) to m.dst
when receive (LOCAL-TS, m, ts) from all partitions in m.dst:
    final[m] ← maximum ts received for m
    clock ← max(clock, final[m])
    tryDeliver()
tryDeliver():
    for each m ∈ final \ del in final[m] order:
        if ∀ m' ∈ local \ del :
           (m' ∈ final ∧ final[m] < final[m']) ∨
           (final[m] < local[m'])
        then del ← del ∪ {m} ; deliver(m)
```

1. O remetente envia `(START, m)` a todos em `m.dst`; cada destinatário incrementa o relógio e propõe um timestamp único `(clock, Px)`.
2. Todos os destinatários trocam seus timestamps locais; o timestamp final é o máximo recebido, com desempate pelo identificador, e o relógio é ajustado com `clock ← max(clock, final[m])`.
3. Um processo entrega m quando nenhuma mensagem local ainda não entregue pode vir a ter timestamp menor que o de m.
4. Como todos decidem o mesmo máximo, a ordem de entrega é a mesma em todos, o que dá a ordem total global (slide 89).

### Ricart-Agrawala: exclusão mútua distribuída (slides 115 a 118)

```text
Vars: processes, waiting, st: [noMX, wantMX, inMX], lcl, reqTs, nbrResps
function after([ts1,id1], [ts2,id2]) :
    return (ts1 > ts2) OR (ts1 == ts2 AND id1 > id2)

upon event [ pl, Init ] do
    st := noMX ; lcl := 0 ; reqTs := 0 ; nbrResps := 0 ; waiting := {}
upon event [ dmx, Entry ] do
    lcl++ ; reqTs := lcl ; nbrResps := 0
    forall processes q != p
        trigger [ pl, Send | q, [ reqEntry, id, reqTs ] ]
    st := wantMX
upon event [ dmx, Exit ] do
    forall q em waiting
        trigger [ pl, Send | q, [ respOk ] ]
    st := noMX ; waiting := {}
upon event [ pl, Deliver | q, [ reqEntry, rid, rts ] ] do
    if (st == noMX) OR
       (st == wantMX AND after([reqTs, id], [rts, rid]))
    then trigger [ pl, Send | q, [ respOk ] ]
    else waiting := waiting ∪ {q}
    lcl := max(lcl, rts)
upon event [ pl, Deliver | q, [ respOk ] ] do
    nbrResps++
    if nbrResps == #processes - 1
    then trigger [ dmx, Deliver | resp ]
    st := inMX
```

1. Ao receber `Entry`, o processo incrementa o relógio, guarda o timestamp e manda `[reqEntry, id, reqTs]` a todos os outros, entrando em wantMX.
2. Ao receber pedido de outro processo, responde `respOk` se está fora da seção crítica (noMX), ou se está querendo entrar mas o pedido recebido é posterior ao seu. Caso contrário, o pedido vai para `waiting`.
3. A prioridade é a ordem lexicográfica `(timestamp, id)`, o que desempata pedidos com o mesmo timestamp. Sem isso, dois processos poderiam decidir de forma diferente quem tem o direito (slides 110 e 111).
4. Cada `respOk` incrementa `nbrResps`; ao atingir `#processes - 1`, o processo entrega `resp` e entra em inMX.
5. Ao receber `Exit`, responde a todos em `waiting`, volta a noMX e limpa o conjunto. O relógio local é atualizado com `lcl := max(lcl, rts)`.
6. O algoritmo exige links perfeitos e processos que não falham: quem morre depois de pedir e não responde bloqueia os demais. O custo é 2(N-1) mensagens por entrada na seção crítica (slide 104).

## Intuição e por quês

- A especificação fala de eventos globais, mas cada instância só vê dados locais. O trabalho do algoritmo é fazer a composição local satisfazer a propriedade global (slide 12). Isso justifica separar interface, propriedade e algoritmo.
- Fair-loss é a hipótese mais fraca usada no curso: a rede pode perder mensagens, mas não todas para sempre. Retransmitir transforma "talvez" em "eventualmente" (slides 11 e 24).
- Stubborn entrega infinitas vezes porque essa é a forma mais simples de não depender de ack. Quem não quer duplicatas deduplica por cima, no link perfect. A separação permite reusar a retransmissão sem reimplementá-la.
- No creation ancora a mensagem ao remetente. Sem ela, um bizantino inventa mensagens em nome de outro, e é por isso que existe authenticated perfect links (slides 30 e 31).
- Ordem causal é o que se espera de um chat (resposta não aparece antes da pergunta). Ordem total é o que se espera de um log replicado (todos veem a mesma sequência).
- Agreement uniforme protege quem usa a abstração: se um processo entrega e crasha, o cliente dele já viu a mensagem. Sem uniformidade, os demais podem nunca ver.
- Multicast com grupos sobrepostos precisa de ordem global acíclica, mais fraca que ordem total única, para que dois grupos não vejam ordens contraditórias (slide 86).
- O round do TO-broadcast é uma instância de consenso: ordem total e acordo sobre um valor são o mesmo problema visto de dois ângulos (slides 75 a 77).

## Exemplos reais

- TCP: entrega confiável e em ordem por conexão sobre IP, que se comporta como fair-loss (perde, reordena e duplica). Retransmissão por timeout com ACKs e números de sequência reconhecem duplicatas, como Retransmit Forever mais Eliminate Duplicates, mas amarrado a uma conexão: se ela cai, não há entrega. O checksum detecta corrupção e não autentica, então exatamente uma vez ainda exige idempotência da aplicação.
- QUIC: confiabilidade e ordenação por stream sobre UDP, com retransmissão dentro do protocolo. Serve para ver que confiabilidade pode ser construída sobre transporte não confiável sem mudar a rede.
- MQTT: QoS 0 é at-most-once; QoS 1 é at-least-once, com PUBACK e possibilidade de duplicata; QoS 2 é exactly-once, com PUBLISH, PUBREC, PUBREL, PUBCOMP e descarte de duplicatas pelo broker. QoS 1 é retransmissão sem deduplicação; QoS 2 é retransmissão com deduplicação.
- RabbitMQ e AMQP: publisher confirms confirmam a chegada ao broker; consumer acks confirmam o consumo e a mensagem pode ser reentregue se o consumidor morre antes de confirmar. O resultado é at-least-once, e deduplicar é trabalho do consumidor.
- Kafka: o produtor idempotente usa producer id mais número de sequência por partição, e o broker descarta retries já vistos, a ideia de Eliminate Duplicates no servidor. `acks=all` com `min.insync.replicas` dá durabilidade de quórum. A ordem é total dentro de uma partição, não entre partições. Transações dão exactly-once entre tópicos. O metadata usa Raft desde o KRaft, a ligação direta com consenso.
- ZooKeeper: Zab é um atomic broadcast, todas as escritas recebem um zxid e são entregues na mesma ordem, o TOB na prática. O lock distribuído documentado usa znodes sequenciais efêmeros, e o dono é quem tem o menor número, o mesmo princípio de prioridade do Ricart-Agrawala.
- etcd e Consul: usam Raft, replicando um log com ordem total definida por consenso. O lock do etcd é construído sobre lease, então o DiMex aparece como cliente de uma abstração de ordem total.
- AWS SQS FIFO: entrega at-least-once por padrão e exatamente uma vez dentro da janela de deduplicação de 5 minutos, via deduplication id; message group id dá ordem por grupo.
- Redis Pub/Sub: at-most-once, sem persistência. Exemplo de difusão best-effort crua, sem as garantias de BEB1 quando o assinante está desconectado.
- gRPC: cada stream HTTP/2 tem ordem FIFO, mas retries opcionais podem duplicar efeitos colaterais; exactly-once na prática exige idempotência do servidor.
- IP multicast: best-effort, sem garantia de entrega nem de ordem. Pub/sub com multicast em nível de aplicação precisa das abstrações deste módulo para ganhar confiabilidade e ordem.

## Conexões com outros módulos

- Módulo 01 (fundamentos): este módulo formaliza o modelo de processos, canais e falhas. Os modelos fail-stop, fail-noisy, fail-silent, fail-recovery e fail-arbitrary do slide 42 são o vocabulário do curso.
- Módulos 03 e 04 (relógios): os timestamps de Ricart-Agrawala e os relógios vetoriais da ordem causal (slide 71) dão prioridade e dependência.
- Módulo 05 (estados globais): propriedades de segurança são afirmações sobre prefixos de execução; cortes consistentes ajudam a provar agreement e ordem.
- Módulos 06 a 08 (sincronia, FLP, detectores): timers locais (slide 24) e o failure detector da pilha do slide 77 são o que faz o TO-broadcast terminar em modelos com falha.
- Módulo 09 (modelo de sistema): trocar crash-stop por crash-recovery troca pl por logged perfect links.
- Módulo 10 (broadcast): as especificações BEB, RB, URB, FIFO, causal e total são expandidas lá com algoritmos epidêmicos, bizantinos e multicast.
- Módulos 11 a 13 (consenso, Paxos e Raft, variações): a equivalência entre TO-broadcast e consenso é a ponte; cada rodada é uma instância de consenso.
- Módulo 14 (PBFT): links autenticados e broadcast bizantino continuam os limites de no creation vistos no slide 30.
- Módulo 15 (exercícios): as listas de broadcast usam exatamente estas especificações e algoritmos.

## Pegadinhas e erros comuns

- FLL1 não promete entregar uma mensagem enviada uma vez; só promete entrega infinita com envio infinito e processos corretos.
- FLL2 fala de envios finitos gerando entregas finitas. O slide 11 diz "enviada ... para p", mas o destinatário da propriedade é q; o livro usa q.
- O slide 21 escreve SL1 sem "correto"; a especificação do livro exige remetente e destinatário corretos.
- No creation não se fabrica com deduplicação: ela é herdada da camada de baixo ou trocada por authenticity no caso bizantino.
- "Deliver" não é "receive". O livro usa receive para o nível de baixo e deliver para a abstração (slide 5 usa invoke/receive para M2).
- O slide 18 diz "PL sobre FLL", mas o algoritmo inclui retransmissão e deduplicação; o livro separa em sl sobre fll mais pl sobre sl.
- Stubborn entrega infinitas vezes por definição; integrar um ack ao módulo faz a implementação deixar de ser um link stubborn.
- Em logged perfect links, a entrega confiável exige remetente que nunca crasha; ser correto não basta.
- RB4 (agreement) e URB4 (uniform agreement) são diferentes: a versão uniforme cobre processos falhos que já entregaram.
- Ordem total não implica FIFO nem causal, e FIFO não implica ordem total. Ordem causal implica FIFO (slides 66, 70 e 73).
- Validity de BEB e RB é sobre o remetente entregar; validity de Skeen é mais fraca, algum processo correto em `m.dst` entrega (slide 89).
- Strong minimality é forte demais para algoritmos reais com processos auxiliares (slide 87).
- Em Ricart-Agrawala, inverter o teste de `after` quebra o mutex, e a falha de um processo que não responde bloqueia todos (slides 115 a 118).
- DMX1 e DMX2 só valem para o protocolo de uso Entry, resp, Exit (slide 101).
- Kafka tem ordem total por partição, não global. ZooKeeper ordena todas as escritas em uma sequência única.

## Resumo de bolso

- Módulo = interface (request e indication) mais propriedades (segurança e vivacidade), implementado por um algoritmo que usa outros módulos.
- `upon` trata eventos, `trigger` gera eventos. Request desce, indication sobe.
- Segurança: nada de ruim acontece. Vivacidade: algo bom eventualmente acontece.
- Cada instância é local; a especificação relaciona eventos globais de processos diferentes.
- fll: perda justa, duplicação finita, não criação. É a base de tudo.
- sl: entrega repetida mais não criação, construída sobre fll com retransmissão eterna.
- pl: entrega confiável, sem duplicação, sem criação, construída sobre sl eliminando duplicatas.
- lpl: como pl, com estado em memória estável e entrega do conjunto no recovery; exige remetente que nunca crasha.
- Authenticated perfect links: no lugar de no creation, autenticidade; usada com falhas bizantinas.
- BEB: validade do remetente, sem duplicação, sem criação. RB acrescenta agreement. URB exige agreement uniforme.
- FIFO: ordem por remetente. Causal: respeito ao happened-before, implica FIFO. Total: mesma ordem para todos, equivalente a prefixos consistentes.
- TO-broadcast: consenso por rodada mais reliable broadcast sobre best-effort sobre links perfeitos, com failure detector.
- Multicast: destinatários variam; ordem local, pairwise e global acíclica; Skeen usa timestamps locais e máximo como timestamp final.
- DiMex: Entry, resp, Exit; sem postergação, sem bloqueio e mutex; Ricart-Agrawala usa timestamp mais id e 2(N-1) mensagens, sem tolerar falhas.
- Sistemas reais: TCP e QUIC (retransmissão e ordem), MQTT QoS 1 e 2 (at-least-once e exactly-once), Kafka (dedup e ordem por partição), ZooKeeper (atomic broadcast e lock), etcd e Consul (Raft), SQS FIFO (dedup por id).

## Perguntas de autoavaliação

1. O que define um módulo em uma especificação?
   Interface de eventos (request e indication), propriedades e nome de instância; o algoritmo pode usar outros módulos.
2. Qual a diferença entre segurança e vivacidade?
   Segurança diz que nada de ruim acontece e vale em todo prefixo; vivacidade diz que algo bom eventualmente acontece e depende do progresso.
3. O que FLL1 garante e o que ela não garante?
   Garante entrega infinita se o envio for infinito e os processos corretos; não garante que um envio único chegue.
4. Por que Retransmit Forever implementa SL1?
   Porque reenvia indefinidamente tudo que está em `sent`; com fair-loss, envio infinito implica entrega infinita no destinatário correto.
5. Por que a deduplicação fica no link perfect e não no stubborn?
   Porque duplicatas não fazem parte do problema do stubborn; a separação deixa a retransmissão reutilizável e a deduplicação onde é necessária.
6. Por que um ack não pode ser embutido no link stubborn?
   Porque a noção de mensagem já consumida não faz parte da abstração; parar as retransmissões violaria SL1.
7. O que muda em logged perfect links?
   O conjunto de entregues fica em memória estável e é exposto à camada de cima no recovery; LPL1 passa a exigir remetente que nunca crasha.
8. Qual a diferença entre RB4 e URB4?
   RB4 vale a partir de processos corretos que entregam; URB4 vale a partir de qualquer processo que entrega, inclusive um que falha depois.
9. Quando best-effort broadcast entrega para alguns e não para outros?
   Quando o remetente falha depois de enviar para parte dos processos; BEB1 só cobre remetente correto.
10. Por que ordem causal implica FIFO?
    Porque "p difunde m1 antes de m2" é o primeiro caso da relação causal.
11. O que significa ordem total equivalente à propriedade de prefixo?
    Que para dois processos quaisquer o histórico de entregas de um é prefixo do do outro; todos veem a mesma sequência, possivelmente com atrasos.
12. Como TO-broadcast se relaciona com consenso?
    Cada rodada do TO-broadcast é uma instância de consenso; as decisões das rodadas definem a ordem total.
13. Qual a diferença entre pairwise total order e global total order?
    Pairwise compara dois processos que entregam as mesmas mensagens; global define a relação `<` sobre todas as mensagens entregues e exige que seja acíclica.
14. Por que strong minimality é considerada forte demais?
    Porque proíbe qualquer processo externo ao grupo, inviabilizando algoritmos práticos com processos auxiliares de ordenação.
15. Como o timestamp final de uma mensagem é decidido no Skeen?
    Como o máximo dos timestamps locais propostos pelos destinatários, com desempate pelo identificador; todos decidem o mesmo valor.
16. No Ricart-Agrawala, quando um processo posterga a resposta?
    Quando está na seção crítica, ou quando quer entrar e seu pedido tem prioridade maior que o pedido recebido.
17. Qual a suposição de falha do Ricart-Agrawala e sua consequência?
    Links perfeitos e processos que não falham; um processo que morre sem responder bloqueia todos os outros.
18. Por que Kafka não oferece ordem total global?
    Porque a ordem é garantida por partição, não entre partições; ZooKeeper e protocolos equivalentes ordenam todas as escritas em uma sequência única.
