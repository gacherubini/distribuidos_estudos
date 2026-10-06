# Módulo 11 - Consenso: problemas, especificações e algoritmos

## O que este módulo cobre

O deck (114 slides) segue o capítulo 5 do livro de Cachin, Guerraoui e Rodrigues. Ele define o problema, separa consenso regular de uniforme, apresenta os algoritmos fail-stop com detector perfeito e constrói o consenso uniforme no modelo fail-noisy com detector eventualmente perfeito, pela estrutura de épocas (epoch change mais epoch consensus) e pelo leader-driven consensus, que é uma formulação modular do Paxos (livro, notas do capítulo 5). Todas as citações (slide N) se referem ao PDF de 114 páginas deste deck.

Roteiro: definição e tópicos (slides 3 a 6); motivação e suposições (slides 8 a 16); C1 a C4, regular e uniforme (slides 17 a 20); modelo fail-stop (slides 21 e 22); flooding e hierárquico (slides 23 a 45); versões uniformes (slides 46 a 58); fail-noisy e Ω (slides 59 a 62); épocas (slides 63 a 93); leader-driven, terminação e uniformidade (slides 97 a 100); consenso logado (slides 101 a 111); replicação de máquina de estados (slides 113 e 114).

O deck lista o rotating coordinator nos tópicos (slide 3) e não o desenvolve. Este README cobre o algoritmo a partir da solução do Exercício 5.7 do livro, marcando a origem. O deck não trata consenso bizantino nem randomizado; os pontos de contato aparecem no fim.

## Conceitos e definições

### O problema (slides 4, 5 e 6)

Um conjunto de processos precisa decidir um entre os valores propostos por eles, e todos os corretos devem adotar o mesmo valor. A abstração tem dois eventos: a requisição `⟨c, Propose|v⟩`, com que um processo propõe o valor privado v, e a indicação `⟨c, Decide|v⟩`, com que ele aprende o valor decidido. O ato de propor é local; a partir dele os processos trocam mensagens. O deck assume que todos os processos corretos propõem valores (slide 5). O valor decidido sai do conjunto de propostas, então o protocolo não inventa valores.

O slide 14 lista as intuições das tentativas de solução: replicar valores, aplicar uma função determinística distribuída de escolha, ou ter um líder que recolhe valores, decide e informa. O slide 15 aponta as duas dificuldades: evitar que processos tenham conjuntos diferentes de valores para aplicar à função de escolha, e tratar a falha do líder no meio da escolha. Apesar da definição simples, consenso não é trivial: o FLP mostra que não existe algoritmo determinístico no modelo assíncrono com falha de parada, nem que seja uma só (slide 4).

### Consenso regular (slide 6, Módulo 5.1)

| Propriedade | Enunciado |
| --- | --- |
| C1 Termination | todo processo correto eventualmente decide algum valor |
| C2 Validity | se um processo decide v, então v foi proposto por algum processo |
| C3 Integrity | nenhum processo decide duas vezes |
| C4 Agreement | dois processos corretos não decidem valores diferentes |

Terminação e integridade juntas implicam que cada processo decide no máximo uma vez (slide 17). Validade garante que o processo de consenso não inventa um valor. Acordo é a característica principal: quaisquer dois processos corretos que decidem, decidem o mesmo valor.

### Consenso uniforme (slides 19, 20 e 47, Módulo 5.2)

A variante uniforme troca C4 por UC4 e mantém o resto: UC1 a UC3 iguais a C1 a C3, e UC4 Uniform agreement, que diz que dois processos quaisquer não decidem valores diferentes. A diferença é o alcance do acordo: no regular a restrição vale para processos corretos, no uniforme vale para todo processo, inclusive os que decidem e depois falham. O slide 18 mostra a execução que motiva a variante: um processo decide e falha, e os demais decidem outro valor, o que o acordo regular permite e o uniforme proíbe. Nenhum dos algoritmos regulares mostrados antes garante uniformidade, porque um processo pode decidir cedo demais, sem que a decisão tenha sido vista por processos suficientes (livro, Seção 5.2.1).

### Rank, hierarquia e rounds (slides 37, 38 e 41)

O algoritmo hierárquico usa `rank()`: um número único entre 1 e N para cada processo, com rank 1 mais importante que rank N. Em cada round i, o processo com `rank = i` é o líder do round e tenta impor seu valor. Processos de rank mais importante decidem primeiro; os demais adotam o valor de quem já decidiu ou esperam a vez.

### Época (slides 63, 76 e 77)

No modo fail-noisy o consenso é organizado em épocas. Época é o período em que um líder tenta coordenar para chegar ao consenso; epoch change acontece toda vez que o líder pode ter falhado; epoch consensus é a tentativa de chegar ao consenso dentro de uma época. Cada época é identificada por um par (timestamp, líder). Ao iniciar uma época nova, os processos abortam a atual e invocam a próxima, mesmo que algum processo já tenha decidido na época corrente, fixando o valor da época anterior se houver. Subconjuntos de processos em épocas com líderes diferentes são possíveis por um tempo (slide 77).

Termos equivalentes em outros protocolos, para a questão 12 da lista: época no leader-driven, ballot no Paxos e termo no Raft identificam uma tentativa de consenso com um líder e impedem confusão entre tentativas antigas e novas.

### Modelos de sistema (slides 22, 59 e 64)

- fail-stop: falha de parada, canais confiáveis e detector perfeito P. Os algoritmos fail-stop assumem detector perfeito e f < N, ou seja, pelo menos um processo correto (slide 22).
- fail-noisy: detector eventualmente perfeito, que pode cometer erros e depois corrigi-los. O consenso por épocas assume maioria de processos corretos, N > 2f (slide 64).
- fail-recovery: processos caem e voltam; o deck fecha com consenso logado (slides 101 a 111).

## Especificações e propriedades

### Detector de líder eventual Ω (slides 60 e 62, Módulo 2.9)

A interface tem o evento `⟨Ω, Trust|p⟩`, que indica que p é confiado como líder.

- ELD1 Eventual accuracy: existe um instante após o qual todo processo correto confia em algum processo correto.
- ELD2 Eventual agreement: existe um instante após o qual dois processos corretos não confiam em processos corretos diferentes.

Antes da estabilização, líderes podem mudar de forma arbitrária e vários processos podem ser líderes ao mesmo tempo. O deck mostra a implementação a partir de ◇P no Algoritmo 2.8, Monarchical Eventual Leader Detection: o líder é o processo não suspeitado de maior rank, e mortes na família real não são definitivas, porque uma suspeita pode ser restaurada (slides 60 e 62).

### Epoch change (slides 75 e 76, Módulo 5.3)

- EC1 Monotonicity: se um processo correto inicia uma época (ts, ℓ) e depois inicia (ts', ℓ'), então ts' > ts.
- EC2 Consistency: se um processo correto inicia a época (ts, ℓ) e outro inicia (ts', ℓ') com ts = ts', então ℓ = ℓ'.
- EC3 Eventual leadership: existe um instante após o qual todo processo correto já iniciou alguma época e não inicia mais nenhuma, e a última época iniciada em todos é a época (ts, ℓ), com ℓ correto.

EC1 impede voltar no tempo. EC2 garante que um timestamp identifica uma única tentativa e um único líder: os timestamps são particionados entre os N processos, porque cada um começa com `ts := rank(self)` e incrementa de N em N, então dois processos nunca emitem o mesmo timestamp (slide 75). EC3 é a promessa de progresso: cedo ou tarde o detector estabiliza e todos iniciam a mesma época, liderada por um processo correto.

### Epoch consensus (slides 84, 87, 89, 90 e 91, Módulo 5.4)

- EP1 Validity: se um processo correto ep-decide v, então v foi ep-proposto pelo líder ℓ' de alguma época com timestamp ts' ≤ ts.
- EP2 Uniform agreement: dois processos não ep-decidem valores diferentes.
- EP3 Integrity: todo processo correto ep-decide no máximo uma vez.
- EP4 Lock-in: se um processo correto ep-decidiu v em uma época com timestamp ts' < ts, então nenhum processo correto ep-decide um valor diferente de v.
- EP5 Termination: se o líder ℓ é correto, ep-propôs um valor, e nenhum processo correto aborta a época, então todo processo correto eventualmente ep-decide algum valor.
- EP6 Abort behavior: quando um processo correto aborta uma época, ele eventualmente completa o abort; e ele completa o abort somente se a época foi abortada por algum processo correto.

O epoch consensus é parecido com consenso, mas é apenas uma tentativa: pode não terminar e pode ser abortado, e a decisão só acontece com líder correto (slide 87). EP5 enfraquece a terminação de propósito. A terminação do consenso de mais alto nível vem de EC3, não de EP5. EP1 estende os valores possíveis de decisão aos propostos em épocas anteriores, porque o líder de uma época pode adotar o valor gravado por uma época anterior. EP4 é a propriedade nova e explícita de ligação entre épocas: se alguém já decidiu v em uma época anterior, só v pode ser decidido de agora em diante.

### Relação entre consenso regular e uniforme

Um algoritmo de consenso uniforme também é um algoritmo de consenso regular, porque UC4 implica C4 (o acordo uniforme fala de todos os processos, o regular só dos corretos). O contrário não vale para os algoritmos fail-stop apresentados. O preço da uniformidade aparece nas contas dos slides 54 e 55: o flooding regular decide na primeira rodada sem falhas, e o flooding uniforme roda N rodadas mesmo sem falhas. No livro, a solução do Exercício 5.3 mostra que a rodada extra é necessária: com dois processos, não dá para decidir em uma rodada só sem violar o acordo uniforme.

No modelo fail-noisy a relação muda de sentido: qualquer algoritmo fail-noisy que resolve consenso resolve consenso uniforme (slide 99; livro, Exercício 5.5 e solução). A razão é que um processo correto permanentemente suspeitado é indistinguível de um processo que caiu. Se houvesse execução em que p decide v, q decide w e p cai, a mesma execução com p apenas lento e falsamente suspeitado para sempre violaria até o acordo regular. Logo a suposição do modelo já força a uniformidade.

### Detectores e solucionabilidade

| Detector | Modelo onde aparece | Força | Falhas toleradas |
| --- | --- | --- | --- |
| P, detector perfeito | fail-stop | completude forte e exatidão forte | f < N |
| ◇P, eventualmente perfeito | fail-noisy | completude forte e exatidão forte eventual | N > 2f nos algoritmos por épocas |
| Ω, líder eventual | fail-noisy | ELD1 e ELD2 | N > 2f |

Relações: Ω é implementável a partir de ◇P pelo Algoritmo 2.8, e P implementa Ω trivialmente pelo esquema monárquico. P é estritamente mais forte que ◇P, e ◇P é estritamente mais forte que Ω (módulo 08). Com P, consenso tolera qualquer número de falhas, desde que reste um processo correto. Com as classes eventuais, inclusive ◇P e Ω, consenso exige maioria de processos corretos: sem maioria, duas metades podem decidir valores diferentes, cada uma sem distinguir a outra de um grupo caído (livro, Exercício 5.6). O resultado de Chandra, Hadzilacos e Toueg citado na disciplina diz que o detector mais fraco para consenso com maioria é ◇W, com Ω equivalente nesse cenário (módulo 08).

## Algoritmos (pseudocódigo fiel aos slides + explicação passo a passo)

### Algoritmo 5.1: Flooding Consensus (slides 26, 28 a 32)

Regular, falhas de parada, usa BestEffortBroadcast (beb) e PerfectFailureDetector (P).

```
upon event ⟨c, Init⟩ do
    correct := Π;
    round := 1;
    decision := ⊥;
    receivedfrom := [∅]N;
    proposals := [∅]N;
    receivedfrom[0] := Π;
upon event ⟨P, Crash|p⟩ do
    correct := correct ∩ {p};
upon event ⟨c, Propose|v⟩ do
    proposals[1] := proposals[1] ∪ {v};
    trigger ⟨beb, Broadcast| [PROPOSAL, 1, proposals[1]]⟩;
upon event ⟨beb, Deliver|p, [PROPOSAL, r, ps]⟩ do
    receivedfrom[r] := receivedfrom[r] ∪ {p};
    proposals[r] := proposals[r] ∪ ps;
upon correct ⊆ receivedfrom[round] ∧ decision = ⊥ do
    if receivedfrom[round] = receivedfrom[round − 1] then
        decision := min(proposals[round]);
        trigger ⟨beb, Broadcast| [DECIDED, decision]⟩;
        trigger ⟨c, Decide| decision⟩;
    else
        round := round + 1;
        trigger ⟨beb, Broadcast| [PROPOSAL, round, proposals[round − 1]]⟩;
upon event ⟨beb, Deliver|p, [DECIDED, v]⟩ such that p ∈ correct ∧ decision = ⊥ do
    decision := v;
    trigger ⟨beb, Broadcast| [DECIDED, decision]⟩;
    trigger ⟨c, Decide| decision⟩;
```

Passo a passo:

1. Cada processo guarda por rodada o conjunto `proposals[r]` de propostas vistas e o conjunto `receivedfrom[r]` de quem mandou mensagem com aquele número de rodada. `receivedfrom[0] := Π` serve de referência para a rodada 1.
2. Ao propor, o processo coloca o valor em `proposals[1]` e faz beb-broadcast do conjunto inteiro que conhece, não só do próprio valor. Ao receber, faz merge do conjunto recebido e registra o remetente.
3. Um round termina quando `correct ⊆ receivedfrom[round]`, isto é, quando o processo recebeu mensagens da rodada de todos que o detector ainda não detectou como falhos (slide 25).
4. A decisão acontece quando o conjunto de remetentes da rodada é igual ao da rodada anterior. Se as mensagens de um mesmo conjunto chegaram em duas rodadas consecutivas, todas as mensagens de quem avançou para a rodada atual chegaram, logo o conjunto acumulado está completo (livro, Seção 5.1.2).
5. Decide quem encontra essa estabilidade, aplicando uma função determinística combinada antes. O algoritmo usa `min`, o que exige ordem total conhecida sobre os valores. Quem decide faz beb-broadcast de `[DECIDED, decision]`; quem entrega de um processo ainda em `correct` adota o valor e também propaga a decisão. A guarda `p ∈ correct` é essencial: aceitar `DECIDED` de um processo detectado como falho permitiria adotar um valor que os demais já não podem considerar, e isso quebra o acordo (livro, solução do Exercício 5.1).
6. Se um processo detecta uma falha no meio da rodada, ele pode ter um conjunto diferente dos outros, porque o falho pode ter enviado para alguns e não para ele. Por isso avança mais uma rodada e só decide quando o conjunto de remetentes repete (slide 29).

Exemplo do livro, Figura 5.1 (slide 31): p faz broadcast da proposta na rodada 1 e cai; só q vê. Como q ouviu de todos na rodada 1 e esse conjunto é igual ao de partida, q decide `min` e o valor é w. r e s detectam a falha, não decidem na rodada 1 e avançam; se decidissem com o conjunto da rodada 1, decidiriam x. Como q disseminou `DECIDED`, r e s decidem w quando a mensagem chega.

Correção (slide 32 e livro): validade e integridade vêm do algoritmo e das propriedades do broadcast. A terminação vem de três fatos: quem não decide avança de rodada pela completude forte do detector; cada rodada extra exige a falha de pelo menos um processo; o sistema tem N processos. Logo todos decidem até a rodada N. O acordo segue o slide 32: se p_j decide depois de receber mensagens nas rodadas r-1 e r do mesmo subconjunto, um processo que mandou nos dois rounds não falhou entre eles, e todos recebem a primeira mensagem; quem não recebeu ou detecta a falha e avança, recebendo depois a decisão de p_j.

Desempenho (slides 33 e 34): sem falhas, termina em 1 rodada. No pior caso, N rodadas, quando N-1 processos falham em sequência. Cada rodada troca O(N^2) mensagens, porque cada um dos N processos faz um beb-broadcast para os outros N-1. A rodada de decisão custa O(N^2) e o pior caso total é O(N^3).

### Algoritmo 5.2: Hierarchical Consensus (slides 41 a 45)

Regular, falhas de parada, usa beb e P.

```
upon event ⟨c, Init⟩ do
    detectedranks := ∅;
    round := 1;
    proposal := ⊥; proposer := 0;
    delivered := [FALSE]N;
    broadcast := FALSE;
upon event ⟨P, Crash|p⟩ do
    detectedranks := detectedranks ∪ {rank(p)};
upon event ⟨c, Propose|v⟩ such that proposal = ⊥ do
    proposal := v;
upon round = rank(self) ∧ proposal ≠ ⊥ ∧ broadcast = FALSE do
    broadcast := TRUE;
    trigger ⟨beb, Broadcast| [DECIDED, proposal]⟩;
    trigger ⟨c, Decide| proposal⟩;
upon round ∈ detectedranks ∨ delivered[round] = TRUE do
    round := round + 1;
upon event ⟨beb, Deliver|p, [DECIDED, v]⟩ do
    r := rank(p);
    if r < rank(self) ∧ r > proposer then
        proposal := v;
        proposer := r;
        delivered[r] := TRUE;
```

Passo a passo:

1. No round i, quem decide e transmite é o processo de rank i. Um processo avança de round quando o rank do round está em `detectedranks` (o líder caiu) ou quando já entregou a decisão daquele rank (`delivered[round] = TRUE`).
2. Ao receber `DECIDED` de um rank mais importante que o seu e mais importante que o último que já impôs um valor (`r > proposer`), o processo adota aquele valor. Mensagens de ranks menos importantes são ignoradas.
3. Quando o round chega ao próprio rank e o processo tem proposta, ele decide unilateralmente e faz broadcast de `DECIDED`. Se o rank 1 é correto, impõe seu valor na rodada 1; se falha, o rank 2 correto assume, e assim por diante (slide 38).

O caso central é o líder que falha depois de mandar algumas mensagens `DECIDED` (slides 39 e 40). Suponha que p (rank 1) manda `DECIDED` para r (rank 3), mas q (rank 2) não recebe e detecta a falha de p. q não pode simplesmente impor seu valor, porque r já adotou o de p e poderia decidir diferente. O algoritmo resolve com a espera: r não decide no round de p enquanto não ouvir de q. Ele espera que q sinalize a decisão ou falhe, e assim sucessivamente para os ranks menos importantes. Se q é correto, q decide no round 2 e r adota a decisão de q, que já tinha adotado o valor de p. A regra `r > proposer` garante que uma mensagem de p atrasada demais é ignorada: se r já adotou um valor de rank mais importante, ele não volta atrás (livro, Figura 5.2).

Correção (slides 43 e 45 e livro): validade e integridade saem direto do algoritmo e do beb. A terminação usa completude forte do detector e validade do beb: ninguém fica bloqueado indefinidamente em um round e todo correto chega ao round `rank(p)` e decide ali. O acordo: seja p o correto de rank mais importante que decide v; todo processo de rank menos importante também decide v. Se p é correto, ninguém o detecta, e todos esperam por v e o adotam. Se p falha, o próximo da hierarquia assume: quem recebeu a mensagem de p adotou v e repete a decisão; quem não recebeu impõe o próprio valor e os demais seguem. Em qualquer caso os corretos adotam o mesmo valor.

Desempenho (slides 37 e 45): menos mensagens que o flooding e um processo pode decidir sem trocar mensagens de proposta, mas são N passos de comunicação mesmo sem falhas. Cada round troca O(N) mensagens. A primeira decisão sai no round do correto de rank mais importante, o que é no máximo f+1 quando f processos de rank melhor falharam. Otimização citada: ranks menores não precisam mandar mensagem para ranks maiores, porque estes ignoram essas mensagens.

### Algoritmo 5.3: Flooding Uniform Consensus (slides 52 a 55)

Uniforme, falhas de parada, usa beb e P.

```
upon event ⟨uc, Init⟩ do
    correct := Π;
    round := 1;
    decision := ⊥;
    proposalset := ∅;
    receivedfrom := ∅;
upon event ⟨P, Crash|p⟩ do
    correct := correct ∩ {p};
upon event ⟨uc, Propose|v⟩ do
    proposalset := proposalset ∪ {v};
    trigger ⟨beb, Broadcast| [PROPOSAL, 1, proposalset]⟩;
upon event ⟨beb, Deliver|p, [PROPOSAL, r, ps]⟩ such that r = round do
    receivedfrom := receivedfrom ∪ {p};
    proposalset := proposalset ∪ ps;
upon correct ⊆ receivedfrom ∧ decision = ⊥ do
    if round = N then
        decision := min(proposalset);
        trigger ⟨uc, Decide| decision⟩;
    else
        round := round + 1;
        receivedfrom := ∅;
        trigger ⟨beb, Broadcast| [PROPOSAL, round, proposalset]⟩;
```

Passo a passo:

1. A ideia é a do flooding, com uma restrição: ninguém decide antes da rodada N. O algoritmo roda N rodadas sempre e a decisão só acontece em `round = N` (slides 50 e 51).
2. Só existe um conjunto global `proposalset`, e `receivedfrom` conta apenas quem enviou mensagem na rodada atual. Mensagens de outras rodadas são ignoradas pela guarda `r = round`.
3. A cada rodada, o processo espera ouvir todos os corretos, faz merge do que recebeu e republica o conjunto acumulado na rodada seguinte.
4. Na rodada N, decide `min(proposalset)`. Não há mensagem `DECIDED`, porque a decisão é local e as N rodadas já garantiram que os conjuntos coincidem.

Por que a uniformidade vale: se um valor v entra no conjunto de um processo correto na rodada r, esse processo carrega v em todas as rodadas seguintes, e todo processo correto que avança espera receber a mensagem da rodada de todos os corretos. Logo v alcança todos os corretos até a rodada N. Um processo falho que não entrega suas mensagens trava os demais até ser detectado, e depois de detectado não envia mais nada; se entrega, entrega o conjunto inteiro. Por isso todo processo que chega à rodada N tem o mesmo conjunto.

Desempenho (slide 55): N rodadas sempre, com ou sem falhas; N^2 mensagens por rodada; N^3 no total. O flooding regular decide em 1 rodada sem falhas, com O(N^2) por rodada e O(N^3) no pior caso. O uniforme paga N rodadas sempre para ganhar a garantia sobre processos que decidem e falham.

### Algoritmo 5.4: Hierarchical Uniform Consensus (slides 57 e 58)

Uniforme, falhas de parada, usa PerfectPointToPointLinks (pl), beb, ReliableBroadcast (rb) e P.

```
upon event ⟨uc, Init⟩ do
    detectedranks := ∅;
    ackranks := ∅;
    round := 1;
    proposal := ⊥; decision := ⊥;
    proposed := [⊥]N;
upon event ⟨P, Crash|p⟩ do
    detectedranks := detectedranks ∪ {rank(p)};
upon event ⟨uc, Propose|v⟩ such that proposal = ⊥ do
    proposal := v;
upon round = rank(self) ∧ proposal ≠ ⊥ ∧ decision = ⊥ do
    trigger ⟨beb, Broadcast| [PROPOSAL, proposal]⟩;
upon event ⟨beb, Deliver|p, [PROPOSAL, v]⟩ do
    proposed[rank(p)] := v;
    if rank(p) ≥ round then
        trigger ⟨pl, Send|p, [ACK]⟩;
upon round ∈ detectedranks do
    if proposed[round] ≠ ⊥ then
        proposal := proposed[round];
    round := round + 1;
upon event ⟨pl, Deliver|q, [ACK]⟩ do
    ackranks := ackranks ∪ {rank(q)};
upon detectedranks ∪ ackranks = {1, ..., N} do
    trigger ⟨rb, Broadcast| [DECIDED, proposal]⟩;
upon event ⟨rb, Deliver|p, [DECIDED, v]⟩ such that decision = ⊥ do
    decision := v;
    trigger ⟨uc, Decide| decision⟩;
```

Passo a passo (slide 57 e livro, Seção 5.2.3):

1. Em cada round, o processo com `rank = round` é o líder. O round tem dois passos de comunicação: o líder faz beb-broadcast da proposta, e todos os corretos respondem `ACK` por links perfeitos.
2. O líder pode decidir quando `detectedranks ∪ ackranks = {1, ..., N}`, ou seja, quando os ranks que responderam somados aos detectados como falhos cobrem todos os processos. Quem decide dissemina a decisão com reliable broadcast.
3. Se um líder falha, o próximo do rank detecta a falha e avança. O novo líder só manda proposta se ainda não entregou a decisão pelo reliable broadcast.
4. Se o líder falha depois de disseminar a decisão, o reliable broadcast garante que, se algum processo decidiu e parou de agir como líder, todos os corretos também decidem. Com beb isso não valeria, porque uma mensagem de remetente falho pode não chegar a todos (livro, Seção 5.2.3).

Desempenho (livro): sem falhas, termina em três passos de comunicação (dois do primeiro round e um do reliable broadcast) e troca O(N) mensagens. Cada falha de líder adiciona dois passos e O(N) mensagens.

### Contagem de mensagens por rodada

| Algoritmo | Rodadas | Mensagens por rodada | Total ou observação |
| --- | --- | --- | --- |
| Flooding Consensus (5.1) | 1 sem falhas, até N no pior caso | O(N^2) | O(N^2) na decisão, O(N^3) no pior caso |
| Hierarchical Consensus (5.2) | sempre N passos de comunicação | O(N) | primeira decisão no round do correto de rank mais importante, no máximo f+1 |
| Flooding Uniform Consensus (5.3) | sempre N | N^2 | N^3 |
| Hierarchical Uniform Consensus (5.4) | 2 passos por round | O(N) | 3 passos sem falhas, mais 2 passos por falha de líder |
| Read/Write Epoch Consensus (5.6) | 1 época por tentativa | O(N) | até 5 passos de comunicação por época |
| Leader-Based Epoch-Change (5.5) | 1 passo por troca de líder | O(N) | mais NEWEPOCH e NACK |
| Leader-Driven Consensus (5.7) | nenhuma comunicação própria | nenhuma | usa os módulos de baixo (slide 97) |

### Algoritmo 2.8: Monarchical Eventual Leader Detection (slides 60 e 62)

```
upon event ⟨Ω, Init⟩ do
    suspected := ∅;
    leader := ⊥;
upon event ⟨◇P, Suspect|p⟩ do
    suspected := suspected ∪ {p};
upon event ⟨◇P, Restore|p⟩ do
    suspected := suspected ∩ {p};
upon leader ≠ maxrank(Π ∩ suspected) do
    leader := maxrank(Π ∩ suspected);
    trigger ⟨Ω, Trust|leader⟩;
```

O líder é o processo não suspeitado de maior rank. As suspeitas podem ser desfeitas, então o líder pode mudar. A completude forte do ◇P garante que todo caído acaba suspeitado para sempre, e a exatidão forte eventual garante que os corretos acabam não sendo suspeitados. Juntas, as propriedades fazem todos os corretos convergirem para o mesmo processo correto de maior rank, o que é ELD1 e ELD2 (slide 62).

### Algoritmo 5.5: Leader-Based Epoch-Change (slides 71, 75 a 80)

Implementa EpochChange, usa pl, beb e Ω. Esta é a versão com a errata dos autores que o deck reproduz (slide 80).

```
upon event ⟨ec, Init⟩ do
    trusted := ℓ0;
    lastts := 0;
    ts := rank(self);
upon event ⟨Ω, Trust|p⟩ do
    if p ≠ trusted then
        trigger ⟨pl, Send|trusted, [NACK]⟩;
    trusted := p;
    if p = self then
        ts := ts + N;
        trigger ⟨beb, Broadcast| [NEWEPOCH, ts]⟩;
upon event ⟨beb, Deliver|ℓ, [NEWEPOCH, newts]⟩ do
    if ℓ = trusted ∧ newts > lastts then
        lastts := newts;
        trigger ⟨ec, StartEpoch| newts, ℓ⟩;
    else
        trigger ⟨pl, Send|ℓ, [NACK]⟩;
upon event ⟨pl, Deliver|p, [NACK]⟩ do
    if trusted = self then
        ts := ts + N;
        trigger ⟨beb, Broadcast| [NEWEPOCH, ts]⟩;
```

Passo a passo:

1. Cada processo guarda `lastts`, o timestamp da última época que iniciou, e `ts`, o timestamp da última época que tentou iniciar como líder. No início, `ts := rank(self)`.
2. Quando Ω faz um processo confiar em si mesmo, ele soma N ao timestamp e faz broadcast de `[NEWEPOCH, ts]`. Ele se candidata a líder daquela época.
3. Quem recebe `NEWEPOCH` do processo em que confia e com timestamp maior que `lastts` aceita: atualiza `lastts` e dispara `⟨ec, StartEpoch|newts, ℓ⟩`. Caso contrário, responde `NACK` ao candidato.
4. Quem recebe `NACK` e ainda confia em si mesmo incrementa `ts` em N e tenta de novo. O candidato insistente acaba publicando um timestamp maior que o de todos, e todos entram na época dele.
5. A correção da omissão (slide 80): quando um processo muda de líder confiado, ele envia um NACK ao líder anterior antes de trocar. Sem isso o algoritmo pode violar a liderança eventual do EC3. Qualquer processo que abandone a época de q precisa avisar q, e o aviso faz q incrementar o timestamp e tentar de novo, garantindo que a última época de todos tenha q como líder.

Correção (slides 75 e 76): a monotonicidade vem da comparação `newts > lastts` antes de iniciar qualquer época. A consistência vem da partição dos timestamps: `ts` começa em `rank(self)` e cresce de N em N, então cada processo só emite timestamps congruentes ao seu rank e dois processos distintos nunca emitem o mesmo timestamp. A liderança eventual vem de Ω: existe um processo correto q que acaba confiado por todos para sempre; a partir daí só q incrementa `ts`, os demais param de emitir `NEWEPOCH`, e q acaba publicando um timestamp maior que o `lastts` de todos, o que faz todos iniciarem a mesma última época com líder q.

### Algoritmo 5.6: Read/Write Epoch Consensus (slides 89, 90 e 93)

Implementa EpochConsensus, com timestamp ets e líder ℓ, usa pl e beb.

```
upon event ⟨ep, Init|state⟩ do
    (valts, val) := state;
    tmpval := ⊥;
    states := [⊥]N;
    accepted := 0;
upon event ⟨ep, Propose|v⟩ do // only leader ℓ
    tmpval := v;
    trigger ⟨beb, Broadcast| [READ]⟩;
upon event ⟨beb, Deliver|ℓ, [READ]⟩ do
    trigger ⟨pl, Send|ℓ, [STATE, valts, val]⟩;
upon event ⟨pl, Deliver|q, [STATE, ts, v]⟩ do // only leader ℓ
    states[q] := (ts, v);
upon #(states) > N/2 do // only leader ℓ
    (ts, v) := highest(states);
    if v ≠ ⊥ then
        tmpval := v;
    states := [⊥]N;
    trigger ⟨beb, Broadcast| [WRITE, tmpval]⟩;
upon event ⟨beb, Deliver|ℓ, [WRITE, v]⟩ do
    (valts, val) := (ets, v);
    trigger ⟨pl, Send|ℓ, [ACCEPT]⟩;
upon event ⟨pl, Deliver|q, [ACCEPT]⟩ do // only leader ℓ
    accepted := accepted + 1;
upon accepted > N/2 do // only leader ℓ
    accepted := 0;
    trigger ⟨beb, Broadcast| [DECIDED, tmpval]⟩;
upon event ⟨beb, Deliver|ℓ, [DECIDED, v]⟩ do
    trigger ⟨ep, Decide| v⟩;
upon event ⟨ep, Abort⟩ do
    trigger ⟨ep, Aborted|(valts, val)⟩;
    halt; // stop operating when aborted
```

Fases da época:

1. Read/STATE: o líder inicia a época com `[READ]`. Cada processo responde ao líder com seu estado persistido `(valts, val)`, o par (timestamp, valor) da última escrita que fez.
2. O líder espera mais de N/2 respostas, aplica `highest(states)`, que escolhe o par de maior timestamp, e adota esse valor se ele não for ⊥. Depois zera a estrutura e faz `[WRITE, tmpval]`.
3. Write: cada processo que entrega `[WRITE, v]` grava `(valts, val) := (ets, v)` e responde `[ACCEPT]`. Este é o ponto de não retorno (slide 89): a partir daqui o processo carrega o valor com o timestamp da época, e esse par aparece em qualquer leitura futura de maioria.
4. O líder espera mais de N/2 `ACCEPT` e faz `[DECIDED, tmpval]`. Quem entrega `[DECIDED, v]` dispara `⟨ep, Decide|v⟩`. Em apresentações de Paxos, a fase em que os demais ficam sabendo do valor escolhido é chamada de learn; aqui ela é o broadcast `DECIDED`.
5. Abort: ao receber `⟨ep, Abort⟩`, o processo dispara `⟨ep, Aborted|(valts, val)⟩` com seu estado e para de operar. Esse estado inicializa a época seguinte.

Por que o lock-in (EP4) vale. Esta é a peça central da questão 4 da lista. Suponha que um processo correto ep-decidiu v em uma época com timestamp ts' < ts. O líder daquela época recebeu mais de N/2 `ACCEPT` para v, e cada processo que respondeu gravou `(ts', v)` antes de responder. Logo uma maioria tem `(ts', v)` gravado.

Na época ts, o líder lê o estado de mais de N/2 processos. Duas maiorias sempre têm interseção não vazia, então pelo menos um processo que respondeu carrega `(ts', v)`. O líder escolhe o par de maior timestamp com `highest(states)`. Se o maior timestamp for ts', o líder adota v e o `WRITE` espalha `(ts, v)`, promovendo o valor para o timestamp atual. Se houver um par com timestamp maior que ts' e menor que ts, ele veio de uma época intermediária, e o mesmo argumento se aplica indutivamente: o valor dessa época também é v, porque ela já tinha visto uma maioria com v. Por indução nas épocas, todo par gravado depois de ts' carrega v, então nenhuma época posterior consegue escolher outro valor. É por isso que o líder não pode impor a própria proposta: ele é obrigado a escolher o valor de maior timestamp lido.

Detalhes que completam o argumento: o critério é o timestamp, não o valor, e a unicidade do timestamp (EC1 e EC2) evita empate com valores diferentes; o `WRITE` da época atual grava v com timestamp ts, o que aumenta o timestamp do valor trancado e impede que uma época futura com leitura incompleta o esqueça; a maioria é necessária nas duas pontas, na escrita e na leitura, para garantir a interseção; EP4 fala de processos corretos, e EP2 cuida do resto dentro da época.

Correção e desempenho (slides 90 e 91 e livro): EP5 funciona quando o líder é correto, propôs e nenhum correto aborta. O líder recebe `STATE` de N-f processos; como N > 2f, N-f > N/2 e a maioria é atingida. O `WRITE` chega a todos os corretos, os `ACCEPT` passam de N/2, o `DECIDED` sai e todos decidem. Um processo pode ep-decidir mais de uma vez ao participar de épocas subsequentes, sempre com o mesmo valor, mas `uc.Decide` é único na instância de cima (slide 91). O algoritmo tem até cinco passos de comunicação e O(N) mensagens por época.

### Algoritmo 5.7: Leader-Driven Consensus (slides 82, 83, 99 e 100)

Implementa UniformConsensus, usa EpochChange (ec) e múltiplas instâncias de EpochConsensus (ep).

```
upon event ⟨uc, Init⟩ do
    val := ⊥;
    proposed := FALSE; decided := FALSE;
    Obtain the leader ℓ0 of the initial epoch with timestamp 0 from epoch-change inst. ec;
    Initialize a new instance ep.0 of epoch consensus with timestamp 0, leader ℓ0, and state (0, ⊥);
    (ets, ℓ) := (0, ℓ0);
    (newts, newℓ) := (0, ⊥);
upon event ⟨uc, Propose|v⟩ do
    val := v;
upon event ⟨ec, StartEpoch|newts', newℓ'⟩ do
    (newts, newℓ) := (newts', newℓ');
    trigger ⟨ep.ets, Abort⟩;
upon event ⟨ep.ts, Aborted|state⟩ such that ts = ets do
    (ets, ℓ) := (newts, newℓ);
    proposed := FALSE;
    Initialize a new instance ep.ets of epoch consensus with timestamp ets, leader ℓ, and state state;
upon ℓ = self ∧ val ≠ ⊥ ∧ proposed = FALSE do
    proposed := TRUE;
    trigger ⟨ep.ets, Propose|val⟩;
upon event ⟨ep.ts, Decide|v⟩ such that ts = ets do
    if decided = FALSE then
        decided := TRUE;
        trigger ⟨uc, Decide|v⟩;
```

Passo a passo:

1. O algoritmo não tem comunicação remota: ele liga as duas abstrações de baixo. O valor decidido é o valor ep-decidido por uma das instâncias de epoch consensus.
2. O processo começa na época 0 com o líder retornado pelo epoch-change. Ao receber `StartEpoch|(newts, newℓ)`, aborta a instância atual e, ao receber o estado dela em `Aborted`, inicializa a nova instância com timestamp e líder novos, reaproveitando o estado `(valts, val)`.
3. Se o processo é o líder da época atual, tem proposta do aplicativo e ainda não propôs, ele chama `ep.Propose` com o próprio valor.
4. Quando a instância atual ep-decide v, o processo dispara `uc.Decide` uma única vez, pela guarda `decided`.
5. O processo continua participando depois de decidir e ajuda os demais. Se ep-decidir de novo em outra época, o valor será o mesmo por EP4, e `uc.Decide` fica protegido pela guarda.

Terminação (questão 5 da lista): por EC3, existe um instante após o qual todo correto inicia alguma época e não inicia mais nenhuma, e a última época de todos tem o mesmo líder ℓ, que é correto. A partir daí ninguém aborta. Se ℓ tem um valor proposto, ele ep-propõe; EP5 então garante que todo correto ep-decide nessa última época, e cada um dispara `uc.Decide`. As épocas anteriores podem ser abortadas sem decidir, mas a sequência converge para a última.

Uniformidade (slides 90, 91 e 99): um processo correto que decide pode falhar depois, então o valor precisa sobreviver à época. EP4 fornece isso: se um processo ep-decide v em uma época, nenhum correto ep-decide diferente depois. Como o algoritmo de baixo tem EP2 e o de cima só expõe `uc.Decide` uma vez, a garantia uniforme fecha. O slide 99 registra a consequência geral: todo algoritmo de consenso para fail-noisy é uniforme.

O livro mostra ainda uma simplificação (slides 99 e 100): com o epoch-change do Algoritmo 5.5 e o epoch consensus do Algoritmo 5.6 usados juntos, a mensagem `READ` pode ser omitida e cada processo manda seu `STATE` em resposta ao `NEWEPOCH`. A Figura 5.3 mostra uma execução com quatro processos e propostas diferentes: uma época com líder q na qual apenas r escreve e responde, e outra com líder s que carrega o mesmo valor z até todos decidirem z.

### Rotating coordinator (slide 3 e livro, solução do Exercício 5.7)

O deck lista o rotating coordinator nos tópicos e não o detalha. A variante do livro (Algoritmos 5.22 e 5.23) resolve consenso uniforme no fail-noisy com ◇P, best-effort broadcast e uniform reliable broadcast. Cada processo percorre rounds e o processo de rank k é o líder do round k; os outros são testemunhas. O líder faz broadcast de `[PROPOSE, round, proposal]`; cada processo espera a proposta ou a suspeita do líder e faz broadcast de `[VOTE, round, estimate]`, com o valor ou ⊥. Com mais de N/2 votos, se todos os não nulos são iguais a v, o processo faz broadcast de `[DECIDED, v]` por uniform reliable broadcast e adota v; se houver v e ⊥, adota v e passa ao próximo round. O quórum de maioria garante que, quando alguém decide v, todo correto passa a carregar v. O algoritmo anda numa ordem fixa de líderes e pode desperdiçar rounds com líderes falhos; o leader-driven costuma ser mais rápido quando Ω aponta um líder correto cedo (livro, notas do capítulo 5).

### Consenso logado (slides 101 a 111)

O deck termina com a adaptação para fail-recovery, em que processos caem e voltam e a memória volátil se perde. A especificação muda: LUC1 Termination vale para todo processo correto que nunca falha, LUC2 Validity e LUC3 Uniform agreement continuam, e a integridade sai, porque um processo pode decidir múltiplas vezes ao longo de quedas e recuperações (slide 102). As decisões são gravadas em armazenamento estável, e o evento `Decide` devolve o nome da variável de log de onde o valor é recuperado. O logged epoch-change usa links e broadcast stubborn, grava `startts` e `startℓ` em disco e fortalece LEC3: o líder da última época nunca falha (slides 104 e 105). O logged epoch consensus (Algoritmo 5.9) grava `(valts, val)` no init e na recuperação, grava a decisão, mantém LEP1 a LEP4 e troca a integridade por LEP5, com terminação para líder que nunca falha (slides 108 e 109). O logged leader-driven consensus (Algoritmos 5.10 e 5.11) grava (ets, ℓ) e a decisão, e na recuperação usa `retrieve` para saber se perdeu um `StartEpoch` ou um `Decide` enquanto esteve fora (slides 110 e 111). Ele não tem comunicação própria e escreve em disco uma vez por época iniciada.

## Intuição e por quês

- Por que inundar funciona: cada processo carrega tudo o que viu e reenvia a cada rodada. Sem falhas, todos têm o conjunto completo na primeira rodada. A decisão espera a repetição do conjunto de remetentes para ter certeza de que nenhuma mensagem relevante ficou no caminho.
- Por que o flooding uniforme roda N rodadas: a versão regular decide cedo, e um processo que decide e falha pode deixar os demais decidindo outro valor. Adiar para a rodada N dá tempo para qualquer valor visto por qualquer correto ser propagado a todos, o que iguala os conjuntos antes da escolha.
- Por que a hierarquia precisa de N passos: cada processo decide no round do seu rank e o valor caminha de rank em rank, mesmo sem falhas. O ganho é a economia de mensagens por rodada e a possibilidade de decidir sem esperar os menos importantes.
- Por que o rank 1 falho não trava a decisão: o próximo rank correto assume. Quem adotou o valor do falho carrega esse valor adiante, quem não adotou impõe o próprio, e a regra `r > proposer` impede que uma decisão de rank mais importante chegue tarde e desfaça uma adoção já feita.
- Por que o detector perfeito é a hipótese de tempo do fail-stop: com exatidão forte o algoritmo pode confiar na detecção sem risco de suspeita falsa; com completude forte ninguém espera para sempre por um caído.
- Por que a maioria aparece no fail-noisy: um correto pode ser suspeitado para sempre e um suspeito pode voltar. A única forma de garantir que duas decisões não divirjam é exigir quóruns que se cruzam, o que dá mais de N/2 e N > 2f.
- Por que o lock-in vale, em uma frase: antes de decidir, uma maioria gravou o valor com o timestamp da época; qualquer leitura futura de maioria encontra esse par, e a regra do maior timestamp o promove adiante.
- Por que o líder de época não pode escolher livremente: sem ler os estados, ele poderia apagar a decisão de uma época anterior vista por poucos. A leitura de maioria com o maior timestamp transporta a decisão entre épocas.
- Por que quem já decidiu continua participando: ele pode ser a única testemunha do valor decidido. Continuar ajuda a propagar o valor para as épocas seguintes e é indispensável para a uniformidade.
- Por que o leader-driven não tem comunicação própria: ele é um combinador, a comunicação mora no epoch-change e no epoch consensus. Separar as camadas permite provar cada propriedade uma vez e reutilizar os algoritmos.
- Por que qualquer consenso fail-noisy é uniforme: a suspeita falsa é indistinguível de falha para quem observa. Se o algoritmo tolerasse decisão divergente seguida de falha, a mesma execução com o processo apenas lento quebraria o acordo regular.
- Por que o hierárquico uniforme é mais rápido: ele decide assim que a primeira maioria de ranks confirma a proposta do líder corrente, em três passos sem falhas, enquanto o flooding uniforme paga N rodadas sempre. O preço é depender de acks e do reliable broadcast.

## Exemplos reais

- etcd e o plano de controle do Kubernetes. O etcd é um armazenamento chave-valor replicado com Raft, e todo o estado do Kubernetes (pods, serviços, configurações, secrets) vive nele; o servidor de API é o cliente. O Raft elege um líder por termo, só aceita líder com log de quórum e só avança o commit com confirmação da maioria. É a estrutura de época do leader-driven: o termo identifica a tentativa, o líder precisa da maioria, e o valor decidido não muda entre termos. Se o plano de controle perde a maioria do etcd, ele para de aceitar escritas em vez de arriscar duas decisões.
- Chubby. Serviço de lock e configuração do Google, com um grupo de réplicas Paxos que elege um master. A unicidade do master vem do quórum do Paxos; o lease serve para o cliente detectar master antigo, não para garantir a decisão. Os papéis de líder de época, leitura de estado e escrita com maioria são os do leader-driven.
- Spanner. Cada fragmento de dados tem um grupo Paxos com um líder. Transações que cruzam fragmentos usam 2PC, com grupos Paxos decidindo os votos de commit. O TrueTime dá a ordem dos timestamps e o consenso garante a réplica única por grupo.
- ZooKeeper. Coordenação e configuração distribuída, muito usado para eleição de líder, locks e metadados. O consenso é o ZAB, um broadcast atômico primário-secundário com quórum. O zxid carrega época e contador: a época identifica a era de cada líder, e a troca de época é uma eleição de líder, o mesmo conceito de EC1 a EC3. Uma escrita só é confirmada com ack de maioria.
- Consul, Vault e Nomad (HashiCorp). Usam Raft para o estado do cluster e para a eleição de líder, com termos, quórum e log, o mesmo desenho do etcd.
- Paxos, ballots e termos. O ballot do Paxos e o termo do Raft são a versão prática do timestamp de época. O leader-driven com epoch change é uma formulação modular do Paxos (livro, notas do capítulo 5), e a simplificação que remove o READ aparece descrita no deck (slides 99 e 100).
- Máquina de estados replicada. Os algoritmos deste módulo são o coração da replicação: se cada réplica aplica o mesmo log na mesma ordem, todas chegam ao mesmo estado. O consenso decide cada posição do log, e a uniformidade importa porque uma réplica pode decidir, falhar e voltar.

## Conexões com outros módulos

Módulo 06 (sincronia e assincronia): consenso é o problema que separa os modelos. Sem hipótese de tempo, o FLP se aplica; com detector perfeito ou eventualmente perfeito, a suposição temporal entra no modelo e o consenso volta a ser possível.

Módulo 07 (FLP): o deck cita o resultado na definição (slide 4). A leitura correta: FLP proíbe consenso determinístico no assincronismo total sem hipóteses adicionais, e a questão 2 da lista pede o enunciado preciso.

Módulo 08 (detectores de defeitos): este módulo usa os Módulos 2.6, 2.8 e 2.9. O detector perfeito sustenta o fail-stop, o eventualmente perfeito sustenta o fail-noisy, e Ω entra no epoch-change. A questão 3 da lista pede a diferença de pressupostos entre os dois modelos.

Módulo 09 (modelo de sistema): consenso só existe dentro de um modelo. Os pares relevantes são fail-stop com P e f < N, fail-noisy com ◇P ou Ω e N > 2f, e fail-recovery no consenso logado.

Módulo 10 (broadcast): os algoritmos usam beb para propostas e decisões, e o hierárquico uniforme usa reliable broadcast para que a decisão sobreviva à falha do líder. A diferença entre beb e rb aparece na correção do Algoritmo 5.4.

Módulo 12 (Paxos e Raft): o leader-driven é a versão modular do Paxos, e epoch-change mais epoch consensus são as peças que Paxos e Raft implementam de forma integrada. Ballot, termo e época são o mesmo conceito de tentativa numerada, o que a questão 12 da lista pede.

Módulo 13 (variações de consenso): o deck não cobre consenso randomizado nem fast consensus, mas o livro trata os dois nos capítulos 5 e 6. O consenso logado é a ponte para fail-recovery.

Módulo 14 (PBFT): falha bizantina muda o quórum. Quóruns bizantinos precisam de interseção com pelo menos um processo correto, o que dá mais de (N+f)/2 e N > 3f. O deck não afirma nada sobre bizantinos, então não atribua PBFT a ele.

Módulo 15 (exercícios): as questões 1, 3, 4 e 5 da lista de consenso são cobertas aqui. As questões 6 a 16 pertencem aos módulos 12 e 14, e as questões 13 e 14 são as razões de N > 2f e N > 3f.

## Pegadinhas e erros comuns

- Achar que todo algoritmo de consenso regular é uniforme. No flooding regular, um processo pode decidir e falhar antes de a decisão chegar aos outros, e os demais decidem outro valor sem violar C4 (slide 50).
- Achar que a decisão do flooding sai na rodada 1 mesmo com falhas. Se uma falha foi detectada, o conjunto de remetentes mudou e o processo precisa de mais uma rodada (slide 25).
- Aceitar `DECIDED` de um processo fora de `correct`. A guarda existe porque uma decisão vinda de um processo detectado como falho pode contrariar a decisão dos corretos (livro, solução do Exercício 5.1).
- Achar que o hierárquico termina em menos de N passos. Ele sempre precisa de N passos de comunicação, mesmo sem falhas (slides 37 e 45).
- Achar que o rank 1 decide tudo. Se falha, o rank 2 correto assume; se falha no meio do broadcast, quem recebeu adota o valor dele e quem não recebeu espera o próximo. A regra `r > proposer` decide quem vence quando as duas coisas acontecem (slides 39 e 40).
- Achar que a uniformidade é grátis. O flooding uniforme roda N rodadas sempre, contra 1 rodada do regular sem falhas (slides 54 e 55), e a rodada extra não é otimizável (livro, Exercício 5.3).
- Achar que o epoch consensus garante terminação sozinho. EP5 é condicional; a terminação do consenso de cima vem do EC3, e o algoritmo pode atravessar épocas abortadas.
- Achar que `highest(states)` escolhe o maior valor. Ele escolhe o par de maior timestamp; confundir os dois inverte a lógica do lock-in.
- Achar que o lock-in vem só do acordo dentro da época. EP2 cuida de uma época; o que atravessa épocas é EP4 mais a interseção de maiorias entre escrita e leitura.
- Achar que todos estão na mesma época. Subconjuntos em épocas com líderes diferentes são possíveis (slide 77); o que não pode é decidir valores diferentes (slides 78 e 79).
- Achar que decidir é parar. No leader-driven o processo que decide continua participando e pode ep-decidir de novo, sempre com o mesmo valor (slides 90 e 91).
- Confundir f < N com N > 2f. O primeiro é a suposição do fail-stop com detector perfeito; o segundo, do fail-noisy com detector eventual.
- Esquecer a errata do Algoritmo 5.5. A versão impressa não envia NACK ao líder anterior na troca de confiança, e isso pode violar EC3. O deck reproduz a errata (slide 80).

## Resumo de bolso

- Consenso: eventos Propose e Decide, propriedades C1 Termination, C2 Validity, C3 Integrity, C4 Agreement (Módulo 5.1).
- Uniforme: UC4 fala de todos os processos, inclusive os que falham depois de decidir (Módulo 5.2).
- Fail-stop: detector perfeito P e f < N (slide 22). Fail-noisy: ◇P e Ω, maioria de corretos, N > 2f (slides 59 e 64).
- Flooding regular: 1 rodada sem falhas, até N com falhas, O(N^2) por rodada, O(N^3) no pior caso, e decisão quando o conjunto de remetentes repete (Algoritmo 5.1).
- Hierárquico regular: rank 1 impõe primeiro, N passos de comunicação sempre, O(N) mensagens por round (Algoritmo 5.2).
- Flooding uniforme: N rodadas sempre, decisão só na rodada N, N^3 mensagens (Algoritmo 5.3).
- Hierárquico uniforme: proposta do líder, ACK dos corretos, decisão por reliable broadcast; 3 passos e O(N) mensagens sem falhas (Algoritmo 5.4).
- Epoch change: EC1 monotonicidade, EC2 consistência, EC3 liderança eventual; timestamps particionados por rank, de N em N (Algoritmo 5.5).
- EP4 Lock-in: quem já decidiu v em época anterior tranca v para as épocas seguintes; a prova usa maiorias que se cruzam e o maior timestamp na leitura (Algoritmo 5.6).
- Epoch consensus: read, state, write, accept, decided; ponto de não retorno no `WRITE`; até 5 passos e O(N) mensagens (slide 89).
- Leader-driven: sem comunicação própria, encadeia épocas, decide uma vez e continua participando; todo consenso fail-noisy é uniforme (Algoritmo 5.7 e slide 99).
- Terminação: EC3 estabiliza o líder, EP5 decide a última época, e a primeira decisão no hierárquico sai no máximo no round f+1 (slides 76, 84 e 45).
- Consenso logado: fail-recovery, links e broadcasts stubborn, decisões e timestamps em disco, integridade removida (slides 101 a 111).

## Perguntas de autoavaliação

Cada pergunta tem resposta curta logo abaixo.

1. Defina consenso da forma mais precisa possível, com interface e propriedades.
   R: Interface com `⟨c, Propose|v⟩` e `⟨c, Decide|v⟩`; C1 Termination, C2 Validity, C3 Integrity e C4 Agreement. No uniforme, UC4 troca "dois corretos" por "dois processos quaisquer" (Módulos 5.1 e 5.2).

2. Qual a diferença exata entre consenso regular e uniforme? Dê o cenário que separa os dois.
   R: O alcance do acordo. No regular, apenas processos corretos são comparados; no uniforme, todos. O cenário do slide 50: um processo decide, falha antes de a decisão chegar aos outros, e os demais decidem outro valor.

3. Que pressupostos diferem entre consenso fail-stop e consenso fail-noisy, e qual o impacto nos algoritmos?
   R: Fail-stop usa P e tolera f < N; fail-noisy usa ◇P e Ω e exige N > 2f. Com suspeitas falsas possíveis, só quóruns de maioria e a estrutura de épocas com lock-in preservam a segurança.

4. Por que o lock-in (EP4) vale no read/write epoch consensus? Responda em termos de quóruns e timestamps.
   R: Antes de decidir, uma maioria gravou `(ts', v)` e respondeu ACCEPT; a leitura de uma época futura cruza essa maioria e encontra o par, e o maior timestamp o promove adiante. Por indução, todo par posterior carrega v, e nenhum outro valor pode ser decidido.

5. Como o leader-driven consensus garante a terminação?
   R: Pelo EC3: existe um instante após o qual todos iniciam a mesma última época, com líder ℓ correto, e ninguém aborta. Como ℓ tem proposta e é correto, o EP5 garante que todos ep-decidem nessa época e disparam `uc.Decide`.

6. Por que o flooding uniforme roda N rodadas sempre? O que aconteceria se decidisse antes?
   R: Porque um processo pode decidir cedo e falhar antes de a decisão chegar aos outros. Adiar para a rodada N garante que todo valor visto por qualquer correto foi propagado a todos antes da escolha (slides 50 e 51).

7. Enuncie a condição de decisão do flooding consensus regular e explique cada parte.
   R: `correct ⊆ receivedfrom[round]` e `receivedfrom[round] = receivedfrom[round-1]`. A primeira diz que o processo ouviu todos os não detectados como falhos; a segunda, que o conjunto de remetentes não mudou, prova de que as mensagens daquela rodada chegaram (slides 25 e 26).

8. Por que o handler de `DECIDED` exige `p ∈ correct` no flooding consensus?
   R: Porque aceitar a decisão de um processo já detectado como falho pode fazer um correto adotar um valor diferente do que os demais corretos vão decidir (livro, solução do Exercício 5.1).

9. Explique o caso do hierárquico em que p falha depois de mandar DECIDED para r, mas o rank 2 não recebeu nada.
   R: r adota o valor de p, mas espera que q (rank 2) sinalize a decisão ou falhe. Se q decide, r adota a decisão de q, que já adotou o valor de p. A regra `r > proposer` ignora decisões de rank menos importante que cheguem depois (slides 39 e 40).

10. Compare o custo do flooding regular, do flooding uniforme e do hierárquico regular em rodadas e mensagens.
    R: Flooding regular: 1 rodada sem falhas, até N no pior caso, O(N^2) por rodada, O(N^3) no pior caso. Flooding uniforme: N rodadas sempre, N^2 por rodada, N^3 no total. Hierárquico regular: N passos sempre, O(N) mensagens por round (slides 34, 45 e 55).

11. O que é uma época e quais são as propriedades EC1 a EC3?
    R: Período em que um líder tenta coordenar o consenso, identificado por (timestamp, líder). EC1 Monotonicity, EC2 Consistency e EC3 Eventual leadership, que estabiliza uma última época com líder correto.

12. Como os timestamps de época evitam que dois processos criem a mesma época?
    R: Cada processo começa com `ts := rank(self)` e incrementa de N em N. Os timestamps de um processo são congruentes ao seu rank módulo N, então dois ranks nunca emitem o mesmo valor.

13. O que é o ponto de não retorno no epoch consensus?
    R: O momento em que o processo entrega `[WRITE, v]`, grava `(valts, val) := (ets, v)` e responde ACCEPT. Esse par aparece em qualquer leitura futura de maioria, o que tranca o valor (slide 89).

14. Por que o epoch consensus precisa de maioria na leitura e na escrita?
    R: Para que a leitura de qualquer época futura cruze a escrita que gravou o valor decidido. Duas maiorias têm interseção não vazia; sem maioria, uma decisão diferente passaria.

15. Por que no modelo fail-noisy qualquer algoritmo de consenso é uniforme?
    R: Porque suspeita falsa permanente é indistinguível de falha. Se houvesse decisões divergentes com um processo falho, a mesma execução com esse processo apenas lento quebraria até o acordo regular (slide 99 e livro, Exercício 5.5).

16. Qual a diferença de força entre P, ◇P e Ω, e onde cada um é usado neste módulo?
    R: P é perfeito desde sempre; ◇P tem exatidão forte apenas eventual e suspeitas reversíveis; Ω só garante um líder único e correto após a estabilização. P sustenta o fail-stop, ◇P o fail-noisy e implementa Ω, e Ω é a entrada do epoch-change.

17. Por que consenso com detector eventual exige maioria de processos corretos, e não f < N?
    R: Porque a suspeita pode errar e o algoritmo não distingue suspeita falsa de falha. Sem maioria, duas metades decidem valores diferentes, cada uma sem distinguir a outra de um grupo caído (slide 64 e livro, Exercício 5.6).

18. O que garante a segurança quando subconjuntos seguem líderes diferentes em épocas concorrentes?
    R: A decisão precisa de maioria, e duas maiorias têm um processo em comum, que apoia apenas um líder e carrega o par decidido. O lock-in propaga o mesmo valor para as épocas seguintes, e o Ω acaba elegendo um líder correto comum (slides 77 a 79 e 90).

19. Qual é o papel do reliable broadcast no hierárquico uniforme?
    R: Disseminar a decisão para todos os corretos mesmo que o líder que decidiu falhe logo depois. Com beb, a decisão poderia chegar a alguns e não a todos (Algoritmo 5.4 e livro, Seção 5.2.3).

20. Qual simplificação vale quando o Algoritmo 5.5 e o Algoritmo 5.6 são usados juntos no leader-driven?
    R: Omitir a mensagem READ. Cada processo responde com STATE ao receber o NEWEPOCH, porque o líder do epoch consensus faz o READ logo depois de publicar o NEWEPOCH (slides 99 e 100 e livro, Seção 5.3.4).
