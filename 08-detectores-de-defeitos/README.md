# Módulo 08 - Detectores de defeitos

## O que este módulo cobre

O deck (33 slides) parte do resultado FLP e mostra a rota de escape usada pelo capítulo 2 do livro de Cachin, Guerraoui e Rodrigues: encapsular as suposições de tempo em uma abstração separada, o detector de defeitos. O algoritmo de consenso passa a depender só de propriedades axiomáticas do detector, sem tempo explícito na especificação de processos e canais. Todas as citações (slide N) se referem ao PDF de 33 páginas deste deck.

Roteiro:
- motivação: FLP e as opções para lidar com tempo (slides 2 a 5);
- a abstração: módulos locais, listas de suspeitos, erros permitidos (slides 7 a 9);
- taxonomia de Chandra e Toueg: completude e exatidão (slides 10 a 15);
- detector perfeito P: módulo, propriedades e o algoritmo Exclude on Timeout (slides 16 e 17);
- eleição de líder a partir de P (slides 21 e 22);
- detector eventualmente perfeito ◇P: o algoritmo Increasing Timeout (slides 23 e 24);
- detector de líder eventual Ω e Monarchical Eventual Leader Detection (slides 25 e 26);
- Ω sem detector subjacente: Elect Lower Epoch (slide 30);
- atividades (slides 27 a 29), modelos de sistema e quóruns (slides 31 a 33).

O deck não traz a contagem de mensagens nem discute em detalhe as suposições temporais de cada classe. Esses dois pontos aparecem na lista de exercícios da disciplina e estão cobertos aqui.

## Conceitos e definições

### Detector de defeitos (slides 5 e 7)

Um detector de defeitos é um elemento adicional ao modelo, não uma extensão da especificação de processos e canais (slide 5). Isso permite raciocinar com propriedades axiomáticas, sem usar o tempo explicitamente, e aceitar informação não exata sobre quem caiu.

Do artigo de Chandra e Toueg, citado no slide 7:
- cada processo tem acesso a um módulo local de detector de defeitos;
- cada módulo monitora um subconjunto dos processos e mantém uma lista dos que ele suspeita terem caído;
- o módulo pode errar, adicionando à lista um processo que continua executando;
- se depois achar que errou, o módulo pode remover o processo da lista. A lista pode crescer e diminuir repetidamente;
- em um mesmo instante, módulos de processos diferentes podem ter listas diferentes;
- os erros do detector não podem impedir um processo correto de se comportar conforme a especificação, mesmo que todos os outros o suspeitem de ter caído.

O último ponto é um princípio de projeto dos algoritmos que usam detectores: uma suspeita falsa pode custar tempo, nunca segurança.

### Vocabulário

- Suspeitar: o módulo local de q adiciona p à sua lista. Escreve-se "q suspeita de p".
- Detectar: o módulo de q indica a queda de p. Em P, detecção é permanente.
- Suspeita versus detecção (slide 23): em ◇P fala-se em suspeita, porque ela pode ser revista. Em P fala-se em detecção, porque a indicação nunca é desfeita.
- Restaurar: o módulo de q remove p da lista de suspeitos, evento Restore do ◇P.
- Confiar: o módulo de eleição indica p como líder, evento Trust do Ω.
- Correto e falho: em um padrão de falha F, correct(F) são os processos que nunca caem e crashed(F) os que caem em algum momento.
- Monotonicidade: a lista de suspeitos de um módulo é monótona quando só cresce. P é monótono (não existe evento Restore no Módulo 2.6, e o algoritmo nunca remove de `detected`). ◇P não é monótono (a lista cresce e diminui).
- Permanência: a completude fala em suspeita permanente a partir de um instante. Isso não exige monotonicidade desde o começo, só o congelamento da suspeita após a estabilização.
- Redutibilidade (slides 13 e 15): um algoritmo T que usa D e mantém, em cada processo, uma variável de saída transforma D em D' quando, em toda execução de T com D, a saída produzida é uma história válida de D'. Se D' é reduzível a D, D' é mais fraco que D.
- Equivalência: dois detectores são equivalentes quando cada um é reduzível ao outro.

### Modelos de sistema (slide 31)

O detector de defeitos entra na combinação que define o modelo:
- fail-stop: processos determinísticos com crash sem recuperação, canais perfeitos e detector perfeito;
- fail-noisy: igual ao fail-stop, mas com detector eventualmente perfeito (pode errar, é noisy);
- fail-silent: igual, porém sem detector de defeitos;
- fail-recovery: processos caem e voltam, com amnésia, precisando de links stubborn e eventual leader election;
- fail-arbitrary: falhas bizantinas;
- randomized: ortogonal, passos não determinísticos com probabilidades.

Os quóruns (slides 32 e 33) completam o modelo: dois quóruns de crash precisam de interseção não vazia, o que dá quórum de mais de N/2 e f < N/2. Em quóruns bizantinos a interseção precisa conter processos corretos, o que dá mais de (N+f)/2 e N > 3f.

## Especificações e propriedades

### Completude e exatidão (slides 10, 11 e 12)

Completude diz respeito a não deixar de suspeitar de quem caiu. Exatidão limita os alarmes falsos.

| Propriedade | Enunciado |
| --- | --- |
| Completude forte | eventualmente, todo processo que caiu é permanentemente suspeitado por todo processo correto |
| Completude fraca | eventualmente, todo processo que caiu é permanentemente suspeitado por algum processo correto |
| Exatidão forte | nenhum processo é suspeitado antes de cair |
| Exatidão fraca | algum processo correto nunca é suspeitado |
| Exatidão forte eventual | existe um instante após o qual nenhum processo correto é suspeitado por nenhum processo correto |
| Exatidão fraca eventual | existe um instante após o qual algum processo correto nunca é suspeitado por nenhum processo correto |

Versões formais, com F o padrão de falha, H uma história do detector e T o domínio de tempo (slides 10, 11 e 12):
- completude forte: para todo F e H, existe t em T tal que, para todo p em crashed(F), todo q em correct(F) e todo t' maior ou igual a t, p pertence a H(q, t');
- completude fraca: mesma coisa, trocando "todo q em correct(F)" por "existe q em correct(F)";
- exatidão forte: para todo t em T e todos p, q em Π menos F(t), p não pertence a H(q, t);
- exatidão fraca: existe p em correct(F) que nunca aparece na lista de nenhum processo correto;
- exatidão forte eventual: existe t em T tal que, para todo t' maior ou igual a t e todos p, q em correct(F), p não pertence a H(q, t');
- exatidão fraca eventual: existe t em T e existe p em correct(F) tal que, para todo t' maior ou igual a t e todo q em correct(F), p não pertence a H(q, t').

Detalhes que costumam ser cobrados:
- só as propriedades de exatidão têm versão eventual. Completude é sempre "eventualmente permanente";
- o slide 12 observa que, como todo processo falho cai em tempo finito, a exatidão forte eventual pode ser reescrita como "existe um instante após o qual processos corretos não são suspeitados por nenhum processo correto", que é a forma usada no slide 23;
- completude sozinha não serve. O detector que faz todos suspeitarem de todos satisfaz completude forte e não informa nada (slide 11).

### Taxonomia de Chandra e Toueg (slides 13 e 15)

Cada detector é a combinação de uma completude com uma exatidão. São oito combinações, com as notações da Figura 1 do artigo:

| Completude | Exatidão forte | Exatidão fraca | Exatidão forte eventual | Exatidão fraca eventual |
| --- | --- | --- | --- | --- |
| Forte | P (perfeito) | S (forte) | ◇P (eventualmente perfeito) | ◇S (eventualmente forte) |
| Fraca | Q (quase perfeito) | W (fraco) | ◇Q | ◇W (eventualmente fraco) |

O curso concentra em P, S, W e ◇P, e usa ◇S e ◇W nas discussões de consenso. Dois resultados padrão do artigo completam a tabela:
- completude fraca e completude forte são equivalentes via troca de mensagens: cada processo difunde a saída do seu módulo e incorpora o que recebe dos outros. Logo Q equivale a P, W equivale a S, ◇Q equivale a ◇P e ◇W equivale a ◇S (o artigo chama isso de redução das oito classes a quatro);
- consenso com P, S, W ou Q tolera qualquer número de falhas (basta um processo correto). Consenso com ◇P, ◇S, ◇W ou ◇Q exige maioria de processos corretos, e essa exigência é necessária mesmo com ◇P.

### Módulo 2.6: detector perfeito P (slide 16)

Módulo PerfectFailureDetector, instância P.
- Indicação: ⟨P, Crash|p⟩, detecta que o processo p caiu. Não existe evento para desfazer.
- PFD1 completude forte: eventualmente, todo processo que caiu é permanentemente detectado por todo processo correto.
- PFD2 exatidão forte: se um processo p é detectado por qualquer processo, então p caiu.

### Módulo 2.8: detector eventualmente perfeito ◇P (slide 23)

Módulo EventuallyPerfectFailureDetector, instância ◇P.
- Indicação: ⟨◇P, Suspect|p⟩, p é suspeito de ter caído.
- Indicação: ⟨◇P, Restore|p⟩, p não é mais suspeito.
- EPFD1 completude forte: eventualmente, todo processo que caiu é permanentemente suspeitado por todo processo correto.
- EPFD2 exatidão forte eventual: eventualmente, nenhum processo correto é suspeitado por nenhum processo correto.

Um processo p é dito suspeito por q desde que q dispara ⟨Suspect|p⟩ até disparar ⟨Restore|p⟩ (slide 23). A completude lê quase igual à do P, mas significa outra coisa, porque a suspeita pode ser restaurada.

### Módulo 2.7: eleição de líder LE (slide 21)

Módulo LeaderElection, instância le.
- Indicação: ⟨le, Leader|p⟩, p é eleito líder e assim permanece até cair.
- LE1 eventual detection: ou não existe processo correto, ou algum processo correto é eventualmente eleito líder.
- LE2 accuracy: se um processo é líder, então todos os líderes eleitos anteriormente caíram.

LE2 dá estabilidade e, indiretamente, impede dois líderes simultâneos. A abstração só faz sentido para processos crash-stop, não para crash-recovery nem para falhas arbitrárias (slide 21).

### Módulo 2.9: detector de líder eventual Ω (slide 25)

Módulo EventualLeaderDetector, instância Ω.
- Indicação: ⟨Ω, Trust|p⟩, p é confiado como líder.
- ELD1 eventual accuracy: existe um instante após o qual todo processo correto confia em algum processo correto.
- ELD2 eventual agreement: existe um instante após o qual dois processos corretos não confiam em processos corretos diferentes.

Antes da estabilização, líderes podem mudar de forma arbitrária e vários processos podem ser líderes ao mesmo tempo. Quando o líder para de mudar, diz-se que ele estabilizou (slide 25). Com ◇P não é possível implementar o LE do Módulo 2.7 (o slide 25 afirma isso e remete aos exercícios), só o Ω mais fraco.

## Algoritmos (pseudocódigo fiel aos slides + explicação passo a passo)

### Algoritmo 2.5: Exclude on Timeout (slide 17)

Implementa P, usa PerfectPointToPointLinks (instância pl), pressupõe sistema síncrono.

```
upon event ⟨P, Init⟩ do
    alive := Π;
    detected := ∅;
    starttimer(∆);

upon event ⟨Timeout⟩ do
    forall p ∈ Π do
        if (p ∉ alive) ∧ (p ∉ detected) then
            detected := detected ∪ {p};
            trigger ⟨P, Crash|p⟩;
        trigger ⟨pl, Send|p, [HEARTBEAT REQUEST]⟩;
    alive := ∅;
    starttimer(∆);

upon event ⟨pl, Deliver|q, [HEARTBEAT REQUEST]⟩ do
    trigger ⟨pl, Send|q, [HEARTBEAT REPLY]⟩;

upon event ⟨pl, Deliver|p, [HEARTBEAT REPLY]⟩ do
    alive := alive ∪ {p};
```

Passo a passo:
1. No início, todos são considerados vivos e ninguém foi detectado; arma-se o timer com o atraso ∆.
2. A cada expiração do timer, para cada processo p que não respondeu no ciclo, se ainda não estava em `detected`, marca e dispara Crash. Como `detected` só cresce, a detecção é permanente.
3. Depois o algoritmo envia um pedido de heartbeat para todos (o envio está dentro do laço, então até para quem já foi detectado), zera `alive` e rearma o timer.
4. Quem recebe um pedido responde na hora. Quem recebe uma resposta marca o remetente como vivo.
5. `alive` guarda quem deu sinal de vida dentro do ciclo; quem não deu é candidato a detecção.

Por que funciona (slide 16): o sistema é síncrono, os links perfeitos não perdem mensagens e ∆ é escolhido grande o bastante para caber o envio do pedido, a entrega, o processamento, a resposta e a entrega da resposta, com processamento local e deriva de relógio desprezíveis. Se p caiu, ele para de responder e nenhum processo entrega mensagem dele (links perfeitos não inventam mensagens), então todo processo correto acaba detectando. Se q detecta p, foi porque p não respondeu no ciclo; se p estivesse correto, ele teria recebido o pedido e respondido dentro de ∆. Logo p caiu.

Desempenho (slide 17): o tempo de detecção depende de ∆. ∆ grande tolera atrasos maiores; ∆ pequeno detecta mais rápido e aumenta a chance de detecção falsa. Uma forma de conviver com esse trade-off é assumir um detector imperfeito, que é o caminho do ◇P.

### Contagem de mensagens por janela (lista de exercícios)

No detector de heartbeat, em cada janela de tempo definida pelo timer:
- cada processo envia um HEARTBEAT REQUEST para cada um dos n processos, o que dá n envios por processo e n² no sistema;
- cada processo responde a cada REQUEST recebido com um HEARTBEAT REPLY, o que dá mais n respostas por processo e n² no sistema;
- total: 2n² mensagens ponto a ponto por janela ∆, contando o envio para si mesmo como o pseudocódigo faz (o laço percorre todo o Π). Se um processo não envia heartbeat para si mesmo, o total é 2n(n-1).

O slide 17 menciona a otimização de não enviar heartbeat para quem já foi detectado. Com ela o custo cai proporcionalmente ao número de processos ainda não detectados. No Algoritmo 2.7 a contagem por janela é a mesma, mas a janela cresce quando há suspeitas desmentidas, então a taxa de mensagens por unidade de tempo cai.

### Algoritmo 2.6: Monarchical Leader Election (slide 22)

Implementa LeaderElection, usa PerfectFailureDetector.

```
upon event ⟨le, Init⟩ do
    suspected := ∅;
    leader := ⊥;

upon event ⟨P, Crash|p⟩ do
    suspected := suspected ∪ {p};

upon leader ≠ maxrank(Π \ suspected) do
    leader := maxrank(Π \ suspected);
    trigger ⟨le, Leader|leader⟩;
```

`maxrank(S)` devolve o processo de maior rank em S, ou seja, argmax de rank(p) para p em S. A ordem de rank existe a priori no sistema (slide 21). A ideia é a da monarquia: a rainha tem o maior rank, o príncipe o segundo, e assim por diante; o príncipe só vira líder quando a rainha morre (slide 22). Correção: LE1 vem da completude forte do P, porque todo processo que caiu acaba entrando em `suspected`; LE2 vem da exatidão forte, porque ninguém entra em `suspected` antes de cair, então o líder atual só sai se cair. Desempenho: virar líder é operação local; o tempo de reação depende da latência do detector (slide 22).

### Algoritmo 2.7: Increasing Timeout (slide 24)

Implementa ◇P, usa PerfectPointToPointLinks, pressupõe sistema parcialmente síncrono.

```
upon event ⟨◇P, Init⟩ do
    alive := Π;
    suspected := ∅;
    delay := ∆;
    starttimer(delay);

upon event ⟨Timeout⟩ do
    if alive ∩ suspected ≠ ∅ then
        delay := delay + ∆;
    forall p ∈ Π do
        if (p ∉ alive) ∧ (p ∉ suspected) then
            suspected := suspected ∪ {p};
            trigger ⟨◇P, Suspect|p⟩;
        else if (p ∈ alive) ∧ (p ∈ suspected) then
            suspected := suspected \ {p};
            trigger ⟨◇P, Restore|p⟩;
        trigger ⟨pl, Send|p, [HEARTBEAT REQUEST]⟩;
    alive := ∅;
    starttimer(delay);

upon event ⟨pl, Deliver|q, [HEARTBEAT REQUEST]⟩ do
    trigger ⟨pl, Send|q, [HEARTBEAT REPLY]⟩;

upon event ⟨pl, Deliver|p, [HEARTBEAT REPLY]⟩ do
    alive := alive ∪ {p};
```

Passo a passo:
1. O timer começa curto (delay = ∆), para reagir rápido a falhas.
2. Se no fim da janela existe processo vivo que estava na lista de suspeitos, houve suspeita falsa: o delay cresce em ∆. O crescimento é o mecanismo de adaptação, porque ninguém conhece o limite real de atraso.
3. Processos que não deram sinal de vida e ainda não eram suspeitos entram na lista com Suspect. Processos vivos que estavam na lista saem com Restore.
4. Um pedido de heartbeat vai para todos os processos, suspeitos inclusive, e a resposta marca o remetente como vivo.

Correção (slide 24): a completude forte é a mesma do Algoritmo 2.5. Um processo que caiu para de responder, é suspeitado por todos os corretos e nunca é restaurado, porque restauração exige mensagem dele. Para a exatidão forte eventual, considere o instante após o qual o sistema fica síncrono e o delay passa a ser maior que duas vezes o tempo de transmissão de mensagem mais deriva de relógio e processamento local. Depois desse ponto, toda mensagem de heartbeat de processo correto para processo correto recebe resposta dentro do delay, toda suspeita falsa é revista e nenhum processo correto volta a ser suspeitado por processo correto. O delay pode crescer muitas vezes antes disso, sempre de ∆ em ∆, e como o sistema estabiliza o crescimento alcança o limite necessário em tempo finito.

Desempenho (slide 25): o timeout inicial pode ser mais agressivo do que o do detector perfeito, porque o ◇P permite suspeitas falsas, então a reação a falhas pode ser mais rápida. O preço são as suspeitas falsas durante a fase de ajuste, que a especificação permite.

### Algoritmo 2.8: Monarchical Eventual Leader Detection (slide 26)

Implementa Ω, usa EventuallyPerfectFailureDetector.

```
upon event ⟨Ω, Init⟩ do
    suspected := ∅;
    leader := ⊥;

upon event ⟨◇P, Suspect|p⟩ do
    suspected := suspected ∪ {p};

upon event ⟨◇P, Restore|p⟩ do
    suspected := suspected \ {p};

upon leader ≠ maxrank(Π \ suspected) do
    leader := maxrank(Π \ suspected);
    trigger ⟨Ω, Trust|leader⟩;
```

Mesma estrutura monárquica do Algoritmo 2.6, com uma diferença: mortes na família real não são definitivas, porque o ◇P pode restaurar suspeitos. O líder é o processo não suspeitado de maior rank. Correção (slide 26): ELD1 vem da completude forte do ◇P, porque existe um instante após o qual todo processo caído é permanentemente suspeitado; logo o processo correto de maior rank entre os não suspeitados acaba sendo confiado. ELD2 vem, junto com a completude, da exatidão forte eventual: todos os corretos acabam suspeitando exatamente o conjunto dos caídos, e portanto elegem o mesmo processo. Desempenho: operações locais, reação ao defeito limitada pela latência do detector (slide 26).

### Algoritmo 2.9: Elect Lower Epoch (slide 30)

Implementa EventualLeaderDetector sem detector subjacente, usando FairLossPointToPointLinks (instância fll) e memória persistente. O objetivo é a eleição de líder no modelo crash-recovery. O slide 30 traz o pseudocódigo com ruído de OCR; a versão abaixo corrige os símbolos óbvios.

```
upon event ⟨Ω, Init⟩ do
    epoch := 0;
    store(epoch);
    candidates := ∅;
    trigger ⟨Ω, Recovery⟩;

upon event ⟨Ω, Recovery⟩ do
    leader := maxrank(Π);
    trigger ⟨Ω, Trust|leader⟩;
    delay := ∆;
    retrieve(epoch);
    epoch := epoch + 1;
    store(epoch);
    forall p ∈ Π do
        trigger ⟨fll, Send|p, [HEARTBEAT, epoch]⟩;
    candidates := ∅;
    starttimer(delay);

upon event ⟨Timeout⟩ do
    newleader := select(candidates);
    if newleader ≠ leader then
        delay := delay + ∆;
        leader := newleader;
        trigger ⟨Ω, Trust|leader⟩;
    forall p ∈ Π do
        trigger ⟨fll, Send|p, [HEARTBEAT, epoch]⟩;
    candidates := ∅;
    starttimer(delay);

upon event ⟨fll, Deliver|q, [HEARTBEAT, ep]⟩ do
    if exists (s, e) ∈ candidates tal que s = q e e < ep then
        candidates := candidates \ {(q, e)};
    candidates := candidates ∪ {(q, ep)};
```

A ideia: cada processo guarda em disco um epoch, que conta quantas vezes caiu e recuperou, e incrementa o contador a cada recuperação. Heartbeats carregam o epoch do remetente. Cada processo mantém um conjunto de candidatos com o par (processo, epoch mais recente que ouviu dele). No timeout, escolhe um líder entre os candidatos; o nome do algoritmo indica o critério, o menor epoch vence, com desempate pelo maior rank. Como o número de falhas para em algum momento, a partir de um instante os processos corretos têm o mesmo epoch baixo e o mesmo candidato de maior rank é escolhido por todos. O delay cresce quando o líder muda, para reduzir trocas de líder. É a versão de Ω sem detector subjacente, apropriada para fail-recovery (slide 30).

## Intuição e por quês

- Por que não colocar tempo na especificação de processos e canais: isso complicaria a especificação e espalharia a suposição temporal pelo sistema inteiro (slides 4 e 5). O detector concentra a suposição em um módulo com propriedades axiomáticas.
- Por que a informação do detector pode ser imprecisa: em sistema real não existe como distinguir com certeza um processo lento de um processo morto. Todo detector prático usa timeout e herda o risco de erro. A especificação permite erros, o algoritmo tolera erros.
- Por que completude sozinha é inútil: o detector que suspeita de todos satisfaz completude forte e não ajuda em nada (slide 11). O valor está na exatidão.
- Por que existem duas forças de exatidão: exatidão forte exige nunca errar, o que só é implementável com limites de tempo conhecidos desde o início. Exatidão eventual permite erros antes da estabilização e cobre sistemas parcialmente síncronos, que são o caso realista.
- Por que a suspeita de P é permanente e a do ◇P não: em P, o algoritmo só adiciona a `detected` (slide 17). Em ◇P, o algoritmo tem Restore e precisa dele, porque o timeout pode ser curto demais antes da estabilização (slides 23 e 24).
- Por que o timeout cresce no Algoritmo 2.7: o limite de atraso do sistema é desconhecido. A única evidência de que o timeout está curto demais é uma suspeita desmentida, ou seja, um processo que estava vivo e era suspeito. O algoritmo cresce o delay nesse caso e só nesse caso.
- Por que a eleição de líder é uma forma de detecção de defeitos: a saída do líder depende estritamente da informação sobre falhas, não da computação dos processos (slide 21). Por isso LE sai de P (Algoritmo 2.6) e Ω sai de ◇P (Algoritmo 2.8).
- Por que Ω e não LE com ◇P: LE2 proíbe substituir um líder vivo. Com ◇P, uma suspeita falsa substituiria um líder vivo e violaria LE2 (slide 25). Ω só exige acordo e acerto a partir de um instante, o que sobrevive a erros iniciais.
- Por que o esquema monárquico funciona: basta que o conjunto de suspeitos convirja para o conjunto dos caídos. O de maior rank entre os vivos é estável e correto (slides 22 e 26).
- Por que o cenário dos slides 28 e 29 existe: cada módulo decide com a sua lista local, e listas locais divergem quando os atrasos divergem. Um processo pode suspeitar do líder atual e confiar em outro enquanto os demais confiam no primeiro. Isso não quebra Ω, porque só o acordo eventual é exigido.
- Por que a contagem de mensagens importa: o heartbeat de todos para todos custa O(n²) por janela. Em sistemas grandes isso é caro, e é uma das razões pelas quais implementações reais usam gossip, janelas adaptativas ou acusação indireta (SWIM).

## Exemplos reais

- Apache Cassandra: usa um detector com phi accrual (trabalho de Hayashibara et al., 2004), com o parâmetro `phi_convict_threshold` (padrão 8). O módulo `FailureDetector` acompanha os intervalos entre heartbeats de cada nó e calcula o nível de suspeita a partir da distribuição observada, em vez de aplicar um timeout fixo. Mapeia para o espírito do ◇P: suspeitas podem ocorrer e ser revertidas, e o limiar converte o nível contínuo em decisão binária.
- Akka Cluster: `PhiAccrualFailureDetector` com `phi-threshold` padrão 8.0. Mesmo princípio: o timeout é adaptativo, calculado a partir dos intervalos de heartbeat, o que é a versão prática do Increasing Timeout.
- Kubernetes: as liveness probes do kubelet reiniciam o container após `failureThreshold` falhas consecutivas, o que é um timeout fixo com ação local. No nível de nó, o kubelet renova um lease a cada cerca de 10 segundos e o controlador marca o nó como Unknown após o `node-monitor-grace-period` (padrão 40 segundos). É um detector com completude forte no nível do nó, com o custo de que um nó apenas lento pode ser tratado como morto.
- ZooKeeper: sessões de cliente são mantidas com heartbeats (pings) dentro do session timeout negociado; se o servidor não ouve o cliente nesse intervalo, expira a sessão e apaga os znodes efêmeros. Já a comunicação entre servidores usa timeouts em ticks (`tickTime`, `initLimit`, `syncLimit`) e a eleição é feita pelo protocolo Zab com quórum, que é onde aparece o papel de Ω na prática.
- Serf e memberlist (HashiCorp): protocolo no estilo SWIM, com mensagens Alive, Suspect, Dead e Left. Um nó marcado como Suspect pode se refutar mandando uma mensagem Alive com incarnation maior; se ninguém refuta dentro do suspicion timeout, ele é declarado failed. Suspeita reversível com timeout adaptativo, o análogo prático do ◇P.
- etcd e Raft: o líder manda AppendEntries como heartbeat em intervalos da ordem de 100 ms e cada seguidor tem um election timeout aleatório da ordem de 1 s; quem não ouve o líder dentro do timeout vira candidato e dispara eleição. É uma eleição de líder com temporização aleatória, que cumpre o papel de Ω nos algoritmos de consenso.
- Cassandra, Serf e o próprio P do curso compartilham um detalhe: quem detecta é um módulo local por processo, e as visões podem divergir. Nenhum desses sistemas tem detecção global instantânea.

## Conexões com outros módulos

- Módulo 06 (sincronia e assincronia): o detector é a forma de embutir a suposição temporal. Sistema síncrono sustenta P; sistema parcialmente síncrono sustenta ◇P; sistema assíncrono puro não sustenta nenhum detector com exatidão, só a abstração declarada.
- Módulo 07 (FLP): o detector é a rota de escape. FLP continua valendo, porque o poder extra vem da suposição temporal encapsulada no detector, que é uma hipótese adicional do modelo.
- Módulo 02 (módulos e especificações): o estilo de módulo com eventos e propriedades é o mesmo; os Módulos 2.6 a 2.9 seguem esse padrão, e a redutibilidade é a composição de módulos.
- Módulo 03 (relógios físicos): o timeout crescente pressupõe que o atraso medido inclui deriva de relógio e processamento local, e o limite ∆ precisa cobrir esses termos (slides 16 e 24).
- Módulo 09 (modelo de sistema): fail-stop, fail-noisy, fail-silent, fail-recovery, fail-arbitrary e randomized combinam processos, canais e detector; os quóruns entram junto com o modelo de falha (slides 31 a 33).
- Módulo 10 (broadcast): a troca de listas de suspeitos que transforma completude fraca em forte usa difusão confiável; algoritmos de consenso com P usam UniformReliableBroadcast.
- Módulos 11 a 13 (consenso, Paxos, Raft): P permite consenso com qualquer número de falhas; as classes eventuais exigem maioria e a mais fraca para consenso com maioria é ◇W, com Ω equivalente nesse cenário (resultado do slide 14); Raft e Paxos usam eleição de líder e timeouts no lugar de um detector explícito.
- Módulo 14 (PBFT): a detecção de líder bizantino tem uma abstração análoga (rotating Byzantine leader detection) e o quórum correspondente é o de N > 3f.

## Pegadinhas e erros comuns

1. Trocar completude com exatidão. Completude é sobre quem caiu e não pode ficar sem ser suspeitado; exatidão é sobre não acusar quem está vivo.
2. Dizer que ◇P tem "completude eventual". Não tem. Completude forte é a mesma de P. O que é eventual é a exatidão.
3. Achar que o detector que suspeita de todos é bom, porque tem completude forte. Sem exatidão ele não passa informação (slide 11).
4. Achar que Restore prova que o processo está correto. Restore só desfaz uma suspeita local; o processo pode ser suspeitado de novo e só em ◇P estabilizado a garantia vale para todos os corretos.
5. Achar que `detected` pode diminuir no Algoritmo 2.5. Não pode, e é exatamente por isso que PFD1 vale (slide 17).
6. Esquecer que as listas são locais. Dois processos corretos podem discordar no mesmo instante (slide 7), o que aparece no cenário dos slides 28 e 29.
7. Achar que P é implementável em sistema parcialmente síncrono. Exatidão forte desde o início exige limite conhecido desde o início. Em parcialmente síncrono, o teto é ◇P.
8. Achar que o Increasing Timeout detecta mais devagar sempre. O timeout inicial é curto e pode ser mais rápido que o do P; o crescimento ocorre só quando há suspeita falsa.
9. Achar que o delay cresce a cada ciclo. Cresce só quando `alive ∩ suspected` não é vazio, isto é, quando existe processo vivo que estava suspeito.
10. Achar que dá para implementar LE (Módulo 2.7) com ◇P. O slide 25 diz que não: uma suspeita falsa trocaria um líder vivo e violaria LE2. Com ◇P se chega a Ω.
11. Achar que Ω impede dois líderes em qualquer instante. Antes da estabilização, pode haver líderes diferentes e trocas arbitrárias. Só depois de um instante o acordo vale.
12. Achar que ◇P e P são equivalentes por ambos terem completude forte. Exatidão eventual é estritamente mais fraca. P é estritamente mais forte que ◇P, e ◇P é estritamente mais forte que Ω.
13. Achar que Ω resolve consenso sozinho em qualquer configuração. Com Ω e as demais classes eventuais, consenso exige maioria de processos corretos, e essa exigência é necessária mesmo com ◇P.
14. Contar mal as mensagens: são 2n² por janela (pedidos mais respostas), ou 2n(n-1) sem o envio para si mesmo. Não esquecer que cada processo responde a cada pedido recebido.
15. Confundir "não respondeu dentro do timeout" com "caiu". Essa é a diferença entre suspeita e detecção, e é a origem dos falsos positivos.
16. Achar que o detector viola o FLP. O FLP proíbe consenso determinístico em assincronia total sem hipóteses extras. O detector é a hipótese extra, e por isso não há contradição.

## Resumo de bolso

- Detector de defeitos: módulo local por processo, com lista de suspeitos, que encapsula suposições de tempo e pode errar (slide 7).
- Completude: não deixar de suspeitar de quem caiu. Forte: todos os corretos suspeitam. Fraca: algum correto suspeita.
- Exatidão: limitar alarmes falsos. Forte: ninguém é suspeitado antes de cair. Fraca: algum correto nunca é suspeitado. Eventuais: valem a partir de um instante.
- Classes: P (forte, forte), S (forte, fraca), ◇P (forte, forte eventual), ◇S (forte, fraca eventual), W (fraca, fraca), ◇W (fraca, fraca eventual), Q (fraca, forte) e ◇Q (fraca, forte eventual). Q equivale a P, W a S, ◇Q a ◇P, ◇W a ◇S.
- P: interface com Crash, sem Restore. Implementado pelo Exclude on Timeout em sistema síncrono com timeout fixo ∆.
- ◇P: interface com Suspect e Restore. Implementado pelo Increasing Timeout em sistema parcialmente síncrono, com delay crescendo de ∆ em ∆ quando há suspeita falsa.
- Contagem de mensagens: 2n² por janela no heartbeat de todos para todos.
- LE: líder que só sai quando cai, implementado a partir de P pelo esquema monárquico (maxrank entre os não suspeitos).
- Ω: líder único e correto a partir de um instante, implementado a partir de ◇P e mais fraco que ◇P.
- Eleição de líder é detecção de defeitos vista pelo lado positivo: depende só da informação de falhas (slide 21).
- Suposições temporais: P exige sistema síncrono com limites conhecidos; ◇P exige sistema parcialmente síncrono, com limites e instante de estabilização desconhecidos.
- Resultado citado no slide 14: ◇W é o detector mais fraco que resolve consenso com maioria de corretos, com Ω equivalente nesse cenário.

## Perguntas de autoavaliação

1. O que é um detector de defeitos e por que ele permite raciocinar sem tempo explícito?
É um módulo local por processo que fornece informação sobre falhas por meio de propriedades axiomáticas de completude e exatidão (slide 5). A suposição temporal fica encapsulada no módulo, não na especificação de processos e canais.

2. Qual a diferença entre completude e exatidão?
Completude trata de processos que caíram e não podem passar despercebidos. Exatidão limita as suspeitas falsas sobre processos corretos.

3. Enuncie completude forte e completude fraca.
Forte: eventualmente todo processo que caiu é permanentemente suspeitado por todo processo correto. Fraca: eventualmente todo processo que caiu é permanentemente suspeitado por algum processo correto.

4. Enuncie as quatro exatidões.
Forte: nenhum processo é suspeitado antes de cair. Fraca: algum processo correto nunca é suspeitado. Forte eventual: existe um instante após o qual nenhum processo correto é suspeitado por nenhum correto. Fraca eventual: existe um instante após o qual algum processo correto nunca é suspeitado por nenhum correto.

5. Por que o detector que suspeita de todos é inútil, mesmo com completude forte?
Porque satisfaz completude de forma trivial e não restringe nada: a informação de suspeita deixa de distinguir processos caídos de processos vivos (slide 11).

6. Qual a diferença entre P e ◇P?
Os dois têm completude forte. P tem exatidão forte, permanente, e só tem evento Crash. ◇P tem exatidão forte eventual e eventos Suspect e Restore.

7. Quais suposições temporais estão escondidas em P e em ◇P (exercício 9 da lista)?
P pressupõe sistema síncrono: limites de atraso de mensagem, de processamento e de deriva de relógio conhecidos desde o início, com timeout fixo maior que o pior caso. ◇P pressupõe sistema parcialmente síncrono: existem limites e um instante de estabilização, mas nenhum dos dois é conhecido a priori.

8. Por que a suspeita é monótona em P e não em ◇P?
Porque o Algoritmo 2.5 só adiciona a `detected` e a interface de P não tem Restore. O Algoritmo 2.7 precisa de Restore para desfazer suspeitas causadas por timeout curto antes da estabilização.

9. Como o Exclude on Timeout garante completude forte e exatidão forte?
Completude: um processo caído para de responder, os links perfeitos não entregam mensagem que ninguém enviou, e todo correto acaba adicionando o processo a `detected` para sempre. Exatidão: se q detecta p, p não respondeu dentro de ∆; como ∆ cobre todo o ciclo pedido-processamento-resposta no sistema síncrono, p teria respondido se estivesse correto (slide 16).

10. Como o Increasing Timeout garante completude forte e exatidão forte eventual (atividade 1 do slide 27)?
Completude: um processo caído nunca responde nem restaura a suspeita, então todos os corretos o suspeitam permanentemente. Exatidão eventual: após o ponto em que o sistema fica síncrono, o delay cresce em ∆ a cada suspeita desmentida até superar duas vezes o atraso de transmissão mais processamento e deriva; a partir daí nenhum processo correto é suspeitado por processo correto (slide 24).

11. Quantas mensagens ponto a ponto o detector de heartbeat troca por janela ∆ (exercício 11 da lista)?
2n² por janela: n² pedidos e n² respostas, porque cada processo envia um pedido a cada um dos n processos e responde a cada pedido recebido. Sem o envio para si mesmo, 2n(n-1). Com a otimização de não mandar para detectados, o custo cai com o número de processos ainda não detectados.

12. Por que a eleição de líder pode ser reduzida à detecção de defeitos (exercício 10 da lista)?
Porque a identidade do líder depende estritamente da informação sobre falhas e não da computação dos processos (slide 21). Por isso LE sai de P e Ω sai de ◇P, ambos em algoritmos que só usam eventos do detector.

13. Qual a diferença entre LE (Módulo 2.7) e Ω (Módulo 2.9) e por que LE não sai de ◇P?
LE exige que o líder só seja trocado quando o anterior cai e garante um líder correto eventual. Ω admite trocas arbitrárias e desacordo antes da estabilização e garante acerto e acordo só a partir de um instante. Com ◇P, uma suspeita falsa substituiria um líder vivo e violaria LE2 (slide 25).

14. Argumente ELD1 e ELD2 para o Monarchical Eventual Leader Detection (atividade 2 do slide 27).
ELD1: pela completude forte do ◇P, todo caído é permanentemente suspeitado, então o conjunto Π menos suspeitos converge para os corretos e o de maior rank entre eles, que é correto, é confiado por todos. ELD2: pela exatidão forte eventual, todos os corretos acabam suspeitando exatamente os caídos, logo todos calculam o mesmo líder a partir do mesmo conjunto (slide 26).

15. Descreva como um processo pode confiar em um líder diferente dos demais por causa de atrasos (atividade 3, slides 28 e 29).
Cada módulo decide com a sua lista local. Se as respostas de heartbeat do líder de maior rank chegam atrasadas e fora do timeout em um processo, só ele suspeita do líder e passa a confiar no próximo da ordem, enquanto os demais seguem recebendo as respostas a tempo e confiam no primeiro. Os dois lados estão corretos segundo a especificação, porque o acordo de Ω é apenas eventual.

16. Por que ◇P é estritamente mais forte que Ω?
◇P pode implementar Ω pelo Algoritmo 2.8, porque entrega um conjunto de suspeitos que estabiliza no conjunto exato dos caídos. Ω não entrega esse conjunto, só um processo confiado, e o resultado de CHT 1996 mostra que Ω é o detector mais fraco para consenso com maioria.

17. O que diz o resultado de Chandra, Hadzilacos e Toueg citado no slide 14?
Que qualquer detector capaz de resolver consenso fornece pelo menos tanta informação quanto ◇W, e que ◇W é suficiente com maioria de corretos. Logo ◇W é o detector mais fraco para consenso nesse cenário, e Ω é equivalente a ele.

18. Um detector eventualmente perfeito contradiz o FLP?
Não. O FLP vale para assincronia total sem hipóteses adicionais. O detector é a hipótese extra: ele embute a suposição temporal que o algoritmo usa. Consenso com ◇P e maioria de corretos é possível justamente porque o modelo deixou de ser totalmente assíncrono.

19. Em qual classe da taxonomia você encaixaria o phi accrual failure detector?
No espírito do ◇P: a suspeita é adaptativa e reversível, o limiar converte um nível contínuo de suspeita em decisão, e erros antes da estabilização são tolerados pela especificação. Não é P, porque não há garantia de exatidão permanente desde o início.

20. Cite dois mecanismos reais e diga a que conceito cada um se liga.
Exemplos: heartbeats com timeout fixo das liveness probes do Kubernetes se ligam a P em sistema síncrono; o suspicion do SWIM em Serf e memberlist se liga a ◇P, porque a suspeita pode ser refutada com uma mensagem Alive de incarnation maior; os heartbeats e election timeouts do Raft se ligam a Ω, porque o objetivo é eleger um líder único por termo.
