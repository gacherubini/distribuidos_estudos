# Exercícios - difusão (broadcast)

## Como usar

Este arquivo resolve as 12 questões da lista de difusão do prof. Dotti, com base no módulo 10 (`10-broadcast/README.md`) e nos decks de Cachin, Guerraoui e Rodrigues.

Roteiro: leia a pergunta, tente responder de memória citando as propriedades numeradas, depois confira aqui. As respostas usam a formulação exata das especificações, porque é isso que uma sabatina cobra. Onde há prova, ela vem em passos. Onde há comparação, ela vem em tabela ou em lista de aspectos.

Convenções: BEB = best-effort broadcast, RB = reliable broadcast, URB = uniform reliable broadcast, FRB = FIFO reliable broadcast, CRB = causal reliable broadcast, TO = total order, BCB/BRB = difusões bizantinas. N = número de processos, f = número de falhas.

## Questão 1

As três abstrações compartilham não duplicação e não criação. O que separa é validade e acordo.

| Abstração | Validade | Acordo |
| --- | --- | --- |
| BEB | BEB1: se um correto difunde m, todo correto entrega m | não tem |
| RB | RB1 (livro): se um correto p difunde m, p entrega m | RB4 regular: só obriga se um correto entregou |
| URB | URB1 = RB1 | URB4 uniforme: qualquer processo que entrega obriga os corretos |

**BEB (Módulo 3.1, parte 1, slide 10).** BEB1 validade (liveness), BEB2 não duplicação e BEB3 não criação (safety). Não existe propriedade de acordo. A confiabilidade é responsabilidade apenas do transmissor: se ele crasha no meio do envio, alguns entregam e outros não. Um envio UDP para uma lista de destinos é o exemplo canônico.

**RB regular (Módulo 3.2, parte 1, slide 19).** RB1 a RB3 iguais às de BEB, mais RB4 acordo (liveness): se m é entregue por algum processo correto, então m é eventualmente entregue por todo processo correto. A obrigação nasce do primeiro correto que entregou. Um processo falho que entrega m e depois crasha, sem que nenhum correto tenha entregado, não obriga ninguém: é a fraqueza da variante regular. O slide 20 escreve "RB1 = BEB1"; a formulação exata do livro é mais fraca em RB1, e o efeito prático forte vem de RB4.

**URB (Módulo 3.3, parte 1, slide 28).** URB1 a URB3 iguais, mais URB4 acordo uniforme: se m é entregue por algum processo, correto ou falho, então m é eventualmente entregue por todo processo correto. A entrega de quem quer que seja obriga os corretos. O motivo prático está no slide 61: um processo entrega, age no mundo externo (o foguete) e crasha; no RB os corretos não são obrigados a entregar a mesma mensagem, no URB são.

**A diferença de estratégia.**

- BEB: enviar uma vez para todos, sem repasse (Algoritmo 3.1, parte 1, slide 35). Custo O(N).
- RB: repassar a mensagem recebida, para que os corretos se ajudem a espalhar. O eager repassa sempre, sem detector, O(N²) (Alg 3.3, parte 1, slide 52). O lazy repassa só quando a origem é detectada falha, com detector perfeito, O(N) sem falhas (Alg 3.2, parte 1, slide 47).
- URB: repassar e atrasar a entrega até existir evidência de que a mensagem não se perderá. All-ack entrega quando todos os corretos viram (Alg 3.4, parte 1, slide 63); majority-ack entrega quando mais de N/2 viram, sem detector, com N > 2f (Alg 3.5, parte 1, slide 69).

Em uma linha: BEB não tem acordo; RB tem acordo não uniforme, que só vale quando um correto entregou; URB tem acordo uniforme, que vale a partir de qualquer entrega.

Exemplo real: o produtor do Kafka com `acks=all` espera o ISR inteiro confirmar antes de considerar a mensagem commitada. É a disciplina do all-ack aplicada a um subconjunto de réplicas: não publicar antes de o conjunto relevante ter a cópia.

## Questão 2

**Estratégia.**

Lazy (Algoritmo 3.2, parte 1, slide 47): otimista. Quem recebe entrega na hora e guarda em `from[s]`. Só repassa quando há evidência de que a origem morreu: ou a mensagem chegou depois de s sair de `correct`, ou o handler de Crash percorre `from[s]` e reenvia tudo. Usa beb mais detector perfeito P. Modelo fail-stop.

```
upon ⟨beb, Deliver | p, [DATA, s, m]⟩ do
    if m ∉ from[s] then
        ⟨rb, Deliver | s, m⟩; from[s] += m;
        if s ∉ correct then ⟨beb, Broadcast | [DATA, s, m]⟩
upon ⟨P, Crash | p⟩ do
    correct -= p; forall m ∈ from[p] do ⟨beb, Broadcast | [DATA, p, m]⟩
```

Eager (Algoritmo 3.3, parte 1, slide 52): pessimista. Assume que a origem pode ter morrido e repassa toda mensagem entregue, imediatamente, sem detector. Modelo fail-silent.

```
upon ⟨beb, Deliver | p, [DATA, s, m]⟩ do
    if m ∉ delivered then
        delivered += m; ⟨rb, Deliver | s, m⟩;
        ⟨beb, Broadcast | [DATA, s, m]⟩
```

**Custo.**

- Lazy: N mensagens por difusão. Cada defeito detectado gera mais N mensagens por processo que guardava mensagens daquela origem. Com f falhas detectadas por M processos, o slide 51 propõe N + f*M*N. Sem falhas, O(N).
- Eager: N mensagens no broadcast mais N em cada entrega, O(N²) (slide 58).

**Trade-off.** Lazy paga menos no caso bom e precisa da completude do detector perfeito, que é o que garante o acordo. Eager não precisa de detector e paga O(N²) sempre, inclusive sem falha alguma. Regra prática: se o modelo tem detector perfeito e falhas são raras, lazy; se o modelo não tem detector, eager.

## Questão 3

Proposição: o lazy rb satisfaz RB4. Se um processo correto r rb-entrega m com origem s, então todo processo correto rb-entrega m.

Hipótese: r é correto e rb-entregou m. A origem s pode ser correta ou estar falha (fail-stop: falha é crash, sem recuperação). P é um detector perfeito.

Passo 1, de onde veio a entrega. No algoritmo, `⟨rb, Deliver | s, m⟩` só é disparado dentro do handler de `⟨beb, Deliver | p, [DATA, s, m]⟩` e exige m ∉ from[s]. Logo r beb-entregou m e registrou m em from[s].

Passo 2, caso s correto. s executou `⟨beb, Broadcast | [DATA, s, m]⟩` ao rb-difundir m. Pela validade do beb (BEB1, links perfeitos), todo processo correto beb-entrega m. Cada um entra no handler e rb-entrega m. Fim.

Passo 3, caso s falho e r já tinha detectado o crash. Se `⟨P, Crash | s⟩` ocorreu em r antes da beb-entrega de m, então s ∉ correct nesse momento, e o próprio handler de entrega repassa m por beb. Pela validade do beb, todo correto beb-entrega m e rb-entrega m.

Passo 4, caso s falho e r ainda não tinha detectado o crash. Ainda assim m entra em from[s]. Como s é falho e P é perfeito (completude forte), cedo ou tarde `⟨P, Crash | s⟩` ocorre em r. O handler percorre from[s], encontra m e repassa m por beb. Pela validade do beb, todo correto beb-entrega m e rb-entrega m.

Passo 5, o caso do enunciado. "O sender falha depois de enviar a alguns e antes de enviar a todos" cai no passo 3 ou no passo 4. Quem recebeu tem m em from[s], e o repasse de um correto que recebeu salva quem não recebeu. A prova não exige que todos tenham recebido o primeiro envio. Exige só que algum correto tenha entregado, que é a hipótese de RB4, e que esse correto repasse na hora (passo 3) ou quando P anunciar o crash (passo 4).

Conclusão: todo processo correto rb-entrega m. Como r era um correto qualquer que entregou m, RB4 vale.

Notas que valem ponto:

- A prova usa só a completude forte de P. A exatidão forte não é necessária para o acordo; uma suspeita falsa só gera repasses extras.
- Sem completude, o acordo cai: um correto que recebeu m nunca detectaria o crash de s e nunca repassaria. Por isso o lazy rb é fail-stop.
- A hipótese de RB4 importa. Se apenas um processo falho entregou m e crashou sem repassar, o antecedente de RB4 é falso e nada é devido. É exatamente a fraqueza da variante regular, e o gancho para a questão 4.

## Questão 4

**O problema.** No lazy e no eager, o processo entrega e depois repassa. Se ele crasha entre a entrega e o repasse, os corretos podem nunca ver a mensagem, e RB4 não é violado se o falho era o único que entregou. Só que o falho já pode ter agido no mundo externo. O livro observa que nem trocar beb por rb dentro do lazy ou do eager resolve, porque a ordem é entregar antes de repassar (seção 3.4.2).

**O cuidado adicional: separar "vi a mensagem" de "posso entregar".** Os algoritmos uniformes condicionam a entrega a evidência de que a mensagem já se espalhou entre quem importa.

All-ack (Alg 3.4, parte 1, slide 63):

- Ao beb-entregar m, o processo registra o remetente em `ack[m]` e repassa m uma vez.
- `candeliver(m) = correct ⊆ ack[m]`. Só entrega quando todos os processos ainda considerados corretos viram e repassaram m.
- O detector perfeito é parte do cuidado: `correct` só encolhe, e um processo morto deixa de bloquear a entrega.

Majority-ack (Alg 3.5, parte 1, slide 69):

- Mesmo esqueleto, sem detector, entregando quando `#ack[m] > N/2`.
- O quórum substitui o conhecimento exato de quem está vivo, ao custo da hipótese N > 2f.

| Algoritmo | Condição de entrega | Hipótese extra | Por que dá uniformidade |
| --- | --- | --- | --- |
| all-ack | correct ⊆ ack[m] | detector perfeito | entrega só quando todos os corretos reais já repassaram |
| majority-ack | #ack[m] > N/2 | N > 2f | todo quórum de maioria contém um correto, que repassa |

Em uma linha: não entregar cedo demais. A entrega é um compromisso, porque a aplicação pode agir; o algoritmo só se compromete quando a mensagem já está garantida para os corretos, por espera geral ou por interseção de quórum.

## Questão 5

Hipóteses: fail-silent, no máximo f processos falhos, N > 2f. Algoritmo 3.5, parte 1, slide 69: cada processo, ao beb-entregar `[DATA, s, m]`, adiciona o remetente a `ack[m]` e repassa m uma vez; `candeliver(m) = #ack[m] > N/2`.

**Lema.** Se um processo correto p beb-entrega m, então p eventualmente urb-entrega m.

Prova do lema. Ao beb-entregar m, p adiciona o remetente a ack[m] e repassa m por beb, se ainda não tinha repassado. Pela validade do beb, todo processo correto beb-entrega m e também repassa m. Como há ao menos N - f corretos e N > 2f implica N - f > N/2, o conjunto ack[m] em p passa a ter mais de N/2 entradas. A condição candeliver vale e p entrega.

**Teorema (URB4).** Se algum processo, correto ou falho, urb-entrega m, então todo processo correto urb-entrega m.

Passo 1. Seja p o processo que entregou m. No momento da entrega, `#ack[m] > N/2` em p. Cada elemento de ack[m] é um processo que beb-difundiu m, porque foi essa a origem do DATA que p recebeu.

Passo 2 (interseção de quóruns). Há no máximo f falhos, e f < N/2 porque N > 2f. Um conjunto com mais de N/2 processos não cabe dentro dos f falhos. Logo ack[m] contém ao menos um processo correto q.

Passo 3 (o correto propaga). q é correto e q ∈ ack[m], então q beb-difundiu m. Pela validade do beb, todo processo correto beb-entrega m.

Passo 4 (fecha pelo lema). Pelo lema, todo processo correto que beb-entrega m eventualmente urb-entrega m. Logo todo correto urb-entrega m.

**O caso do sender que falha.** Se s envia para um subconjunto e crasha, há dois desfechos possíveis. Se nenhum ack chega a uma maioria, ninguém entrega e URB4 vale por vacuidade. Se algum ack passa de N/2, o passo 2 garante que um correto viu m, e os passos 3 e 4 arrastam todos os corretos. É o efeito tudo ou nada: a mensagem ou é entregue por todos os corretos, ou por nenhum.

Por que maioria: dois quóruns quaisquer de mais de N/2 se cruzam; como a maioria dos processos é correta, o cruzamento contém um correto. Os acks podem vir de falhos, mas um quórum inteiro de falhos é impossível com N > 2f.

## Questão 6

**Estado e regras (Alg 3.14, parte 1, slides 91 e 92).**

- `past`: lista de (s, m) das mensagens já entregues, que precisam ser disseminadas junto com as próximas mensagens.
- `ack[m]`: conjunto de processos que já confirmaram ter entregue m.
- `correct`: processos considerados corretos; encolhe com Crash de P.

Regras de desalocação:

1. Ao crb-entregar m, se `self ∉ ack[m]`, o processo se registra e faz rb-broadcast de `[ACK, m]`. Uma confirmação por mensagem, por processo.
2. Ao rb-entregar `[ACK, m]` de p, adiciona p a `ack[m]`.
3. Quando `correct ⊆ ack[m]`, remove de past todas as entradas `(s', m')` com `m' = m`.
4. Ao receber `Crash | p`, remove p de correct. Processos mortos não bloqueiam mais a purga.

**Custo.**

- Confirmações: um ACK por mensagem entregue, disseminado por rb. Cada ACK por rb custa O(N) ponto a ponto no melhor caso e O(N²) no eager, então a contabilidade do livro é O(N²) mensagens ponto a ponto por ACK (parte 1, slide 92). Não há rodadas síncronas; as confirmações são assíncronas e podem ser agrupadas em lote.
- Estado por par (p, m): um bit ou id em `ack[m]`. Estado por mensagem: a entrada (s, m) em past, com a mensagem.
- Latência: os ACKs ficam fora do caminho crítico da entrega causal. Não atrasam a entrega de dados.

**Trade-off.** Paga banda para liberar memória. Sem isso, `past` cresce linearmente com o tempo e nunca encolhe, o que o slide 90 chama de enorme em execuções longas. A dependência do detector é o segundo trade-off: a exatidão forte de P (não suspeitar de quem está vivo) é o que torna a purga segura, porque um processo só sai de `correct` se realmente crashou. Se a completude de P falhar, o erro é conservador: a mensagem fica esperando um ACK que nunca chega, e a memória não é liberada. Se a exatidão forte falhar, um correto pode ser removido cedo e uma mensagem purgada antes de todos a terem entregue, o que pode quebrar a ordem causal.

Alternativa que evita o problema: o waiting causal broadcast (Alg 3.15, parte 1, slide 93) não guarda `past`. Troca o garbage collection por um vetor de N contadores e por alguma espera na entrega.

## Questão 7

**Causal implica FIFO? Sim.**

Argumento. FIFO exige que, se um processo difunde m1 antes de m2, nenhum correto entregue m2 antes de m1 (FRB5). Ora, se p difunde m1 antes de p difundir m2, então m1 → m2 pela condição (a) da relação causal (parte 1, slide 85). CRB5 proíbe entregar m2 sem ter entregue m1. Logo todo crb satisfaz FRB5. O deck diz isso diretamente: a primeira condição da ordem causal é um caso particular, e a entrega causal implica FIFO (parte 1, slide 88). Um crb é também um frb.

**FIFO implica causal? Não.**

Contraexemplo com origens diferentes:

```
p: broadcast(m1) ----------------------> link lento para r
q:      deliver(m1); broadcast(m2) ----> link rápido para r
r:                         entrega m2 e depois entrega m1
```

- FIFO: as mensagens de p são só m1; as de q, só m2. Não há inversão dentro de uma mesma origem, então FRB5 vale.
- Causal: m1 → m2 pela condição (b), porque q entregou m1 e depois difundiu m2. CRB5 exige m1 antes de m2 em todo processo. r viola.

**Argumento estruturado.**

- Causal é estritamente mais forte que FIFO. Causal ⊃ FIFO.
- FIFO só olha o número de sequência de cada origem; dependências entre origens passam batido.
- Causal também não é ordem total: mensagens concorrentes podem ser entregues em ordens diferentes por processos diferentes.

## Questão 8

| Aspecto | No-waiting (Alg 3.13, parte 1, slide 90) | Waiting (Alg 3.15, parte 1, slide 93) |
| --- | --- | --- |
| O que vai na mensagem | lista `mpast` com o passado causal | vetor `W` de N contadores |
| Tamanho da mensagem | cresce com o tempo (linear) | constante, O(N) contadores |
| Mensagens extras | nenhuma além do rb de baixo | nenhuma além do rb de baixo |
| Entrega | imediata ao rb-entregar: entrega o mpast que falta, na ordem da lista, e depois m | pode esperar: só entrega quando `W ≤ V` |
| Estado no receptor | `delivered` e `past` (passado completo) | `V`, `lsn` e `pending` (só o que está fora de ordem) |
| GC do passado | precisa do Alg 3.14: ACKs por rb, O(N²) ponto a ponto, detector perfeito | não há passado para coletar |
| Latência | nenhuma adicionada | possível atraso; uma rb-entrega pode destravar várias entregas |
| Banda | alta, por causa do tamanho das mensagens | baixa |
| Complexidade da prova | a ordem sai da própria lista carregada | invariante do relógio vetorial e monotonicidade |
| Modelo | rb embaixo, sem detector (o GC precisa de P) | rb embaixo, sem detector |
| Uso típico | execuções curtas ou com passado otimizado | execuções longas, com estado limitado |

Pseudocódigo curto para fixar a diferença. No-waiting:

```
p: rb-broadcast [DATA, past, m]; past += (p, m)
q: on rb-deliver [DATA, mpast, m]:
     for each (s, n) ∈ mpast, na ordem da lista:
         if n ∉ delivered then deliver(n)
     deliver(m)
```

Waiting:

```
p: W := V; W[p] := lsn; lsn += 1
   rb-broadcast [DATA, W, m]
q: on rb-deliver [DATA, W, m]:
     pending += (p, W, m)
     while ∃ (p', W', m') ∈ pending com W' ≤ V:
         V[p'] += 1; deliver(p', m'); remove de pending
```

**Leitura de engenharia.** Os dois resolvem o mesmo problema com recursos diferentes. No-waiting empurra o custo para banda e memória; waiting empurra para a latência e para o buffer de mensagens fora de ordem. Alguém precisa carregar a informação de dependência: ou a lista completa, ou um resumo compacto que permite reconstruí-la. Em número de mensagens os dois empatam com o rb de baixo: zero mensagens extras. Em execuções longas, o passado do no-waiting fica inviável, e é por isso que a variante waiting, com vector clocks, é a que aparece em sistemas reais.

## Questão 9

Broadcast atômico é o TO broadcast: rb mais ordem total. A propriedade extra é TOB5: se p e q são corretos e ambos entregam m1 e m2, então p entrega m1 antes de m2 se e somente se q entrega m1 antes de m2 (Módulos 6.1 e 6.2; parte 1, slides 95 a 97).

**A dificuldade central: ordenar é decidir.** Para entregar a próxima mensagem, os processos precisam concordar sobre qual é a próxima. Cada rodada é uma decisão sobre o próximo conjunto de mensagens, e essa decisão tem que ser tomada sem saber o futuro. Um processo morto nunca responde; um processo lento é indistinguível de um morto. Se o algoritmo espera para sempre por um suspeito, perde liveness. Se decide sem ele, pode decidir errado, porque a mensagem atrasada ainda poderia chegar e teria que vir antes. Esse dilema é exatamente o do consenso.

**Equivalência com consenso.** Nos dois sentidos.

- De TO para consenso: cada processo TO-difunde sua proposta; decide o primeiro valor entregue. A ordem total garante que todos decidem igual.
- De consenso para TO: Algoritmo 6.1 (parte 1, slides 95 a 97). O rb entrega mensagens em um conjunto sem ordem; a cada rodada abre-se uma instância de consenso que decide o próximo conjunto; uma função de ordenação determinística, igual em todos, produz a ordem das entregas. Como a decisão é comum e a função é determinística, a ordem sai idêntica em todos.

Logo TO broadcast e consenso são equivalentes: têm exatamente as mesmas possibilidades de solução.

**FLP.** No modelo assíncrono, sem limite para atrasos e velocidades relativas, com pelo menos uma falha por crash, nenhum algoritmo determinístico de consenso garante terminação (módulo 07). O argumento clássico: o adversário mantém dois processos na borda da decisão atrasando uma única mensagem, e o algoritmo não consegue distinguir crash de lentidão. Se decide, pode violar acordo; se espera, pode esperar para sempre. Como TO é equivalente a consenso, o TO broadcast determinístico herda a impossibilidade. É a resposta que o deck deixa amarrada nos slides 96 e 97 e no módulo 07.

**Saídas na prática.**

- Hipóteses de tempo e detector de falhas: sincronia parcial com timeouts e líder. Paxos, Raft e ZAB. A safety nunca depende do tempo; a liveness depende de os timeouts eventualmente acertarem. ZooKeeper/ZAB sequencia com zxid e commita com quórum de maioria; Raft commita por maioria e elege líder por termo.
- Aleatoriedade: Ben-Or e as variantes bizantinas de acordo dão terminação com probabilidade 1.
- Enfraquecer a garantia: gossip e blockchains trocam ordem determinística por ordem probabilística. Bitcoin espalha blocos por flooding e reorganiza a cadeia pela prova de trabalho; forks e reorgs são a manifestação do "sem garantia determinística".
- Limites de falha: crash tolera f < N/2, por causa do quórum de maioria; bizantino sobe para N > 3f e exige autenticação.

Resumo: a ordem total exige decisão, e decidir sob incerteza num sistema assíncrono com falhas é o problema que o FLP proíbe. Toda solução prática adiciona uma hipótese, aleatoriedade ou uma garantia mais fraca.

## Questão 10

**Vantagens do gossip.**

1. Escala e carga. Não há ack positivo de todos nem implosão de acks (parte 2, slides 5 e 6). Cada infectado escolhe k destinos e a carga se distribui.
2. Parâmetros ajustáveis. O fanout k e a profundidade R controlam cobertura, redundância e número de rodadas. k maior cobre mais rápido, ao custo de mais redundância (slide 11).
3. Modelo de falhas mais fraco. Roda sobre fair-loss links, sem links perfeitos e sem detector de falhas (slide 10).
4. Reparo barato. O lazy probabilistic faz push na primeira fase e pull na segunda; o pedido de retransmissão é muito menor que a mensagem, e o timeout aceita a perda e pula o gap (slides 23 a 25).
5. Robustez a churn, com milhares ou milhões de nós, o que a difusão confiável com acks não alcança. Cassandra usa gossip para estado de membros e heartbeat; Bitcoin e a beacon chain da Ethereum usam gossip para transações e blocos.

**Desvantagens do gossip.**

1. Sem garantia determinística. PB1: existe ε > 0 tal que a probabilidade de todos os corretos entregarem é ao menos 1 - ε (slide 8). Um processo pode nunca ser escolhido (slide 12). Aumentar k e R reduz a probabilidade, nunca a anula.
2. Redundância. Muitas cópias circulam pela rede e a banda é desperdiçada; o ajuste de k é o trade-off entre cobertura e custo (slide 11).
3. Sem ordem. Não garante FIFO, causal nem total; processos podem entregar em ordens diferentes.
4. Sem acordo. Não serve para commit de máquina de estados; gossip dissemina, não decide.
5. Cauda de latência. No exemplo do slide (N = 100, k = 10, f = 25), a cobertura estimada é 0,63 em 2 rodadas e 0,9921 em 4; a cauda é geométrica e nunca fecha de vez (slides 19 a 22).
6. Adversários. Nós bizantinos distorcem as estimativas; gossip não é à prova de bizantino.

Em uma linha: gossip troca a garantia determinística por escalabilidade e robustez. Use quando a aplicação tolera perda e desordem; use difusão confiável quando precisa de acordo, ordem ou entrega garantida.

## Questão 11

Contexto: BCB com sender s, N > 3f, links autenticados (AuthPerfectPointToPointLinks, Algoritmo 2.4, parte 3, slide 14). O modelo é fail-arbitrary: o processo pode se desviar de qualquer forma das instruções (parte 3, slide 7). Os comportamentos abaixo são todos permitidos a s.

1. **Equívoco (equivocation).** Assinar e enviar `[SEND, m]` para uns e `[SEND, m']` para outros, com m ≠ m' (parte 3, slide 15). Sem proteção, metade dos corretos forma quórum para m e a outra metade para m', e a consistência quebra. O que segura: a entrega exige echos iguais de um quórum de mais de (N+f)/2, e dois quóruns desses se cruzam em mais de f processos. Como só há f bizantinos, o cruzamento tem um correto, que ecoou um valor só. Logo m = m', o que dá BCB4 (parte 3, slides 20 e 31).
2. **Enviar só para um subconjunto.** Mandar o SEND para uma parte da rede e ignorar o resto. Quem recebe pode formar quórum e entregar; quem não recebe nunca forma. A consistência continua valendo, quem entrega entrega a mesma coisa, mas a totalidade não. Esse comportamento é permitido em BCB e é o motivo de existir o BRB (parte 3, slides 19 e 30).
3. **Omissão e atraso.** Segurar o SEND, enviá-lo em ordens diferentes para processos diferentes ou parar de responder no meio. O efeito é particionar a entrega no tempo: alguns entregam cedo, outros tarde, outros nunca. Não quebra consistência, afeta liveness e deixa parte dos corretos sem entrega.
4. **Mensagens forjadas.** Sem autenticação, se passar por outro processo, injetar ECHOs falsos e capturar mensagens nos links. Com autenticação, o receptor verifica MAC ou assinatura e descarta o que não confere (parte 3, slide 8). A autenticação impede forjar mensagens de corretos, mas não impede s de assinar duas mensagens contraditórias (parte 3, slide 15).
5. **Participar de forma contraditória em outras instâncias.** Em uma instância cujo sender é outro processo correto, o bizantino manda ECHO de um valor falso ou omite o ECHO para tentar impedir o quórum. Com quórum de mais de (N+f)/2 e N > 3f, os 2f+1 corretos bastam para o quórum; os f bizantinos não conseguem bloquear o progresso (parte 3, slides 20 e 41).
6. **Interferir na primitiva de baixo.** Como controla a própria pilha, o bizantino pode interferir no beb de baixo e tentar fazer processos corretos entregarem mensagens diferentes, violando acordo ou não duplicação (parte 3, slide 16). Por isso cada instância de difusão é modelada com suas próprias propriedades e os corretos filtram o que é consistente.
7. **Parar de responder.** A falha mais branda dentro do fail-arbitrary. O progresso usa N - f respostas, porque bizantinos podem não responder, e mesmo entre as N - f até f podem ser falsas, o que leva a N > 3f (parte 3, slide 41).

O que não dá para exigir: não existe variante uniforme de BCB. O bizantino pode agir de forma arbitrária, inclusive entregar internamente qualquer valor, e nenhum mecanismo garante nada sobre as ações dele (parte 3, slide 15). As garantias são sobre os corretos entre si.

## Questão 12

| Propriedade | BCB (Módulo 3.11, parte 3, slide 18) | BRB (Módulo 3.12, parte 3, slide 30) |
| --- | --- | --- |
| Validade | BCB1: sender correto difunde m, todo correto entrega m | BRB1 = BCB1 |
| Não duplicação | BCB2: todo correto entrega no máximo uma mensagem | BRB2 = BCB2 |
| Integridade | BCB3: se um correto entrega m com origem p, e p é correto, p difundiu m | BRB3 = BCB3 |
| Consistência | BCB4: se um correto entrega m e outro entrega m', m = m' | BRB4 = BCB4 |
| Totalidade | não tem | BRB5: se alguma mensagem é entregue por algum correto, todo correto entrega alguma mensagem |
| Com sender falho | alguns corretos podem não entregar; quem entrega entrega igual | ou todos os corretos entregam a mesma m, ou ninguém entrega |
| Algoritmo típico | authenticated echo (2 rounds, quórum de echos > (N+f)/2) ou signed echo (assinaturas, O(N) mensagens) | double echo SEND/ECHO/READY; > f READYs amplificam, > 2f READYs entregam |
| Custo | O(N²) no echo autenticado; O(N) no signed | O(N²) |
| Hipóteses | fail-arbitrary, links autenticados, N > 3f | idem |

**A diferença em uma frase.** BCB garante consistência: quem entrega, entrega a mesma mensagem. BRB acrescenta totalidade: se alguém entrega, todos os corretos entregam alguma mensagem. Consistência mais totalidade dão o efeito de acordo de um rb.

**O buraco que a totalidade tapa.** No BCB de dois rounds, um sender falho pode ter mandado o SEND só para parte do sistema. Essa parte forma o quórum de echos e entrega; a outra parte nunca vê nada. A consistência não foi violada, mas corretos ficaram de fora. No BRB, quem viu echos suficientes manda READY, e o READY se espalha: quando um processo vê mais de f READYs, ele também manda READY, o que amplifica o testemunho; quando vê mais de 2f, entrega. Assim, se um correto entregou, o READY dele chega aos demais e todos chegam ao limiar de entrega (parte 3, slides 31 e 32). É o mesmo double echo que vira PBFT no módulo 14.

**O que os dois têm em comum.** Nenhum tem variante uniforme: o bizantino age de forma arbitrária e nenhum mecanismo responde por ele (parte 3, slide 15). A diferença entre BCB e BRB é sobre totalidade, e não sobre uniformidade. Ambos exigem N > 3f, links autenticados e quóruns de 2f+1, e várias instâncias podem ser combinadas em um Byzantine broadcast channel, consistent ou reliable (parte 3, slide 17).
