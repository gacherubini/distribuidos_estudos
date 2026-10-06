# Módulo 13 - Variações de consenso

Fonte e convenções: deck 11 do curso (Abstrações para Programação de Sistemas Distribuídos Confiáveis: variantes do consenso, Fernando Dotti, PUCRS, material baseado no livro de Cachin, Guerraoui e Rodrigues). O deck tem 61 páginas. As citações (slide N) apontam para páginas desse PDF, cujo texto extraído está em texto/11-AbstracoesProgSD-Consenso-Variacoes.txt. Várias figuras do deck passaram por OCR e perderam símbolos; as reconstruções estão indicadas na seção de algoritmos.

## O que este módulo cobre

O deck mostra variações do consenso construídas a partir de consenso e de difusão confiável, com foco no modelo fail-stop (slide 3). A lista de tópicos do slide 3 é: total order broadcast, terminating reliable broadcast, fast consensus, atomic commit não bloqueante, group membership e view synchrony. O slide 3 também registra que formulações para falhas arbitrárias existem e que consenso em alguns modelos de sistema ainda é tema de pesquisa.

Aplicações citadas no slide 2: tolerância a falhas, serviços replicados, bases de dados distribuídas e outras.

O deck não desenvolve k-consenso, aprovação nem detector de líder eventual. O escopo aqui é a lista do slide 3, mais a distinção regular versus uniforme que aparece nos módulos de total order broadcast (slides 7 e 8) e nas construções uniformes de TRB, NBAC e GM.

O fio condutor é sempre o mesmo: definir um módulo por eventos e propriedades, mostrar o problema prático que ele resolve e implementá-lo com consenso (uniforme quando necessário) mais difusão confiável, best-effort broadcast ou detector perfeito de falhas.

## Conceitos e definições

### Difusão e entrega como eventos de um módulo

Um módulo é definido por eventos. O padrão do livro, visível no slide 7, é: `Request: (tob, Broadcast | m)` e `Indication: (tob, Deliver | p, m)`. Broadcast é a chamada da camada de cima; deliver é a notificação da camada de baixo. As propriedades falam em termos de processos corretos e do que acontece com as entregas. O nome do módulo é `TotalOrderBroadcast`, instanciado como `tob`.

### R-broadcast e TO-broadcast (slide 5)

R-broadcast: os processos acordam no conjunto de mensagens entregues, sem ordem. TO-broadcast: os processos acordam na mesma sequência de entrada de mensagens, ou seja, na mesma ordem. TO-broadcast também é chamado de atomic broadcast. A entrega ocorre como uma ação indivisível: a mensagem é entregue para todos ou para nenhum processo e, se entregue, toda outra mensagem fica ordenada antes ou depois dela.

### Máquina de estados replicada (slide 6)

Réplica de máquina de estados (RME, replicação de máquina de estados no slide): mesmo estado inicial, mesma sequência de inputs e comportamento determinístico. Por indução, as réplicas passam pela mesma sequência de estados. TO-broadcast é a peça que mantém a sequência de inputs idêntica entre as réplicas.

### Variantes regular e uniforme

As propriedades regulares falam apenas de processos corretos. As uniformes falam de qualquer processo, correto ou falho (slides 7 e 8). A diferença importa quando um processo entrega ou decide e depois falha: a camada de cima ou o ambiente externo pode ter observado aquilo. Uniform agreement e uniform total order fecham esse buraco.

### Indicação de falha Δ e terminating reliable broadcast (slides 15 a 19)

Cenário: um processo S é a fonte de mensagens para os demais e todos esperam uma mensagem dele. Se S falha, um processo que detectou a falha sem ter visto nenhuma mensagem não sabe se m foi difundida ou não, e é possível que alguns tenham entregue m e outros não (slides 15 e 16). A variante que resolve isso é o TRB: todo processo entrega a mensagem m de S ou uma indicação de falha Δ. Δ significa que a próxima mensagem nunca será entregue (slide 18). A versão uniforme do módulo é a `UniformTerminatingReliableBroadcast`, instância `utrb`, com remetente s (slide 19).

### Fast consensus (slides 25 a 28)

Objetivo: aumentar a vazão e diminuir a latência. Se todos os processos propõem o mesmo valor, a decisão sai imediatamente, em um passo (slide 25). O algoritmo supõe N > 3f (slide 26). Se a coincidência não acontece, cai no consenso uniforme.

### Transação e atomic commit (slides 33 a 36)

Transação é uma unidade de processamento com duas atomicidades (slide 33): atomicidade de concorrência, na qual transações concorrentes são serializáveis (o efeito do conjunto é o mesmo de alguma ordem serial), e atomicidade de falha, na qual a transação executa por completo e faz commit, ou não efetiva nenhuma modificação e faz abort. Em um sistema distribuído, os processos envolvidos podem ter visões diferentes (saldo insuficiente, conflito de concorrência, falha de infraestrutura que ameaça a durabilidade) e precisam acordar sobre commit ou abort (slides 34 e 35). Um Abort veta a transação (slide 35). O módulo `NonBlockingAtomicCommit`, instância `nbac`, recebe propostas COMMIT ou ABORT e decide o resultado.

### Visão, instalação e view change (slides 42 a 46)

Group membership (GM) tem dois papéis (slide 43): (1) prover informação consistente sobre quais processos falharam e quais estão corretos e (2) permitir mudanças dinâmicas no conjunto de processos. Até esse ponto do curso o conjunto Π de N processos era estático. O deck foca no papel 1; a literatura aborda o papel 2 (entrada e saída de processos por join e leave).

A abstração aqui discutida pode ser estendida para join e leave (slide 44). A mudança de composição acontece apenas por crash de processos. Uma visão é um par V = (id, M): id é o identificador único da visão e M é o conjunto de membros (slide 45). A visão inicial é V0 = (0, Π). Quando o GM gera a indicação de uma visão, o processo instala a visão passando por uma mudança de visão (view change). A abstração é monotônica: todos os processos corretos instalam múltiplas visões em uma sequência de identificadores crescentes (slide 46).

### Comunicação com sincronia de visão (slides 52 a 54)

View synchronous communication estende reliable broadcast e group membership: os eventos de broadcast, deliver e troca de visão andam no mesmo fluxo (slide 52). A propriedade especial é a view inclusion: toda mensagem deve ser entregue na mesma visão em que foi difundida. Na operação normal, cada mensagem leva o identificador da visão; na troca de visão, acontece um procedimento coletivo de limpeza (flush) descrito na seção de algoritmos.

## Especificações e propriedades

### Total order broadcast (slides 7 e 8)

Módulo regular, instância `tob`:

- TOB1 Validity: se um processo correto p difunde uma mensagem m, então p eventualmente entrega m.
- TOB2 No duplication: nenhuma mensagem é entregue mais de uma vez.
- TOB3 No creation: se um processo entrega uma mensagem m com remetente s, então m foi previamente difundida pelo processo s.
- TOB4 Agreement: se uma mensagem m é entregue por algum processo correto, então m é eventualmente entregue por todo processo correto.
- TOB5 Total order: se p e q são processos corretos que entregam m1 e m2, e p entrega m1 antes de m2, então q entrega m1 antes de m2.

Módulo uniforme, instância `utob`:

- UTOB1 a UTOB3: iguais a TOB1 a TOB3.
- UTOB4 Uniform agreement: se uma mensagem m é entregue por algum processo, correto ou falho, então m é eventualmente entregue por todo processo correto.
- UTOB5 Uniform total order: se p e q são quaisquer processos que entregam m1 e m2, corretos ou falhos, e p entrega m1 antes de m2, então q entrega m1 antes de m2.

### Terminating reliable broadcast uniforme (slide 19)

Módulo `UniformTerminatingReliableBroadcast`, instância `utrb`, com remetente s:

- UTRB1 Validity: se um processo correto p difunde uma mensagem m, então p eventualmente entrega m.
- UTRB2 Termination: nenhum processo entrega mais de uma mensagem.
- UTRB3 Integrity: se um processo correto entrega alguma mensagem m, então m foi previamente difundida pelo processo s ou m é igual a Δ.
- UTRB4 Uniform Agreement: se qualquer processo entrega uma mensagem m, então todo processo correto eventualmente entrega m.

Observação de nomenclatura: o slide 19 rotula com o nome Termination o texto "nenhum processo entrega mais de uma mensagem", que corresponde ao que o livro chama de entrega única. Na formulação do livro, Termination diz que todo processo correto eventualmente entrega exatamente uma mensagem, m ou Δ, e é essa a garantia que o algoritmo do slide 22 entrega, porque o detector perfeito sempre reporta o crash e destrava a proposta. Na prova, siga o número e o nome que o slide usa e saiba descrever as duas garantias: no máximo uma entrega e entrega eventual de m ou Δ.

### Nonblocking atomic commit (slide 36)

Módulo `NonBlockingAtomicCommit`, instância `nbac`:

- NBAC1 Termination: todo processo correto eventualmente decide algum valor.
- NBAC2 Abort-Validity: um processo só pode decidir ABORT se algum processo propôs ABORT ou se algum processo falhou.
- NBAC3 Commit-Validity: um processo só pode decidir COMMIT se nenhum processo propôs ABORT.
- NBAC4 Integrity: nenhum processo decide duas vezes.
- NBAC5 Uniform Agreement: dois processos não decidem diferente.

A diferença fundamental para o consenso clássico (slide 37): no consenso qualquer valor votado é válido para a decisão; no NBAC, um voto Abort obriga a transação inteira a abortar. É um consenso com veto.

### Group membership (slide 47)

Módulo `GroupMembership`, instância `gm`, com indicação `(gm, View | V)` instalando V = (id, M):

- GM1 Monotonicity: se p instala V = (id, M) e depois instala V' = (id', M'), então id < id' e M' é subconjunto de M.
- GM2 Uniform Agreement: se um processo instala V = (id, M) e outro instala alguma visão V' = (id, M'), então M = M'. Mesmo identificador implica mesma composição.
- GM3 Completeness: se um processo p falha, então eventualmente todo processo correto instala uma visão (id, M) tal que p não pertence a M.
- GM4 Accuracy: se algum processo instala uma visão (id, M) com q fora de M para algum processo q de Π, então q falhou.

### View synchronous communication (slide 53)

Módulo `ViewSynchronousCommunication`, instância `vs`, com eventos de broadcast, deliver, instalação de visão e os eventos de bloqueio:

- VS1 View Inclusion: se algum processo entrega uma mensagem m do processo p na visão V, então m foi difundida por p na visão V.
- VS2 a VS5: iguais a RB1 a RB4 do reliable broadcast regular (validade, sem duplicação, sem criação, acordo).
- VS6 a VS9: iguais a GM1 a GM4 do group membership.

Eventos de controle do slide 53: `(vs, Block)` é a indicação que pede para a camada de cima parar de difundir mensagens até a próxima visão; `(vs, BlockOk)` é o pedido da camada de cima confirmando que nenhuma mensagem nova será difundida até a próxima visão.

### Painel das variantes

| Variante | Problema | Construção | Slides |
| --- | --- | --- | --- |
| TO-broadcast | mesma ordem de entrega para todos | reliable broadcast mais uma instância de consenso por rodada | 5 a 12 |
| Terminating R-broadcast | entregar m ou Δ quando a fonte falha | best-effort broadcast mais consenso uniforme mais detector P | 15 a 22 |
| Fast consensus | decidir em um passo no caso em que todos propõem o mesmo | votos de N menos f mais consenso uniforme no caso ruim | 25 a 30 |
| Nonblocking atomic commit | commit ou abort atômico sem bloqueio | best-effort broadcast mais consenso uniforme mais detector P | 33 a 39 |
| Group membership | visão consistente de membros após crashes | consenso uniforme mais detector P | 42 a 49 |
| View synchrony | difusão confiável mais membership, com consistência entre visões | TRB uniforme mais GM mais best-effort broadcast | 52 a 60 |

## Algoritmos

Nota sobre os pseudocódigos: os trechos abaixo vêm das figuras dos slides 11, 22, 39, 49, 58 e 59. O OCR perdeu símbolos de conjunto e de sequência. A reconstrução segue a notação do livro, que é a fonte dos slides: ⊥ é indefinido, Δ é a indicação de falha, \ é diferença de conjuntos, ∪ é união, não subconjunto é a condição de disparo, ∅ é vazio. Onde o slide mostra `unordered ⊄ delivered`, a leitura é "existe mensagem recebida por difusão confiável que ainda não foi entregue".

### Total-order broadcast a partir de consenso (Algorithm 6.1, slide 11)

```
upon event (tob, Init) do
    unordered := ∅;
    delivered := ∅;
    round := 1;
    wait := FALSE;

upon event (tob, Broadcast | m) do
    trigger (rb, Broadcast | m);

upon event (rb, Deliver | p, m) do
    if m ∉ delivered then
        unordered := unordered ∪ {(p, m)};

upon unordered \ delivered ≠ ∅ ∧ wait = FALSE do
    wait := TRUE;
    initialize a new instance c.round of consensus;
    trigger (c.round, Propose | unordered);

upon event (c.r, Decide | decided) such that r = round do
    forall (s, m) ∈ sort(decided) do
        trigger (tob, Deliver | s, m);
    delivered := delivered ∪ decided;
    unordered := unordered \ decided;
    round := round + 1;
    wait := FALSE;
```

Passo a passo:

1. O pedido de tob-broadcast vira um rb-broadcast. A difusão confiável garante que os processos acordam sobre o conjunto de mensagens recebidas, mas não sobre a ordem (slide 5).
2. Cada mensagem rb-entregue e ainda não entregue ao cliente entra no conjunto `unordered`, com o par identificado por remetente e mensagem.
3. Quando existe mensagem pendente e nenhuma rodada em andamento, o processo abre uma instância de consenso e propõe o conjunto `unordered` inteiro. Cada rodada é uma instância de consenso, como anotam os slides 9 e 10.
4. O consenso devolve um conjunto `decided`. Como conjuntos não têm ordem, o algoritmo ordena o conjunto decidido segundo uma ordem determinística (`sort`) e entrega as mensagens dessa lista. Todos os processos que decidem o mesmo conjunto aplicam a mesma ordenação, o que dá a ordem total.
5. A decisão pode conter mensagens de propostas de outros processos, inclusive mensagens que este processo ainda não rb-entregou. Por isso `delivered` recebe todos os pares de `decided`, e não só os que estavam em `unordered`.
6. `wait` impede abrir mais de uma instância de consenso ao mesmo tempo; ao decidir, a rodada avança e `wait` volta a falso.

Versão uniforme: o livro traz a mesma construção com `UniformConsensus` no lugar de `Consensus` (Algorithm 6.2). A estrutura do algoritmo não muda; muda a força do acordo, que passa a valer também para processos que falham.

### Terminating reliable broadcast uniforme (Algorithm 6.3, slide 22)

```
upon event (utrb, Init) do
    proposal := ⊥;

upon event (utrb, Broadcast | m) do
    trigger (beb, Broadcast | m);        // executado apenas pelo processo s

upon event (beb, Deliver | s, m) do
    if proposal = ⊥ then
        proposal := m;
        trigger (uc, Propose | proposal);

upon event (P, Crash | p) do
    if p = s ∧ proposal = ⊥ then
        proposal := Δ;
        trigger (uc, Propose | proposal);

upon event (uc, Decide | decided) do
    trigger (utrb, Deliver | s, decided);
```

Passo a passo:

1. A fonte s faz best-effort broadcast da mensagem. Todos os processos escutam mensagens vindas de s.
2. Se a mensagem de s chega antes de qualquer suspeita, o processo propõe m ao consenso uniforme. Como a entrega de s vem primeiro, esse processo aprende m e o leva para dentro do consenso.
3. Se o detector perfeito P reporta o crash de s e nenhuma mensagem de s chegou, o processo propõe Δ. O processo não pode esperar para sempre, e não tem como saber se m existiu.
4. O consenso uniforme decide um único valor, m ou Δ, e todos os processos entregam esse valor. Quem propôs Δ e recebe a decisão m aprende m no próprio consenso, como mostra a execução do slide 21.
5. A uniformidade cobre o caso desconfortável: um processo pode entregar m e falhar logo depois. Uniform agreement garante que os corretos também entregam m, e não Δ.

### Fast consensus (slides 26 a 29)

```
proposta local v;
envia v a todos;
coleta propostas recebidas;

se recebeu o mesmo valor v de N - f processos (contando a própria proposta):
    fast-decide v;
    ur-broadcast(decisão);            // os demais podem adotar v
senão:
    se recebeu o mesmo valor v de N - 2f processos:
        invoca UniformConsensus com proposta v;
    senão:
        invoca UniformConsensus com a proposta local;
```

Passo a passo:

1. Todos trocam propostas. No caso bom, todos propõem o mesmo valor v.
2. Com N menos f votos em v, o processo decide na hora. N menos f é o número de respostas que se pode exigir quando f processos podem estar em silêncio.
3. Quem faz fast-decision espalha a decisão por difusão confiável uniforme, para que os outros adotem v.
4. Quem não viu N menos f mas viu v de N menos 2f processos propõe v no consenso uniforme, porque N menos 2f é o número de votos que todo processo correto recebe quando alguém já fast-decide (slide 28).
5. N maior que 3f garante que N menos 2f é maior que f. Assim, entre os votos v de N menos 2f sempre há pelo menos um processo correto, e dois fast-decisions divergentes exigiriam um processo correto votando duas vezes, o que não acontece.
6. Exemplo dos slides 29 e 30 com f = 1 e N = 4: P1 enxerga {v, v, v, _} e decide v rápido; P2 enxerga {_, v, v, u} e dispara o consenso uniforme propondo v, porque N menos 2f = 2; P3 pode se comportar como P1 ou como P2; P4 propôs u e falhou. O valor fast-decided de P1 é o valor proposto no UC pelos outros, e a decisão final é v.

### Nonblocking atomic commit (Algorithm 6.6, slide 39)

```
upon event (nbac, Init) do
    voted := ∅;
    proposed := FALSE;

upon event (nbac, Propose | v) do
    trigger (beb, Broadcast | v);

upon event (P, Crash | p) do
    if proposed = FALSE then
        trigger (uc, Propose | ABORT);
        proposed := TRUE;

upon event (beb, Deliver | p, v) do
    if v = ABORT ∧ proposed = FALSE then
        trigger (uc, Propose | ABORT);
        proposed := TRUE;
    else
        voted := voted ∪ {p};
        if voted = Π ∧ proposed = FALSE then
            trigger (uc, Propose | COMMIT);
            proposed := TRUE;

upon event (uc, Decide | decided) do
    trigger (nbac, Decide | decided);
```

Passo a passo:

1. Cada processo faz best-effort broadcast da sua posição, Commit ou Abort (slide 38).
2. O processo espera receber a posição de todos os outros ou detectar o crash deles pelo detector perfeito.
3. Crash de qualquer processo ou chegada de um Abort dispara a proposta ABORT no consenso uniforme. Um Abort veta a transação.
4. Se recebeu Commit de todos os processos de Π, propõe COMMIT.
5. O consenso uniforme decide o valor e todos decidem o mesmo, o que atende NBAC5. O papel do consenso é fechar a decisão de forma uniforme e não bloqueante mesmo durante a coleta de votos, quando processos podem falhar no meio.
6. Atenção para a leitura de NBAC2 e NBAC3: "propor ABORT" ali é a proposta externa recebida em `nbac, Propose`, não o valor que o processo envia internamente ao consenso. Um processo pode propor ABORT internamente por causa de um crash e a decisão ainda ser COMMIT, desde que ninguém tenha pedido Abort na interface.

### Group membership (Algorithm 6.7, slide 49)

```
upon event (gm, Init) do
    (id, M) := (0, Π);
    correct := Π;
    wait := FALSE;
    trigger (gm, View | (id, M));

upon event (P, Crash | p) do
    correct := correct \ {p};

upon correct ⊄ M ∧ wait = FALSE do
    id := id + 1;
    wait := TRUE;
    initialize a new instance uc.id of uniform consensus;
    trigger (uc.id, Propose | correct);

upon event (uc.i, Decide | M') such that i = id do
    M := M';
    wait := FALSE;
    trigger (gm, View | (id, M));
```

Passo a passo:

1. A primeira visão é (0, Π) e é instalada direto.
2. O detector perfeito informa crashes; o processo remove o falho do conjunto `correct`.
3. Quando `correct` não é subconjunto da composição M atual, existe membro a ser removido. O processo abre uma nova instância de consenso uniforme e propõe o conjunto `correct` que ele conhece.
4. O consenso uniforme decide a nova composição M'. Todos os corretos decidem a mesma, instalam a nova visão com id incrementado e voltam a esperar.
5. Cada instalação de visão é um view change local. O slide 48 mostra a execução: cada crash gera nova visão (0, {p,q,r,s}), depois (1, {q,r,s}), depois (2, {r,s}), sempre por consenso.

### Comunicação com sincronia de visão (Algorithms 6.8 e 6.9, slides 58 e 59)

Parte 1, transmissão de dados:

```
upon event (vs, Init) do
    (vid, M) := (0, ∅);
    flushing := FALSE;
    blocked := TRUE;
    inview := ∅;
    delivered := ∅;
    pendingviews := ∅;
    trbdone := ∅;

upon event (vs, Broadcast | m) such that blocked = FALSE do
    inview := inview ∪ {(self, m)};
    delivered := delivered ∪ {m};
    trigger (vs, Deliver | self, m);
    trigger (beb, Broadcast | [DATA, vid, m]);

upon event (beb, Deliver | p, [DATA, id, m]) do
    if id = vid ∧ blocked = FALSE ∧ m ∉ delivered then
        inview := inview ∪ {(p, m)};
        delivered := delivered ∪ {m};
        trigger (vs, Deliver | p, m);
```

Parte 2, mudança de visão:

```
upon event (gm, View | V') do
    if V' = (0, M') for some M' then
        (vid, M) := (0, M');
        blocked := FALSE;
    else
        append(pendingviews, V');

upon pendingviews ≠ ∅ ∧ flushing = FALSE do
    flushing := TRUE;
    trigger (vs, Block);                       // inicia o flush coletivo

upon event (vs, BlockOk) do
    blocked := TRUE;
    forall p ∈ M do
        initialize a new instance utrb.vid.p of uniform terminating reliable broadcast with sender p;
        if p = self then
            trigger (utrb.vid.p, Broadcast | inview);

upon event (utrb.id.p, Deliver | p, iv) such that id = vid do
    trbdone := trbdone ∪ {p};
    if iv ≠ Δ then
        forall (s, m) ∈ iv such that m ∉ delivered do
            delivered := delivered ∪ {m};
            trigger (vs, Deliver | s, m);

upon trbdone = M ∧ blocked = TRUE do
    V := head(pendingviews); remove(pendingviews, V);
    (vid, M) := V;
    correct := correct ∩ M;
    flushing := FALSE; blocked := FALSE;
    inview := ∅;
    trbdone := ∅;
    trigger (vs, View | (vid, M));             // pronto para instalar a nova visão
```

Passo a passo:

1. Na operação normal, cada pedido de vs-broadcast é marcado com a visão atual `vid` e transmitido como uma mensagem DATA por best-effort broadcast. O processo entrega ao cliente e guarda o par (remetente, mensagem) em `inview`, o conjunto de mensagens entregues na visão atual (slide 54).
2. Ao receber DATA com identificador igual ao da visão corrente e sem bloqueio, a mensagem é entregue se ainda não foi. Mensagens de visões antigas não são entregues na operação normal.
3. Quando o GM instala uma visão nova, ela entra na fila `pendingviews`, exceto a visão inicial, que é instalada direto.
4. Com visão pendente e sem flush em andamento, o algoritmo pede à camada de cima que pare de difundir (`vs, Block`). A camada de cima confirma com `vs, BlockOk`. A partir daí `blocked` fica verdadeiro: nada novo é difundido nem entregue.
5. Para cada processo da composição antiga M, abre-se uma instância de TRB uniforme em que aquele processo é o remetente. Cada processo difunde o seu conjunto `inview` (as mensagens que entregou naquela visão) na instância da qual é remetente. Quem falhou produz Δ.
6. Quando todas as instâncias terminam (`trbdone = M`), o processo faz a união dos conjuntos recebidos. Essa união é um superconjunto das mensagens entregues na visão antiga: toda mensagem entregue por algum processo correto está no `inview` dele e será recuperada por TRB, mesmo que este processo a tenha descartado durante o flush (slide 54).
7. Antes de instalar a nova visão, o processo entrega as mensagens da união que ainda não entregou e só então instala a visão. A deduplicação usa o conjunto `delivered`, que acumula todas as mensagens já entregues em todas as visões.
8. A fila `pendingviews` garante que as visões sejam processadas na mesma ordem em que foram instaladas. Ao terminar uma, se houver outra na fila, o flush recomeça.

## Intuição e por quês

Por que TO-broadcast se constrói em rodadas de consenso. Difusão confiável entrega o mesmo conjunto de mensagens a todos, mas cada processo pode receber em ordem diferente (slides 9 e 10 mostram m1, m2, m3, m4 chegando em ordens distintas a p, q, r e s). Consenso sobre um lote por rodada resolve exatamente o que falta: todos decidem o mesmo conjunto e a mesma ordenação interna do conjunto. A ordem final é a concatenação das decisões das rodadas.

Por que existe a variante uniforme. Sem uniformidade, um processo pode entregar uma mensagem e falhar em seguida. Se a aplicação vê o efeito dessa entrega (uma resposta enviada ao cliente, uma gravação em disco), os processos sobreviventes precisam convergir para o mesmo ponto. Uniform agreement e uniform total order estendem as garantias a qualquer processo, inclusive um que venha a falhar.

Por que TRB é consenso disfarçado. O único ponto em disputa é um valor de domínio pequeno: a mensagem m ou o símbolo Δ. Resolvido o consenso, todos entregam a mesma coisa. A parte difícil é garantir que quem não viu m não decida Δ enquanto outro decidiu m, e é aí que entra a uniformidade, porque o processo pode entregar e falhar.

Por que fast consensus precisa de N maior que 3f. Dois quoruns de N menos f votos se cruzam em N menos 2f processos. Com N maior que 3f, N menos 2f é maior que f, então a interseção contém pelo menos um processo correto. Como um processo correto vota uma vez só, dois valores diferentes não podem receber cada um N menos f votos. O mesmo número aparece na regra de convergência: quem vê v de N menos 2f processos sabe que qualquer fast-decision de v se sustenta em votos que ele também enxerga, e propõe v no consenso uniforme.

Por que NBAC é consenso com veto. No consenso comum, qualquer valor proposto serve. No commit atômico, um único Abort precisa obrigar todos a abortar. Por isso a proposta ao consenso só sai depois de o processo saber que não houve Abort nem crash (no caso do COMMIT), ou imediatamente ao ver Abort ou crash (no caso do ABORT). O consenso uniforme ratifica e garante que todos decidem igual, inclusive se alguém falhar durante a coleta.

Por que GM existe se já há detectores. Os detectores dão saídas diferentes em processos diferentes, em ordens diferentes. Dois processos podem ver crashes em ordens distintas e chegar a conjuntos de vivos diferentes (slides 42). GM transforma essa informação ruidosa em uma sequência única de visões, cada uma decidida por consenso uniforme. É a base para qualquer algoritmo que precise raciocinar sobre "quem participa agora".

Por que view synchrony faz flush com TRB. No momento da troca de visão, mensagens da visão antiga ainda podem estar em trânsito, e alguns processos podem tê-las entregue e outros não. Descartá-las sem mais nada perderia mensagens. O TRB por membro coleta o que cada um entregou; a união recupera tudo que algum processo correto entregou. Assim todas as mensagens da visão V são entregues antes da visão seguinte, o que dá a view inclusion e mantém a ordem total por visão.

## Exemplos reais

ZooKeeper e Zab (TO-broadcast em serviço replicado). O ZooKeeper replica um serviço mantendo um log de atualizações em ordem total. O protocolo Zab é essencialmente atomic broadcast, com líder, propostas e entrega ordenada. A aplicação vê a mesma sequência de escritas em qualquer réplica, exatamente o contrato TOB1 a TOB5.

etcd, Consul e Spanner (consenso vira log ordenado). Raft e Paxos resolvem instâncias de consenso que são numeradas, e o log replicado é a concatenação das decisões. Isso é TO-broadcast implementado em cima de consenso, com a diferença de que o lote decidido por rodada é uma entrada de log e não um conjunto arbitrário de mensagens.

Transações distribuídas com two-phase commit (atomic commit). O two-phase commit clássico bloqueia participantes se o coordenador falha depois de coletar os votos e antes de divulgar a decisão. A variante não bloqueante resolve o mesmo problema usando consenso uniforme mais detector perfeito: todo processo correto decide, e um Abort de qualquer participante veta a transação. Bancos relacionais com XA vivem esse problema, e a diferença entre bloquear e não bloquear é o NBAC1.

Sistemas de grupos: Isis, Horus, Ensemble e JGroups (group membership e view synchrony). Esses sistemas de comunicação de grupo implementam visões de membros e entrega consistente na troca de visão, que é o que os slides chamam de view synchronous communication. A aplicação recebe a notificação de nova visão e sabe que nenhuma mensagem da visão antiga ficará pendente depois dela.

Fast Paxos e Zyzzyva (caminho rápido). Fast Paxos, de Lamport, decide em menos passos quando as propostas coincidem, usando quoruns maiores no caminho rápido. Zyzzyva executa especulativamente e confirma depois, com o mesmo espírito de fast consensus: pagar mais no caso ruim para responder rápido no caso bom. O requisito de quorum maior é a mesma aritmética do N maior que 3f do slide 26.

Hyperledger Fabric (ordenação como atomic broadcast). O serviço de ordenação do Fabric entrega blocos na mesma ordem para todos os peers. A documentação do próprio projeto descreve o orderer como um serviço de atomic broadcast, com serviço de Broadcast para injetar mensagens e Deliver para receber lotes ordenados. É TO-broadcast no vocabulário dos slides.

## Conexões com outros módulos

Módulo 02 (módulos e especificações): os slides 7, 8, 19, 36, 47 e 53 são especificações de módulo no formato eventos mais propriedades usado no curso.

Módulo 08 (detectores de defeitos): o detector perfeito P aparece em TRB, NBAC e GM. Sem P, o processo não sabe com exatidão quem falhou, e as construções desses três módulos mudam.

Módulo 09 (modelo de sistema): o módulo de quoruns e a aritmética de interseção explicam por que fast consensus pede N maior que 3f e por que o quorum bizantino é maior que o de maioria.

Módulo 10 (broadcast): reliable broadcast é a camada de baixo do TO-broadcast; best-effort broadcast é a camada de baixo de TRB, NBAC e das mensagens DATA de view synchrony; as propriedades RB aparecem emprestadas em VS2 a VS5.

Módulo 11 (consenso): regular versus uniforme é a distinção central. O deck usa consenso uniforme em TRB, NBAC e GM, e consenso regular no TO-broadcast regular.

Módulo 12 (Paxos e Raft): são as implementações típicas do consenso que serve de bloco de construção aqui. A mudança de configuração do Raft é o mesmo problema do GM, e o log replicado é o TO-broadcast.

Módulo 14 (PBFT): o mesmo desenho de serviço replicado com cliente, primário e backups, mas com falhas arbitrárias. O view change do PBFT troca o líder; o view change do GM muda a composição. Não confunda os dois usos da palavra visão.

Módulo 15 (exercícios): a lista de consenso cobra as duas aritméticas de quorum (f menor que N/2 para crash e f menor que N/3 para bizantino), as fases do PBFT e o custo do view change. Este módulo fornece a parte de variações de consenso.

## Pegadinhas e erros comuns

- Confundir R-broadcast com TO-broadcast. Reliable broadcast garante acordo sobre o conjunto de mensagens; TO-broadcast garante acordo sobre a ordem. O primeiro não dá ordem, o segundo exige o primeiro por baixo.
- Ler as propriedades uniformes como se fossem iguais às regulares. A diferença é a quantificação: regular fala de processos corretos, uniforme fala de qualquer processo.
- Achar que TOB1 vale para qualquer difusor. Validity só promete entrega para o difusor correto. Um processo que difunde e falha antes de entregar não ativa nada.
- Achar que o consenso do TO-broadcast propõe uma mensagem. Ele propõe um conjunto de pares (remetente, mensagem), e a decisão é o conjunto inteiro.
- Esquecer o `sort`. A decisão é um conjunto sem ordem; sem a ordenação determinística os processos entregariam a mesma mensagem em ordens diferentes dentro do lote.
- Esquecer o `wait`. Sem a trava, duas instâncias de consenso da mesma rodada poderiam propor conjuntos diferentes e a numeração de rodadas sairia de sincronia.
- Achar que Δ é erro. Δ é resposta legítima do TRB quando a fonte falha antes de qualquer mensagem chegar.
- Trocar os rótulos de UTRB2 e UTRB3 na hora da prova. O slide 19 chama de Termination a entrega única e de Integrity a origem da mensagem. Leia as duas e diga o que cada uma garante.
- Trocar N menos f por N menos 2f no fast consensus. N menos f sustenta a decisão rápida; N menos 2f é o que garante a convergência de quem cai no consenso uniforme.
- Achar que fast consensus funciona com N maior que 2f. A conta que garante no máximo um valor fast-decided pede N maior que 3f.
- Achar que a maioria pode decidir COMMIT no NBAC. Um Abort veta. A decisão COMMIT só é válida se ninguém propôs Abort na interface.
- Ler "propor ABORT" em NBAC2 e NBAC3 como a proposta interna ao consenso. É a proposta externa, o voto da transação.
- Achar que GM serve só para detectar crashes. GM também é a base para mudar o conjunto de processos dinamicamente (join e leave), mesmo que o deck foque no papel 1.
- Trocar accuracy com completeness. Completeness garante que o falho sai de alguma visão futura; accuracy garante que nenhum correto sai.
- Esquecer a monotonicidade. Os ids crescem e a composição só encolhe no modelo do slide, então M' é subconjunto de M.
- Achar que o flush descarta mensagens perdidas. O descarte durante o flush é seguro porque as mensagens entregues por processos corretos são recuperadas pelas instâncias de TRB.
- Confundir view change do GM com view change do PBFT. No GM muda a composição de membros; no PBFT muda o primário e a visão é a rodada de liderança.

## Resumo de bolso

- TO-broadcast é acordo sobre a sequência de entrada; também chamado de atomic broadcast (slide 5).
- Máquina de estados replicada: mesmo estado inicial, mesma sequência de inputs, execução determinística, estados idênticos por indução (slide 6).
- TOB1 a TOB5 e UTOB1 a UTOB5 estão nos slides 7 e 8; a diferença é a quantificação sobre processos corretos versus quaisquer processos.
- TRB: todos entregam m de S ou Δ; Δ indica que a mensagem não virá; construção é best-effort broadcast mais consenso uniforme mais detector perfeito (slides 18 a 22).
- Fast consensus: N maior que 3f; N menos f votos iguais dão decisão imediata; N menos 2f votos iguais fazem convergir no consenso uniforme; caso contrário, proposta local no consenso uniforme (slides 26 a 28).
- NBAC: terminação, abort-validity, commit-validity, integridade e acordo uniforme; a diferença para consenso é o veto de Abort (slides 36 e 37).
- GM: visão V = (id, M), visão inicial (0, Π), ids monotônicos e composição que encolhe; monotonicidade, acordo uniforme, completude e acurácia (slides 45 a 47).
- View synchrony: reliable broadcast mais GM; view inclusion; flush coleta conjuntos por TRB, faz a união, entrega o que falta e instala a nova visão (slides 52 a 54).
- A receita geral: definir o módulo, escolher o tipo de consenso (regular ou uniforme) e a difusão de baixo, tratar explicitamente o caso em que alguém falha no meio.

## Perguntas de autoavaliação

Cada pergunta tem resposta curta logo abaixo.

1. Qual a diferença entre R-broadcast e TO-broadcast?
   R: R-broadcast garante acordo sobre o conjunto de mensagens entregues; TO-broadcast garante acordo sobre a mesma sequência de entrada (slide 5).

2. Quais são as cinco propriedades do TO-broadcast regular?
   R: Validity, no duplication, no creation, agreement e total order (slide 7).

3. O que muda no TO-broadcast uniforme?
   R: UTOB4 e UTOB5 valem para qualquer processo, correto ou falho (slide 8).

4. Quais são as três condições da máquina de estados replicada?
   R: Mesmo estado inicial, mesma sequência de inputs e comportamento determinístico (slide 6).

5. Por que o consenso é a peça que falta para o TO-broadcast?
   R: Porque reliable broadcast garante o mesmo conjunto de mensagens, mas não a mesma ordem; consensus sobre um lote por rodada fixa a ordem (slides 9 e 10).

6. O que o processo propõe em cada instância de consenso do Algorithm 6.1?
   R: O conjunto `unordered` de pares (remetente, mensagem) recebidos por reliable broadcast e ainda não entregues (slide 11).

7. Para que serve o `sort(decided)` no Algorithm 6.1?
   R: Para transformar o conjunto decidido em uma lista com ordem determinística, igual em todos os processos (slide 11).

8. O que significa Δ no terminating reliable broadcast?
   R: Indicação de que a próxima mensagem (a mensagem esperada de S) nunca será entregue (slide 18).

9. Descreva o algoritmo do TRB uniforme.
   R: Cada processo propõe ao consenso uniforme a mensagem de s que beb-entregou ou Δ se detectou o crash de s; o que o consenso decidir é entregue (slide 22).

10. Quais são as quatro propriedades do UTRB no slide 19?
    R: Validity, Termination (entrega única no texto do slide), Integrity (mensagem de s ou Δ) e Uniform Agreement (slide 19).

11. Qual a suposição de N no fast consensus e por que ela é necessária?
    R: N maior que 3f, para que dois quoruns de N menos f votos se cruzem em mais de f processos e a interseção tenha um correto (slides 26 e 28).

12. Quando um processo decide rápido e quando ele vai para o consenso uniforme no fast consensus?
    R: Decide rápido ao ver o mesmo valor em N menos f propostas; vai para o UC propondo v ao ver v em N menos 2f propostas; caso contrário, vai com a proposta local (slides 26 a 28).

13. No exemplo com f = 1 e N = 4, por que P2 propõe v no consenso uniforme?
    R: Porque P2 enxerga v em N menos 2f igual a 2 processos, o que indica que alguém pode ter fast-decided v (slide 29).

14. Qual a diferença fundamental entre consenso e NBAC?
    R: No consenso qualquer valor votado é válido; no NBAC um voto Abort obriga a decisão Abort (slide 37).

15. Quais são as cinco propriedades do NBAC?
    R: Termination, abort-validity, commit-validity, integrity e uniform agreement (slide 36).

16. Defina visão e diga o que é instalar uma visão.
    R: Visão é o par (id, M) com identificador e conjunto de membros; instalar é passar por um view change e adotar a visão, começando por (0, Π) (slide 45).

17. Quais são as quatro propriedades do group membership?
    R: Monotonicidade, acordo uniforme, completude e acurácia (slide 47).

18. O que é view inclusion e como o algoritmo a garante?
    R: Toda mensagem é entregue na mesma visão em que foi difundida (slide 53). O algoritmo garante com o flush: bloqueia, coleta os conjuntos entregues na visão antiga via TRB por membro, faz a união, entrega o que falta e só então instala a nova visão (slides 54 e 59).
