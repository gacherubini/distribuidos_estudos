# Módulo 10 - Difusão (broadcast)

## O que este módulo cobre

Este módulo reúne quatro decks sobre difusão, todos baseados no livro de Cachin, Guerraoui e Rodrigues.

- Parte 1 (100 slides): confiabilidade e ordem. Especificações e algoritmos de best-effort broadcast (beb), reliable broadcast regular (rb), uniform reliable broadcast (urb), fifo broadcast, causal broadcast e total order broadcast (to).
- Parte 2 (26 slides): difusão probabilística ou epidêmica (gossip). Fanout, rodadas, estimativas de cobertura, push, pull e push-pull.
- Parte 3 (44 slides): difusão com falhas bizantinas. Difusão consistente bizantina (bcb), difusão confiável bizantina (brb), quóruns bizantinos e as fases send/echo/ready.
- Parte 4 (26 slides): multicast. Relação com broadcast, ordem com múltiplos grupos, minimalidade e genuinidade, taxonomia de mecanismos de ordenação e o algoritmo de Skeen.

As citações (parte N, slide M) se referem às páginas dos quatro PDFs. Trechos marcados como complemento do livro vêm da teoria padrão de Cachin, Guerraoui e Rodrigues quando o slide é econômico. Nada foi inventado.

O deck pula a difusão para crash-recovery. Stubborn broadcast, logged best-effort broadcast e logged uniform reliable broadcast aparecem como títulos e levam o aviso "PULAMOS TUDO ISSO" (parte 1, slide 81). Esses assuntos não entram na sabatina, mas ficam registrados em uma linha cada: stubborn broadcast reentrega cada mensagem infinitas vezes escondendo o reenvio (Algoritmo 3.6); logged best-effort broadcast e logged uniform reliable broadcast usam armazenamento estável para sobreviver a crash e recuperação (Algoritmos 3.7 e 3.8).

A lista de exercícios de broadcast do professor tem 12 questões e é a referência direta do que a sabatina pode cobrar. As respostas estão espalhadas pelo texto e repetidas nas perguntas de autoavaliação no fim.

## Conceitos e definições

### Broadcast, deliver e a interface de módulo

Um broadcast é uma operação de um para todos: um processo envia uma mensagem e todos os processos do sistema a recebem (parte 1, slide 2). A abstração serve para subscribers que recebem eventos, para processos que mantêm estado replicado consistente e para processos que representam partes de um diálogo único, como em jogos.

A interface do módulo tem dois eventos (parte 1, slides 7 e 10):

- request `⟨beb, Broadcast | m⟩`: pede a difusão da mensagem m;
- indication `⟨beb, Deliver | p, m⟩`: entrega a mensagem m, indicando p como origem.

Broadcast é o pedido, deliver é a entrega. O algoritmo fica entre a aplicação e a rede: recebe o request, usa os módulos de baixo (links, outros broadcasts) e produz a indication. Nos slides, "p" nas indications denota a origem (sender) da mensagem.

### Processo correto

Processo correto é o que permanece correto durante toda a execução (parte 1, slide 13). Não se sabe em que momento um processo falha. Essa definição dá sentido às propriedades: as garantias valem para os corretos, e o comportamento dos falhos só importa na variante uniforme.

### Confiabilidade e ordem são dimensões independentes

Os slides separam o problema em duas dimensões (parte 1, slide 5):

- confiabilidade: melhor esforço (beb), confiável regular (rb), confiável uniforme (urb);
- ordem: sem ordem, ordem fifo, ordem causal, ordem total (to).

Ordem não substitui confiabilidade, e confiabilidade não dá ordem. Fifo broadcast, por exemplo, é um rb com uma propriedade extra de ordem.

### Termos que aparecem nos algoritmos

- delivered: conjunto de mensagens já entregues, usado para filtrar duplicatas.
- pending: mensagens recebidas que ainda esperam condição de entrega (ack de quórum, número de sequência, ordem causal).
- correct: conjunto de processos considerados corretos no momento; encolhe com eventos Crash.
- ack[m]: conjunto de processos que já viram a mensagem m.
- from[s]: conjunto de mensagens da origem s que este processo já recebeu.
- lsn: local sequence number, incrementado pelo processo a cada broadcast que ele faz.
- next[s]: número de sequência da próxima mensagem a entregar da origem s.
- past e mpast: listas de mensagens do passado causal, no formato (processo, mensagem).
- V: relógio vetorial com o número de mensagens entregues de cada processo.
- fanout (k), rodada de gossip (round) e profundidade (R): parâmetros do gossip.

### Broadcast versus multicast

Multicast é mais geral que broadcast porque permite enviar a um subconjunto dos processos (parte 4, slide 7). Mensagens diferentes podem ter conjuntos diferentes de destinatários (Dest(m)), com sobreposições. Broadcast é o caso em que Dest(m) é o sistema inteiro. O survey que o deck usa é Défago, Schiper e Urbán, ACM Computing Surveys 36(4), 2004 (parte 4, slide 2). O survey também distingue grupos fechados, em que o transmissor pertence ao destino, de grupos abertos, em que qualquer processo pode difundir para o grupo.

### Especificações, módulos e eventos

Uma especificação de difusão declara o nome do módulo, os eventos de request e indication e as propriedades numeradas. As propriedades de validade e acordo são de liveness; as de não duplicação, não criação, integridade, consistência e ordem são de safety (parte 1, slide 10; parte 4, slide 5). Esse vocabulário vem do módulo 02 e é o mesmo usado em todo o curso.

## Especificações e propriedades

### Best-effort broadcast (Módulo 3.1, parte 1, slide 10)

- BEB1 Validity (liveness): se um processo correto difunde m, todo processo correto eventualmente entrega m.
- BEB2 No duplication (safety): nenhuma mensagem é entregue mais de uma vez.
- BEB3 No creation (safety): se um processo entrega m com origem s, então m foi difundida por s.

A confiabilidade fica a cargo apenas do transmissor. Não há garantia se o transmissor falha. Mensagens são únicas: nenhum processo difunde a mesma mensagem duas vezes, e dois processos nunca difundem a mesma mensagem.

### (Regular) reliable broadcast (Módulo 3.2, parte 1, slide 19)

- RB1 Validity: se um processo correto p difunde m, então p eventualmente entrega m.
- RB2 No duplication: nenhuma mensagem é entregue mais de uma vez.
- RB3 No creation: se um processo entrega m com origem s, então m foi difundida por s.
- RB4 Agreement (liveness): se m é entregue por algum processo correto, então m é eventualmente entregue por todo processo correto.

A diferença para beb é o acordo mesmo com o transmissor falho. O slide 20 escreve "RB1 = BEB1, RB2 = BEB2, RB3 = BEB3", mas a formulação exata do livro é mais fraca em RB1, porque fala do próprio transmissor entregar. Com RB4, para transmissor correto, o efeito prático coincide com BEB1. O acordo é liveness e pode ser satisfeito trivialmente se ninguém entregar nada (livro, seção 3.3; parte 1, slide 47). O slide 26 mostra o motivo da variante uniforme: um processo que entrega e depois falha pode deixar a aplicação em estado inconsistente.

### Uniform reliable broadcast (Módulo 3.3, parte 1, slide 28)

- URB1 a URB3: iguais a RB1 a RB3.
- URB4 Uniform agreement: se m é entregue por algum processo (correto ou falho), então m é eventualmente entregue por todo processo correto.

Observação dos slides (parte 1, slide 61): processos falhos entregam sempre um subconjunto das mensagens entregues por corretos. O exemplo dado é o lançamento de um foguete: a mensagem de um processo que depois crasha tem que ser considerada pelos demais.

### FIFO-order reliable broadcast (Módulo 3.8, parte 1, slide 82)

- FRB1 a FRB4: iguais a RB1 a RB4.
- FRB5 FIFO delivery: se um processo difunde m1 antes de difundir m2, então nenhum processo correto entrega m2 sem ter entregue m1.

FIFO só ordena mensagens da mesma origem.

### Causal-order (reliable) broadcast (Módulos 3.9 e 3.10, parte 1, slide 88)

A relação de causa m1 → m2 vale quando (a) algum processo difunde m1 antes de difundir m2, (b) algum processo entrega m1 e depois difunde m2, ou (c) existe m' tal que m1 → m' e m' → m2, por transitividade (parte 1, slides 85 e 86).

- CRB1 a CRB4: iguais a RB1 a RB4.
- CRB5 Causal delivery: para qualquer m1 que potencialmente causou m2, ou seja m1 → m2, nenhum processo entrega m2 sem antes ter entregue m1.

A variante uniforme (Módulo 3.10) tem CURB1 a CURB4 iguais a URB1 a URB4 e CURB5 igual a CRB5. Ordem causal implica ordem FIFO, porque a condição (a) é um caso particular da relação causal. Ordem causal não é ordem total: mensagens concorrentes podem ser entregues em ordens diferentes por processos diferentes.

### Total order broadcast (livro, Módulos 6.1 e 6.2; parte 1, slides 95 a 97)

O deck chama de TO-broadcast e coloca a ordenação como responsabilidade do consenso. No livro, a abstração está no capítulo 6, seção 6.1, e tem duas variantes.

Regular (Módulo 6.1):

- TOB1 Validity, TOB2 No duplication, TOB3 No creation: iguais às de rb;
- TOB4 Agreement: se m é entregue por algum processo correto, m é eventualmente entregue por todo processo correto;
- TOB5 Total order: se p e q são corretos e ambos entregam m1 e m2, então p entrega m1 antes de m2 se e somente se q entrega m1 antes de m2.

Uniforme (Módulo 6.2):

- UTOB1 a UTOB3 iguais a TOB1 a TOB3;
- UTOB4 Uniform agreement: se m é entregue por algum processo, correto ou falho, m é eventualmente entregue por todo processo correto;
- UTOB5 Uniform total order: a ordem vale para todo processo, correto ou falho.

O survey do deck usa os nomes de Hadzilacos e Toueg (parte 4, slides 4 a 6): (VALIDITY), (UNIFORM AGREEMENT), (UNIFORM INTEGRITY), (UNIFORM TOTAL ORDER) na especificação forte; (AGREEMENT) e (TOTAL ORDER) na não uniforme; (PREFIX ORDER): para quaisquer dois processos, hist(p) é prefixo de hist(q) ou hist(q) é prefixo de hist(p). Ordem total é ortogonal a fifo e causal: um TO não precisa respeitar ordem causal, e fifo ou causal não garantem ordem total (complemento do livro, seção 6.1.2).

### Difusão probabilística (Módulo 3.7, parte 2, slide 8)

- PB1 Probabilistic validity: existe um valor positivo ε tal que, quando um processo correto difunde m, a probabilidade de todo processo correto entregar m é ao menos 1 − ε.
- PB2 No duplication: nenhuma mensagem é entregue mais de uma vez.
- PB3 No creation: se um processo entrega m com origem s, então m foi difundida por s.

Não há garantia determinística. ε é tipicamente pequeno, mas nunca zero.

### Difusão consistente bizantina (Módulo 3.11, parte 3, slide 18)

- BCB1 Validity: se um processo correto p difunde m, então todo processo correto eventualmente entrega m.
- BCB2 No duplication: todo processo correto entrega no máximo uma mensagem.
- BCB3 Integrity: se algum processo correto entrega m com origem p e p é correto, então m foi difundida por p.
- BCB4 Consistency: se algum processo correto entrega m e outro processo correto entrega m', então m = m'.

Se o transmissor é falho, alguns corretos podem não entregar nada. Os que entregam entregam a mesma mensagem. Não existe variante uniforme no modelo arbitrário: um bizantino age de forma arbitrária e nenhum mecanismo garante algo sobre suas ações (parte 3, slides 15 e 19; livro, seção 3.10).

### Difusão confiável bizantina (Módulo 3.12, parte 3, slide 30)

- BRB1 a BRB4: iguais a BCB1 a BCB4.
- BRB5 Totality: se alguma mensagem é entregue por algum processo correto, então todo processo correto entrega alguma mensagem.

Consistency mais totality dão o efeito de acordo de um rb. O slide 32 resume as fases: "m em mais de f pode amplificar; m em mais de 2f pode entregar". Várias instâncias podem ser combinadas em um Byzantine broadcast channel, que pode ser consistent ou reliable (parte 3, slide 17; livro, Módulos 3.13 e 3.14).

### Tabela de implicações

| Abstração | Módulo | Propriedade extra | Base | Hipótese | Custo por difusão |
| --- | --- | --- | --- | --- | --- |
| beb | 3.1 | nenhuma | links perfeitos | fail-silent | O(N) |
| rb lazy | 3.2 | agreement | beb mais detector P | fail-stop | O(N) sem falhas; N + f\*M\*N com falhas |
| rb eager | 3.3 | agreement | beb | fail-silent | O(N²) |
| urb all-ack | 3.4 | uniform agreement | beb mais detector P | fail-stop | O(N²); N+1 passos no pior caso |
| urb majority-ack | 3.5 | uniform agreement | beb | fail-silent com N > 2f | O(N²) |
| frb | 3.8 | fifo delivery | rb | herda do rb | sem mensagem extra, só cabeçalho |
| crb no-waiting | 3.9 | causal delivery | rb | herda do rb | sem mensagem extra; mensagens crescem |
| crb waiting | 3.9 | causal delivery | rb | herda do rb | sem mensagem extra; mensagens pequenas |
| pb eager | 3.7 | validade probabilística | fair-loss links | crash | O(NR) mensagens |
| bcb | 3.11 | consistency | links autenticados | fail-arbitrary, N > 3f | O(N²) no echo; O(N) no signed |
| brb | 3.12 | totality | links autenticados | fail-arbitrary, N > 3f | O(N²) |
| tob | 6.1 | total order | rb mais consenso | depende do consenso | depende do consenso |

## Algoritmos (pseudocódigo fiel aos slides + explicação passo a passo)

### Basic broadcast (Algoritmo 3.1, parte 1, slide 35)

```
Implements: BestEffortBroadcast, instance beb.
Uses: PerfectPointToPointLinks, instance pl.

upon event ⟨beb, Broadcast | m⟩ do
    forall q ∈ Π do
        trigger ⟨pl, Send | q, m⟩;

upon event ⟨pl, Deliver | p, m⟩ do
    trigger ⟨beb, Deliver | p, m⟩;
```

Passo a passo: quem difunde manda a mensagem para todos usando links perfeitos; quem recebe pelo link entrega para a aplicação. Não há repasse.

Prova (parte 1, slide 42): BEB1 sai da validade dos links perfeitos, do fato de o originador mandar para todos e de todo processo correto que plDeliver m também bebDeliver m. BEB2 e BEB3 saem das propriedades correspondentes dos links perfeitos.

Custo: N mensagens ponto a ponto por difusão, O(N) (parte 1, slide 44). Falha: se a origem crasha durante o envio, alguns processos entregam e outros não, ou seja, eles não estão em acordo (parte 1, slide 17).

### Lazy reliable broadcast (Algoritmo 3.2, parte 1, slide 47)

```
Implements: ReliableBroadcast, instance rb.
Uses: BestEffortBroadcast, instance beb;
      PerfectFailureDetector, instance P.

upon event ⟨rb, Init⟩ do
    correct := Π;
    from[p] := [∅]N;

upon event ⟨rb, Broadcast | m⟩ do
    trigger ⟨beb, Broadcast | [DATA, self, m]⟩;

upon event ⟨beb, Deliver | p, [DATA, s, m]⟩ do
    if m ∉ from[s] then
        trigger ⟨rb, Deliver | s, m⟩;
        from[s] := from[s] ∪ {m};
        if s ∉ correct then
            trigger ⟨beb, Broadcast | [DATA, s, m]⟩;

upon event ⟨P, Crash | p⟩ do
    correct := correct \ {p};
    forall m ∈ from[p] do
        trigger ⟨beb, Broadcast | [DATA, p, m]⟩;
```

Passo a passo: a mensagem viaja com um cabeçalho `[DATA, s, m]`, onde s é a origem real. Quem recebe pelo beb entrega na hora e guarda em from[s]. O repasse é preguiçoso: só acontece quando o processo já sabe que a origem s falhou (parte 1, slide 47, anotação "Retransmite somente se detecta falho"). Quando o detector P anuncia o crash de p, todo processo que guardou mensagens de p as reenvia pelo beb.

Prova (parte 1, slide 50): não criação vem do beb; não duplicação vem do conjunto from; acordo vem da validade do beb (todo processo repassa a mensagem quando detecta a origem falha) mais o detector perfeito, que garante que todo crash é detectado.

Custo (parte 1, slide 51): N mensagens por difusão em execução sem falhas; mais N mensagens a cada defeito detectado. Com f falhas detectadas por M processos, o slide propõe N + f\*M\*N e termina com um "certo?", convidando a conferir a conta.

### Eager reliable broadcast (Algoritmo 3.3, parte 1, slide 52)

```
Implements: ReliableBroadcast, instance rb.
Uses: BestEffortBroadcast, instance beb.

upon event ⟨rb, Init⟩ do
    delivered := ∅;

upon event ⟨rb, Broadcast | m⟩ do
    trigger ⟨beb, Broadcast | [DATA, self, m]⟩;

upon event ⟨beb, Deliver | p, [DATA, s, m]⟩ do
    if m ∉ delivered then
        delivered := delivered ∪ {m};
        trigger ⟨rb, Deliver | s, m⟩;
        trigger ⟨beb, Broadcast | [DATA, s, m]⟩;
```

Passo a passo: todo processo que entrega repassa imediatamente, sem esperar detector nem saber se a origem morreu. O slide 52 anota "Retransmite sempre".

Prova (parte 1, slide 57): não criação e não duplicação como no lazy. Acordo: pela validade do beb, todo processo correto que rb-deliver a mensagem a repassa na hora, independente de o originador ter sido detectado ou não. Isso fecha o acordo mesmo se a origem crasha.

Custo: O(N²), porque cada difusão gera N mensagens e cada entrega gera mais N (parte 1, slide 58).

### All-ack uniform reliable broadcast (Algoritmo 3.4, parte 1, slide 63)

```
Implements: UniformReliableBroadcast, instance urb.
Uses: BestEffortBroadcast, instance beb;
      PerfectFailureDetector, instance P.

upon event ⟨urb, Init⟩ do
    delivered := ∅;
    pending := ∅;
    correct := Π;
    forall m do ack[m] := ∅;

upon event ⟨urb, Broadcast | m⟩ do
    pending := pending ∪ {(self, m)};
    trigger ⟨beb, Broadcast | [DATA, self, m]⟩;

upon event ⟨beb, Deliver | p, [DATA, s, m]⟩ do
    ack[m] := ack[m] ∪ {p};
    if (s, m) ∉ pending then
        pending := pending ∪ {(s, m)};
        trigger ⟨beb, Broadcast | [DATA, s, m]⟩;

upon event ⟨P, Crash | p⟩ do
    correct := correct \ {p};

function candeliver(m) returns Boolean is
    return (correct ⊆ ack[m]);

upon exists (s, m) ∈ pending such that candeliver(m) ∧ m ∉ delivered do
    delivered := delivered ∪ {m};
    trigger ⟨urb, Deliver | s, m⟩;
```

Passo a passo: todo processo registra em ack[m] quem já viu m, inclusive ele mesmo, e repassa m uma vez. A entrega só ocorre quando o conjunto de processos vistos como corretos está contido em ack[m], ou seja, quando todos os corretos já viram e repassaram m. O detector perfeito é o que permite encolher correct e concluir a espera.

Prova (parte 1, slides 66 e 67): primeiro um lema, se um processo correto pi beb-deliver m então pi urb-deliver m. Qualquer processo que beb-deliver m também beb-broadcast m, pelo algoritmo; pela completude do detector e por BEB1, existe um momento em que pi beb-deliver m vindo de todo processo correto, e então pi urb-deliver m. URB1 sai do lema aplicado a quem difundiu. URB4 sai do algoritmo mais completude e exatidão do detector: se algum processo entregou m, então todo processo correto beb-deliver m, e o lema fecha.

Custo: O(N²) (parte 1, slide 68). No melhor caso são dois passos de comunicação e N² mensagens; com crashes em sequência, até N+1 passos (livro, seção 3.4.2).

### Majority-ack uniform reliable broadcast (Algoritmo 3.5, parte 1, slide 69)

```
Implements: UniformReliableBroadcast, instance urb.
Uses: BestEffortBroadcast, instance beb.

// Mesmo algoritmo 3.4, sem eventos Crash do detector perfeito,
// trocando apenas a função de entrega:
function candeliver(m) returns Boolean is
    return #(ack[m]) > N/2;
```

Passo a passo: idêntico ao all-ack, mas entrega quando mais de N/2 processos viram m, em vez de esperar todos os corretos. Não usa detector de falhas e supõe N > 2f.

Prova (parte 1, slides 71 e 72; livro, seção 3.4.3): se p beb-deliver m então p eventualmente urb-deliver m, porque p repassa m, todo correto repassa m e, como a maioria é correta, p acaba vendo m de mais de N/2 processos. Validade sai dessa observação. Acordo uniforme: quem entrega m viu m de uma maioria; pela suposição de maioria correta, ao menos um processo correto está nessa maioria, então algum correto beb-broadcast m; por BEB1 todo correto beb-deliver m, e a observação fecha. Custo similar ao all-ack, O(N²).

### Fifo broadcast com número de sequência (Algoritmo 3.12, parte 1, slide 82)

```
Implements: FIFOReliableBroadcast, instance frb.
Uses: ReliableBroadcast, instance rb.

upon event ⟨frb, Init⟩ do
    lsn := 0;
    pending := ∅;
    next := [1]N;

upon event ⟨frb, Broadcast | m⟩ do
    lsn := lsn + 1;
    trigger ⟨rb, Broadcast | [DATA, self, m, lsn]⟩;

upon event ⟨rb, Deliver | p, [DATA, s, m, sn]⟩ do
    pending := pending ∪ {(s, m, sn)};
    while exists (s, m', sn') ∈ pending such that sn' = next[s] do
        next[s] := next[s] + 1;
        pending := pending \ {(s, m', sn')};
        trigger ⟨frb, Deliver | s, m'⟩;
```

Passo a passo: cada origem numera as próprias mensagens com lsn. O receptor guarda tudo em pending e só entrega a mensagem com o próximo número esperado daquela origem, o que ordena as mensagens da mesma origem mesmo com reordenação na rede. O algoritmo não adiciona mensagens ao rb, só alguns bytes de cabeçalho (parte 1, slide 83).

### No-waiting causal broadcast (Algoritmo 3.13, parte 1, slide 90)

```
Implements: CausalOrderReliableBroadcast, instance crb.
Uses: ReliableBroadcast, instance rb.

upon event ⟨crb, Init⟩ do
    delivered := ∅;
    past := [];

upon event ⟨crb, Broadcast | m⟩ do
    trigger ⟨rb, Broadcast | [DATA, past, m]⟩;
    append(past, (self, m));

upon event ⟨rb, Deliver | p, [DATA, mpast, m]⟩ do
    if m ∉ delivered then
        forall (s, n) ∈ mpast do          // na ordem da lista
            if n ∉ delivered then
                trigger ⟨crb, Deliver | s, n⟩;
                delivered := delivered ∪ {n};
                if (s, n) ∉ past then
                    append(past, (s, n));
        trigger ⟨crb, Deliver | p, m⟩;
        delivered := delivered ∪ {m};
        if (p, m) ∉ past then
            append(past, (p, m));
```

Passo a passo: cada mensagem carrega seu passado causal (mpast) junto. Quem recebe entrega primeiro o passado que ainda falta, na ordem da lista, e depois a mensagem. O processo nunca espera por mensagens futuras, por isso o nome no-waiting. Trocar o rb por urb embaixo dá a variante uniforme.

Custo: nenhuma mensagem a mais e nenhum passo a mais que o rb, mas a lista past cresce linearmente com o tempo e pode ficar enorme em execuções longas (livro, seção 3.9.5).

### Garbage collection do passado causal (Algoritmo 3.14, parte 1, slide 91)

```
Implements: CausalOrderReliableBroadcast, instance crb.
Uses: ReliableBroadcast, instance rb;
      PerfectFailureDetector, instance P.

// O pseudocódigo do Algoritmo 3.13 também faz parte deste algoritmo,
// exceto o handler de Init.

upon event ⟨crb, Init⟩ do
    delivered := ∅;
    past := [];
    correct := Π;
    forall m do ack[m] := ∅;

upon event ⟨P, Crash | p⟩ do
    correct := correct \ {p};

upon exists m ∈ delivered such that self ∉ ack[m] do
    ack[m] := ack[m] ∪ {self};
    trigger ⟨rb, Broadcast | [ACK, m]⟩;

upon event ⟨rb, Deliver | p, [ACK, m]⟩ do
    ack[m] := ack[m] ∪ {p};

upon correct ⊆ ack[m] do
    forall (s', m') ∈ past such that m' = m do
        remove(past, (s', m));
```

Passo a passo: quando entrega m, o processo difunde um ACK para m por rb. Quando tem ACK de todos os corretos, pode apagar m do passado. A poda não afeta a correção, desde que a exatidão forte do detector valha; se a completude falha, no pior caso a memória demora a ser liberada (livro, seção 3.9.6). Custo: cada ACK por rb adiciona O(N²) mensagens ponto a ponto, mas os ACKs podem ser agrupados e não estão no caminho crítico da entrega.

### Waiting causal broadcast (Algoritmo 3.15, parte 1, slide 93)

```
Implements: CausalOrderReliableBroadcast, instance crb.
Uses: ReliableBroadcast, instance rb.

upon event ⟨crb, Init⟩ do
    V := [0]N;
    lsn := 0;
    pending := ∅;

upon event ⟨crb, Broadcast | m⟩ do
    W := V;
    W[rank(self)] := lsn;
    lsn := lsn + 1;
    trigger ⟨rb, Broadcast | [DATA, W, m]⟩;

upon event ⟨rb, Deliver | p, [DATA, W, m]⟩ do
    pending := pending ∪ {(p, W, m)};
    while exists (p', W', m') ∈ pending such that W' ≤ V do
        pending := pending \ {(p', W', m')};
        V[rank(p')] := V[rank(p')] + 1;
        trigger ⟨crb, Deliver | p', m'⟩;
```

Passo a passo: em vez de carregar o passado, cada mensagem carrega um relógio vetorial W. O receptor entrega quando W ≤ V, ou seja, quando já entregou tudo que precede a mensagem; depois incrementa a posição do remetente em V. A entrega pode atrasar (waiting), e é esse o preço de não carregar listas gigantes. Um único rb-deliver pode disparar a entrega de várias mensagens que estavam esperando.

### Total order broadcast baseado em consenso (Algoritmo 6.1, parte 1, slides 95 a 97)

```
Implements: TotalOrderBroadcast, instance tob.
Uses: ReliableBroadcast, instance rb;
      Consensus (multiple instances).

upon event ⟨tob, Init⟩ do
    unordered := ∅;
    delivered := ∅;
    round := 1;
    wait := FALSE;

upon event ⟨tob, Broadcast | m⟩ do
    trigger ⟨rb, Broadcast | m⟩;

upon event ⟨rb, Deliver | p, m⟩ do
    if m ∉ delivered then
        unordered := unordered ∪ {(p, m)};

upon unordered ≠ ∅ ∧ wait = FALSE do
    wait := TRUE;
    Initialize a new instance c.round of consensus;
    trigger ⟨c.round, Propose | unordered⟩;

upon event ⟨c.r, Decide | decided⟩ such that r = round do
    forall (s, m) ∈ sort(decided) do     // na ordem da lista ordenada
        trigger ⟨tob, Deliver | s, m⟩;
    delivered := delivered ∪ decided;
    unordered := unordered \ decided;
    round := round + 1;
    wait := FALSE;
```

Passo a passo: as mensagens primeiro circulam por rb e ficam num conjunto sem ordem. Cada rodada usa uma instância de consenso para decidir um conjunto de mensagens; depois todos aplicam a mesma função determinística sort e entregam nessa ordem. Como a ordem do conjunto é decidida em comum e a função de ordenação é determinística, a ordem total sai igual em todos. O slide 96 desenha isso como "cada msg do rb entregue tem id único; consenso de sequências de ids; pending", e o slide 97 lembra: "round aqui é uma instância de consenso".

## Intuição e por quês

Por que beb não tem acordo: a responsabilidade é só do transmissor. Se ele crasha no meio do envio, uns entregam e outros não (parte 1, slide 17).

Por que rb precisa de repasse: o acordo só se sustenta se quem recebeu ajuda a espalhar. Eager repassa sempre, não precisa de detector e paga O(N²). Lazy repassa só quando desconfia da origem, precisa de detector perfeito e paga O(N) no caso sem falhas.

Por que existe a variante uniforme: um processo que entrega e depois crasha pode já ter produzido efeito externo, como o lançamento do foguete do slide 61. Uniform agreement garante que os corretos só entregam quando a mensagem está garantida para todos.

Por que all-ack precisa de detector perfeito: a condição correct ⊆ ack[m] depende de saber quem são os corretos. Se um correto fosse suspeitado cedo demais, a entrega aconteceria sem que todos tivessem visto. Por isso all-ack é fail-stop e majority-ack não: o quórum de maioria substitui o conhecimento exato de quem está vivo, mas exige N > 2f.

Por que fifo usa número de sequência: a rede pode reordenar mensagens. Numerar por origem e bufferizar até o próximo número esperado resolve com poucos bytes, sem custo de mensagens.

Por que causal é mais difícil que fifo: a dependência cruza origens. Duas soluções simétricas: no-waiting manda o passado causal junto (mensagens grandes, nenhuma espera) e waiting manda um relógio vetorial e espera o passado chegar (mensagens pequenas, alguma espera).

Por que TO é consenso: decidir a ordem é decidir, a cada rodada, qual conjunto de mensagens vem a seguir. O consenso é o tijolo que resolve essa decisão. Em ambiente assíncrono com falha, o FLP mostra que consenso determinístico não existe, então TO broadcast determinístico também não existe sem hipóteses extras. Paxos e Raft adicionam detectores de líder ou sincronia parcial para ter liveness, e a safety nunca depende do tempo.

Por que gossip escala: os protocolos com ack positivo de todos sofrem de implosão de acks e não escalam para milhares ou milhões de nós (parte 2, slides 5 e 6). O gossip troca a garantia determinística por uma garantia probabilística, com fanout controlável e carga distribuída.

Por que bizantino exige N > 3f: o progresso usa N − f respostas, porque bizantinos podem não responder. Mesmo entre as N − f respostas, até f podem ser falsas, e ainda é preciso ter maioria de corretos: (N − f) − f > f, logo N > 3f. O menor N é 3f + 1, e dois quóruns de 2f + 1 se cruzam em f + 1 processos, com pelo menos um correto (parte 3, slide 41).

Por que o double echo: o ECHO de um quórum mostra que um correto viu a mensagem; o READY amplifica esse testemunho. Quando um processo vê mais de f READY, pode enviar READY, porque f + 1 testemunhos garantem que algum correto já viu o ECHO. Quando vê mais de 2f READY, entrega, porque dois conjuntos de 2f + 1 se cruzam em um correto que enviaria a mesma mensagem.

Por que minimalidade importa: multicast para grupos pequenos não pode custar o sistema inteiro. A solução trivial de formar um super-grupo com todos os destinos não escala, e é isso que a propriedade de minimalidade quer proibir (parte 4, slide 11).

## Exemplos reais

Kafka (replicação e ISR). Cada partição tem um líder e seguidores que buscam o log. O líder mantém o conjunto ISR (in-sync replicas) e avança o high watermark quando os membros do ISR replicaram a mensagem; com acks=all o produtor espera essa confirmação, e com min.insync.replicas o ack exige um mínimo de réplicas. O offset é o número de sequência que dá ordem total por partição. Mecanismo: replicação primário-seguidor com confirmação de todos os membros do ISR, um all-ack de subconjunto, mais a ordem fifo do log. O controle de quais réplicas estão no ISR é a parte que faz o papel do detector de falhas.

ZooKeeper e ZAB (ordem total). O estado replicado recebe atualizações em ordem total. O líder propõe cada transação com um zxid, que combina época e contador, e a transação é commitada quando um quórum de maioria confirma. Clientes têm garantia fifo por sessão e o sistema inteiro tem ordem total das escritas. Mecanismo: sequenciador fixo (o líder) mais quórum de maioria, exatamente o padrão de total order broadcast da taxonomia do survey.

Raft (ordem total). O log replicado é a ordem: o índice da entrada é a posição, a entrada é commitada quando uma maioria a replica, e a eleição de líder usa termos. É um total order broadcast com consenso embutido, usado em etcd, Consul, TiKV e no modo KRaft do Kafka. Mecanismo: destino-acordo sobre o conjunto de mensagens por rodada, com líder e quórum de maioria.

Cassandra e Dynamo (gossip e read repair). O gossip propaga estado de membros, com heartbeat e versão por nó. O read repair acontece na leitura: o coordenador consulta as réplicas e reescreve as versões velhas. Há hinted handoff para falhas temporárias e anti-entropy com Merkle trees no Cassandra. O Dynamo usa relógios vetoriais para detectar conflitos e quóruns ajustáveis, inclusive com sobreposição imperfeita. Mecanismo: disseminação epidêmica para membros e reparo sob demanda para dados. Não é difusão confiável nem ordem total: a consistência é eventual.

Bitcoin (gossip). Transações e blocos são espalhados por flooding para os vizinhos, com mensagens do tipo inv e getdata. Não há garantia de entrega nem ordem: nós podem ter visões diferentes e acontecem forks e reorganizações. A ordem emerge da prova de trabalho e da cadeia com mais trabalho acumulado. Mecanismo: gossip sem confiabilidade determinística; a "ordem total" do Bitcoin é probabilística e não é um TO broadcast no sentido do livro.

libp2p e Ethereum devp2p. O devp2p propaga blocos e transações para um subconjunto de pares, e a beacon chain usa gossipsub, que mantém meshes por tópico com grau alvo, heartbeat, mensagens IHAVE e IWANT e um fanout para tópicos fora do mesh. O discovery usa discv4 e discv5. Mecanismo: gossip push-pull com fanout e mesh, o que permite cobertura rápida sem ack de todos.

IP multicast e PGM. O modelo de host group usa IGMP para entrar e sair de grupos, e o roteamento multicast constrói árvores de distribuição, como PIM-SM com rendezvous point ou árvores por origem no DVMRP e MOSPF. Multicast confiável com NAK, como o PGM, evita a implosão de acks: quem perde dados pede reparo, os NAKs são suprimidos e o reparo pode ser local. O SRM usa a mesma ideia com timers aleatórios para supressão. Mecanismo: árvore de distribuição mais reparo sob demanda por NAK.

IS-IS e OSPF. Roteadores inundam LSAs com números de sequência e aging, e cada um reconstrói a topologia. É um flooding com ordem fifo por origem, o mesmo padrão do logged best-effort broadcast que o deck pulou.

Spread e Totem. São toolkits de multicast em grupo usados em aplicações que precisam de ordem causal ou de "agreed order" (ordem total). O Totem é token-based e pertence à classe privilege-based da taxonomia. Mecanismo: multicast com ordem, em grupos, com um token ou sequenciador decidindo a ordem.

Consul e Serf. O Serf usa gossip no estilo SWIM para membership e detecção de falhas, enquanto o Consul usa Raft para o estado consistente. Mecanismo: epidêmico para membership, total order broadcast para o log.

## Conexões com outros módulos

Módulo 02 (módulos e especificações): a interface request e indication e a composição em camadas vêm de lá. Todo algoritmo deste módulo é escrito como um módulo que usa outros módulos.

Módulos 03 e 04 (relógios físicos e lógicos): a relação happened-before é a base da ordem causal, e o relógio vetorial do waiting causal broadcast é o mesmo mecanismo dos relógios lógicos.

Módulo 06 (sincronia e assincronia): lazy rb e all-ack urb precisam de detector perfeito, que embute hipóteses de tempo. Eager rb e majority-ack urb não precisam. É a escolha de modelo que decide o custo e as hipóteses.

Módulo 07 (FLP): o total order broadcast é equivalente ao consenso. Como consenso determinístico é impossível no modelo assíncrono com falha, o broadcast atômico herda a mesma impossibilidade. É a resposta da questão 9 da lista.

Módulo 08 (detectores de defeitos): o detector perfeito P aparece no lazy rb, no all-ack urb e no garbage collection do passado causal. Nenhum algoritmo deste módulo usa detector eventual.

Módulo 09 (modelo de sistema): beb, rb eager e majority-ack urb rodam em fail-silent; lazy rb e all-ack urb rodam em fail-stop; a difusão bizantina roda em fail-arbitrary com links autenticados. Quóruns de maioria e quóruns bizantinos vêm de lá.

Módulo 11 (consenso): TO broadcast é consenso mais rb. A equivalência vale nos dois sentidos: dá para construir consenso a partir de TO broadcast, entregando propostas por broadcast e decidindo pela primeira mensagem entregue.

Módulo 12 (Paxos e Raft): são implementações práticas de total order broadcast com consenso, líder e quóruns de maioria.

Módulo 13 (variações de consenso): o acordo uniforme do URB é o mesmo conceito do consenso uniforme, aplicado a mensagens em vez de valores decididos.

Módulo 14 (PBFT): as fases do PBFT vêm do double echo bizantino, com quóruns de 2f + 1 sobre N = 3f + 1.

Módulo 15 (exercícios): a lista de broadcast tem 12 questões e cobre exatamente as partes 1, 2 e 3 deste módulo.

## Pegadinhas e erros comuns

- Achar que RB1 é igual a BEB1. No livro, RB1 só exige que o transmissor correto entregue a própria mensagem. O slide 20 simplifica. O efeito forte vem de RB4.
- Achar que agreement é safety. No livro, o acordo de rb é liveness e pode ser satisfeito por uma execução em que ninguém entrega nada (parte 1, slide 47).
- Achar que lazy rb funciona sem detector perfeito. Ele depende da completude de P para repassar mensagens de origens que crasharam.
- Achar que eager rb é barato. Cada entrega dispara um novo broadcast, então o custo é O(N²).
- Achar que trocar beb por rb dentro do lazy ou do eager dá URB. Não dá: o processo pode entregar antes de repassar, e é justamente isso que a uniformidade proíbe.
- Esquecer as hipóteses do URB. All-ack exige detector perfeito; majority-ack exige N > 2f. Sem elas, o acordo uniforme cai.
- Errar o custo do all-ack. No melhor caso são dois passos e N² mensagens; com crashes em sequência, até N+1 passos.
- Confundir agreement com uniform agreement. A diferença é o que acontece quando um processo entrega e depois falha.
- Achar que FIFO ordena tudo. FIFO só ordena mensagens da mesma origem.
- Achar que causal implica ordem total. Causal ordena dependências; mensagens concorrentes podem sair em ordens diferentes.
- Errar a direção da implicação entre causal e FIFO. Causal implica FIFO, porque a condição (a) da relação causal é o caso da mesma origem. O contrário não vale.
- Esquecer que TO é ortogonal a causal e FIFO. Um TO pode entregar mensagens de uma origem fora de ordem.
- Confundir no-waiting com waiting. No-waiting carrega o passado junto e não espera; waiting carrega relógio vetorial e espera. O trade-off é tamanho de mensagem contra latência.
- Achar que o garbage collection do passado causal é de graça. Cada ACK vai por rb e custa O(N²) mensagens ponto a ponto, ainda que fora do caminho crítico.
- Achar que gossip garante entrega. PB1 é probabilística: um processo pode nunca ser escolhido, e aumentar k e R reduz a probabilidade sem zerá-la (parte 2, slide 12).
- Achar que fanout alto é sempre melhor. Fanout alto aumenta a cobertura e reduz rodadas, mas aumenta a redundância e a carga por processo.
- Trocar as fases do lazy probabilistic. A primeira fase é push (dissemina), a segunda é pull (pede o que faltou). O pedido é menor que o dado, e o timeout aceita a perda e pula o gap.
- Achar que autenticação resolve bizantino. Ela impede forjar mensagens de processos corretos, mas um transmissor falho pode assinar mensagens diferentes para processos diferentes. Sem quórum, os corretos entregam coisas diferentes (parte 3, slide 15).
- Achar que BCB garante entrega de todos. Com transmissor falho, um processo correto pode não entregar nada; quem entrega entrega a mesma mensagem (parte 3, slide 19).
- Confundir os limites bizantinos. BCB e BRB exigem N > 3f; o quórum de ECHO é maior que (N+f)/2; o READY amplifica com mais de f e entrega com mais de 2f.
- Achar que existe URB bizantino. No modelo arbitrário não se definem variantes uniformes, porque nada se pode garantir sobre as ações de um bizantino.
- Achar que multicast é broadcast com menos destinatários. Com grupos sobrepostos, a ordem precisa de propriedades específicas: local, pairwise ou global total order.
- Achar que strong minimality é sempre desejável. Ela proíbe sequenciadores e árvores de propagação; na prática, aceita-se um conjunto pequeno de processos externos.
- No Skeen, esquecer que o timestamp final é o máximo dos locais e que a entrega exige verificar as mensagens ainda não entregues.

## Resumo de bolso

- Broadcast é um para todos; multicast é um para um subconjunto, com Dest(m) variável e possivelmente sobreposto (parte 4, slide 7).
- BEB: validade, não duplicação, não criação. Sem acordo quando a origem falha (Módulo 3.1).
- RB: BEB mais agreement. Lazy com detector perfeito, custo O(N) sem falhas; eager sem detector, custo O(N²) (Algoritmos 3.2 e 3.3).
- URB: agreement uniforme, que vale até para quem entrega e depois falha. All-ack com detector perfeito; majority-ack com N > 2f (Algoritmos 3.4 e 3.5).
- FIFO: número de sequência por origem e buffer no receptor (Algoritmo 3.12).
- Causal: m1 → m2 quando mesma origem em ordem, quando um processo entrega m1 e depois difunde m2, ou por transitividade. No-waiting carrega o passado; waiting usa relógio vetorial e espera (Algoritmos 3.13 e 3.15).
- Causal implica FIFO. Causal não é total. TO é ortogonal a causal e FIFO.
- TO broadcast é rb mais consenso: rodadas de consenso decidem conjuntos de mensagens, e sort determinístico dá a ordem (Algoritmo 6.1).
- TO broadcast é equivalente a consenso. No modelo assíncrono com falha, o FLP torna o broadcast atômico determinístico impossível sem hipóteses extras.
- Gossip: k é o fanout, R é a profundidade em rodadas. pInf1R = k/N; d = (N−f)/N; I_R = I_{R−1} + (N − I_{R−1})·d·pInf1R; E1 = 1 − (1 − pInf1R)^R; E2 = 1 − (1 − pInf1R)^(Σ I) (parte 2, slides 13 a 15).
- No exemplo do slide, N = 100, k = 10, f = 25: pInf1R = 0,1, d = 0,75, I1 = 8,425, I2 = 15,25, I3 = 21,606; E2 chega a 0,63 em duas rodadas e a 0,9921 em quatro (parte 2, slides 17 a 22).
- Lazy probabilistic: push na primeira fase, pull na segunda; timeout pula o gap e aceita a perda (parte 2, slide 23).
- Bizantino: fail-arbitrary, links autenticados, quóruns com N > 3f, menor N = 3f + 1, quórum de 2f + 1, interseção de f + 1 com ao menos um correto (parte 3, slide 41).
- BCB: validade, não duplicação (no máximo uma mensagem), integridade, consistência. Com origem falha, alguns corretos podem não entregar (Módulo 3.11).
- BRB: BCB mais totality. Com origem falha, ou todos os corretos entregam a mesma mensagem, ou ninguém entrega (Módulo 3.12).
- Authenticated echo: dois rounds, SEND e ECHO, entrega com mais de (N+f)/2 ECHOs. Signed echo: três rounds, O(N) mensagens. Double echo: SEND, ECHO, READY, entrega com mais de 2f READYs (Algoritmos 3.16, 3.17 e 3.18).
- Multicast com grupos sobrepostos: local total order é a mais fraca, pairwise é mais forte, global exige a relação < acíclica. Strong minimality: só sender(m) e Dest(m) participam (parte 4, slides 8 a 11).
- Taxonomia de ordenação: fixed sequencer, moving sequencer, privilege-based, communication history, destinations agreement (parte 4, slides 12 a 17).
- Skeen é destinations agreement do tipo acordo sobre número de sequência: timestamp local, timestamp final igual ao máximo, entrega quando nenhuma mensagem pendente pode vir antes (parte 4, slide 19).

## Perguntas de autoavaliação (12 a 20 perguntas, cada uma com resposta curta logo abaixo)

1. Descreva sucintamente as diferenças de propriedades entre BEB, RB e URB.
   R: BEB tem validade, não duplicação e não criação, mas nenhum acordo quando a origem falha. RB acrescenta agreement (se um correto entrega, todo correto entrega). URB troca agreement por uniform agreement, que vale mesmo para quem entrega e depois falha (parte 1, slides 10, 19 e 28).

2. Qual a diferença de estratégia entre lazy e eager reliable broadcast? E a diferença de custo?
   R: Lazy repassa só quando detecta a falha da origem e usa detector perfeito; eager repassa toda mensagem imediatamente e não usa detector. Lazy custa O(N) sem falhas e cresce com as falhas; eager custa O(N²) sempre (parte 1, slides 47, 51, 52 e 58).

3. Argumente que o lazy reliable broadcast satisfaz o acordo regular.
   R: Todo processo repassa as mensagens da origem quando P anuncia o crash dela. Se um correto entregou m, então algum processo recebeu m por beb antes do crash e o repassará; pela validade do beb e pela completude do detector, todo correto acaba recebendo m (parte 1, slide 50).

4. Que estratégia ou cuidado adicional os algoritmos de URB adotam?
   R: Só entregam quando a mensagem já foi vista por todos os corretos (all-ack com detector perfeito) ou por uma maioria (majority-ack com N > 2f). Assim, ninguém entrega algo que os corretos podem não vir a entregar (parte 1, slides 61, 63 e 69).

5. Argumente que o majority-ack URB satisfaz o acordo uniforme.
   R: Quem entrega viu m de mais de N/2 processos. Como a maioria é correta, ao menos um correto está nessa maioria, logo algum correto beb-broadcast m; por BEB1, todo correto beb-deliver m e, pela observação de que quem beb-deliver acaba urb-deliver, todos os corretos entregam m (parte 1, slides 71 e 72).

6. Qual a estratégia do garbage collection do passado causal? Qual o custo?
   R: Cada processo difunde um ACK por rb quando entrega m; quando tem ACK de todos os corretos, remove m do passado. O custo é O(N²) mensagens ponto a ponto por ACK disseminado, que podem ser agrupados e ficam fora do caminho crítico (parte 1, slide 91).

7. O broadcast causal sempre obedece ordem FIFO? E o contrário?
   R: Causal implica FIFO, porque a condição "mesma origem, difusão em ordem" é um caso particular da relação causal. FIFO não implica causal: mensagens de origens diferentes com dependência causal podem ser entregues fora de ordem (parte 1, slide 88).

8. Compare as duas estratégias de construção do broadcast causalmente ordenado.
   R: No-waiting anexa o passado causal a cada mensagem e entrega sem esperar, mas as mensagens crescem com o tempo. Waiting envia um relógio vetorial e espera a mensagem ficar elegível (W ≤ V), mantendo mensagens pequenas ao custo de latência (Algoritmos 3.13 e 3.15).

9. Discuta a dificuldade de construir broadcast atômico em ambiente assíncrono com falha.
   R: Ordenar mensagens é decidir, em cada rodada, o próximo conjunto, então TO broadcast é equivalente a consenso. No modelo assíncrono com falha, o FLP mostra que consenso determinístico não existe. Soluções práticas precisam de detector de falhas com hipóteses de tempo (Paxos, Raft), de aleatoriedade, ou de enfraquecer a garantia (parte 1, slides 96 e 97; módulo 07).

10. Cite vantagens e desvantagens de algoritmos gossip em relação à difusão confiável.
    R: Vantagens: escala para muitos nós, não sofre implosão de acks, distribui carga e usa mensagens de reparo pequenas. Desvantagens: a validade é probabilística (PB1, ε > 0), não há garantia determinística, há redundância de mensagens e pode haver atraso maior (parte 2, slides 4 a 6, 12 e 26).

11. Exemplifique comportamentos de um originador bizantino na difusão consistente bizantina.
    R: Ele pode enviar SEND com mensagens diferentes para processos diferentes, enviar ECHO contraditório, omitir respostas, atrasar mensagens, forjar mensagens em nome de outros se não houver autenticação, ou simplesmente parar. Por isso a consistência exige quórum e o limite N > 3f (parte 3, slides 7, 15 e 20).

12. Qual a diferença de garantias entre BCB e BRB?
    R: BCB garante consistência: quem entrega, entrega a mesma mensagem, mas com origem falha alguns corretos podem não entregar nada. BRB acrescenta totality: se algum correto entrega, todo correto entrega alguma mensagem, o que dá o efeito de acordo de um rb (parte 3, slides 19 e 30).

13. Por que o gossip não zera a probabilidade de um processo ficar sem a mensagem?
    R: Porque os alvos são escolhidos ao acaso. Pode existir um processo nunca escolhido, ou todos os primeiros infectados escolherem os mesmos k alvos. Aumentar k e R reduz a probabilidade, mas nunca a anula com parâmetros fixos (parte 2, slides 11 e 12).

14. Por que o double echo usa dois limiares diferentes?
    R: O ECHO com mais de (N+f)/2 prova que um correto viu a mensagem e autoriza enviar READY. O READY com mais de f indica que algum correto enviou READY, o que espalha o testemunho. O READY com mais de 2f autoriza a entrega, porque dois conjuntos de 2f + 1 se cruzam em um correto (parte 3, slides 31 e 32).

15. O que é minimalidade (genuinidade) e por que a solução trivial de super-grupo não serve?
    R: Strong minimality diz que a execução do algoritmo para m envolve só sender(m) e os processos de Dest(m). A solução de formar um super-grupo com a união dos destinos difunde para todos e descarta depois, o que não escala (parte 4, slide 11).

16. Como o Skeen decide a ordem e quando pode entregar uma mensagem?
    R: Cada destino atribui um timestamp local e o timestamp final é o máximo dos locais. A mensagem pode ser entregue quando nenhuma outra mensagem ainda não entregue pode receber um timestamp menor, checando as mensagens em final e em local (parte 4, slide 19).
