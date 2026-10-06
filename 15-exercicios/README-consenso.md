# Exercícios - consenso, Paxos, Raft e PBFT

## Como usar

Este arquivo resolve as 16 questões da Lista 2 do prof. Dotti. Cada resposta é um gabarito comentado, escrito para ser lido depois de uma tentativa própria. As citações (slide N) apontam para os decks descritos nos READMEs dos módulos:

- 11-consenso: deck de 114 slides, capítulo 5 do livro de Cachin, Guerraoui e Rodrigues.
- 12-paxos-e-raft: decks de Paxos, Paxos Made Moderately Complex (MMC) e Raft.
- 14-pbft: deck do paper de Castro e Liskov, 33 slides.
- 07-flp: deck do resultado de Fischer, Lynch e Paterson, 30 slides.

Termos técnicos ficam em inglês quando consagrados: ballot, slot, quorum, view change, prepare, commit, leader, follower, crash.

## Questão 1

Consenso é a abstração em que um conjunto de processos chega a um único valor comum a partir dos valores que cada um propõe. É a peça central da replicação de máquina de estados: cada posição do log replicado é uma instância de consenso, e o valor decidido é o comando daquela posição.

Interface (slides 5 e 6 do módulo 11). A abstração tem dois eventos:

- requisição `⟨c, Propose|v⟩`: o processo propõe o valor privado v.
- indicação `⟨c, Decide|v⟩`: o processo aprende o valor decidido v.

O ato de propor é local. A partir dele os processos trocam mensagens. Instâncias de consenso distintas não interagem entre si. O deck assume que todo processo correto propõe algum valor (slide 5); sem essa suposição, a validade fica vazia e a terminação perde sentido.

Propriedades (slide 6, Módulo 5.1 do livro). Para todo processo correto:

- C1 Termination: todo processo correto eventualmente decide algum valor.
- C2 Validity: se um processo decide v, então v foi proposto por algum processo.
- C3 Integrity: nenhum processo decide duas vezes.
- C4 Agreement: dois processos corretos não decidem valores diferentes.

C1 e C3 juntos dão a decisão única por processo. C2 impede o protocolo de inventar valor. C4 é a propriedade que dá nome ao problema: dois corretos que decidem, decidem o mesmo valor. Note que C4 compara apenas processos corretos.

Consenso regular versus uniforme (slides 19, 20 e 47). A variante uniforme troca C4 por UC4 Uniform agreement: dois processos quaisquer não decidem valores diferentes. UC1 a UC3 são iguais a C1 a C3. A diferença é o alcance: no uniforme, um processo que decide e depois falha também entra na comparação. O cenário que separa as duas (slide 50): p decide v e falha antes de a decisão chegar aos outros, e os demais decidem w. O consenso regular permite essa execução, porque p não é correto. O uniforme proíbe.

Relação entre as variantes. Todo algoritmo de consenso uniforme é também regular, porque UC4 implica C4. O contrário não vale para os algoritmos fail-stop do módulo. No modelo fail-noisy, a relação se inverte: qualquer algoritmo de consenso é uniforme (slide 99), porque um processo lento suspeitado para sempre é indistinguível de um processo caído.

## Questão 2

Enunciado exato do FLP (slides 5, 6 e 8 do módulo 07). Não existe protocolo determinístico que resolva consenso em um sistema assíncrono, com canais confiáveis e sem detector de falhas, tolerando até uma falha de parada, de modo a garantir a terminação junto com as propriedades de safety. Equivalentemente: todo protocolo de consenso determinístico para esse modelo tem execuções admissíveis que nunca decidem.

Hipóteses do modelo (slides 8, 9 e 10):

- N maior ou igual a 2 processos.
- Assincronia total: sem limite para atraso de mensagens e sem hipótese sobre velocidades relativas dos processos.
- Canais confiáveis: toda mensagem é entregue corretamente e exatamente uma vez, com atraso arbitrário e fora de ordem.
- No máximo uma falha de parada, sem recuperação.
- Nenhuma habilidade de detectar a morte de um processo. Um processo não distingue um processo morto de um processo muito lento.
- Sem falhas bizantinas. Processos determinísticos.

O que "impossibilidade" cobre (slide 6). Não significa que o algoritmo nunca decide em nenhuma execução. Significa que existem execuções em que ele não decide; logo a terminação não é garantida. As propriedades de safety (C2, C3, C4) continuam alcançáveis no modelo assíncrono. O alvo da prova é a liveness, C1.

A prova usa a forma mais fraca de consenso (slide 9): binário, com um único processo decidindo, os que decidem concordando, e com 0 e 1 possíveis como decisão. Impossibilidade para a forma fraca implica impossibilidade para todas as formas mais fortes.

O que a prova mostra, em três lemas:

- Lema 1, comutatividade (slide 15): schedules de processos disjuntos comutam e levam à mesma configuração.
- Lema 2 (slide 20): existe configuração inicial bivalente. Se não existisse, haveria duas configurações iniciais adjacentes, 0-valente e 1-valente, diferindo apenas no valor inicial de um processo p. Uma run decisora em que p não dá passos é indistinguível para os demais e decidiria o mesmo valor nos dois casos; se o valor é 1, a 0-valente fica bivalente, se é 0, a 1-valente fica bivalente. Contradição. A possibilidade de falha entra aqui: a run em que p fica em silêncio só precisa terminar porque o protocolo tolera uma falha.
- Lema 3, pumping (slides 21 a 26): se C é bivalente e o evento e é aplicável a C, existe configuração bivalente alcançável a partir de C com e aplicado por último. No caso de eventos de processos diferentes, a comutatividade dá D1 = e'(D0), e um passo a partir de 0-valente não pode gerar 1-valente. No caso de eventos do mesmo processo, usa-se uma run decisora sigma a partir de C0 sem passos de p; por comutatividade, A = sigma(C0) alcançaria E0 (0-valente) via e e E1 (1-valente) via e' seguido de e, tornando A bivalente, contra o fato de A ser univalente por fechar uma run decisora.

A execução hostil (slide 16 e artigo). Um escalonador adversarial começa pela configuração inicial bivalente garantida pelo Lema 2 e, em cada etapa, mantém bivalência usando o Lema 3: escolhe um processo em fila circular, entrega a mensagem mais antiga endereçada a ele e escolhe a configuração bivalente resultante. A fila circular dá infinitos passos a todo processo, toda mensagem acaba sendo a mais antiga em algum momento e, portanto, é entregue. A run é admissível e nenhum processo falha. Ainda assim, nunca decide, porque toda etapa termina em configuração bivalente. Teorema: todo protocolo parcialmente correto tem alguma run admissível que não é decisora.

Consequência prática. Não dá para garantir terminação em assincronia pura. Sistemas reais preservam safety sem hipótese de tempo e condicionam a liveness a sincronia parcial ou a um detector de líder eventual. É o que Raft, Paxos e PBFT fazem.

## Questão 3

Os dois modelos diferem no pressuposto temporal e no detector de falhas.

| Aspecto | fail-stop | fail-noisy |
| --- | --- | --- |
| Falhas | parada, sem recuperação | parada, sem recuperação |
| Tempo | modelo sincrônico, tempos conhecidos | assíncrono, com sincronia parcial eventual |
| Detector | P, detector perfeito | ◇P, eventualmente perfeito, e Ω para liderança |
| Propriedades do detector | completude forte e exatidão forte desde sempre | completude forte sempre, exatidão forte eventual, suspeitas reversíveis |
| Falhas toleradas | f < N, basta um processo correto | N > 2f, maioria de corretos |
| Algoritmos do módulo | flooding e hierárquico, regulares e uniformes | epoch change, epoch consensus e leader-driven |

Detector perfeito P (slides 22 e 59). Exatidão forte: nunca suspeita de um processo correto. Completude forte: todo processo que falha é suspeitado para sempre. O algoritmo pode confiar na detecção: quando P acusa, o processo está mesmo morto, e o conjunto `correct` é exato.

Detector eventualmente perfeito ◇P (slides 59 a 62). Antes da estabilização, o detector pode errar de forma arbitrária e as suspeitas podem ser desfeitas. A exatidão forte vale apenas a partir de um instante. Ω, o detector de líder eventual, é implementável a partir de ◇P pelo Algoritmo 2.8: o líder é o processo não suspeitado de maior rank. Ω dá ELD1 e ELD2, ou seja, todo correto acaba confiando no mesmo líder correto.

Implicações nos algoritmos.

1. Onde o detector é perfeito, dá para esperar por todos os processos do conjunto `correct`. O flooding decide quando o conjunto de remetentes se repete, e o hierárquico decide no round do rank que não falhou. Como as falhas são observadas com exatidão, f < N basta: com um único processo correto o consenso ainda fecha. Não há quórum de maioria.
2. Onde a suspeita pode ser falsa, esperar por "todos os corretos" não é possível, porque o processo suspeitado pode estar correto e apenas lento. A única garantia é a interseção de quóruns de maioria. Daí N > 2f, e não apenas f < N.
3. A decisão precisa sobreviver à troca de suspeitas e de líderes. A solução é a estrutura de épocas com lock-in: o valor decidido em uma época fica trancado para as seguintes, porque a escrita em uma maioria cruza a leitura de qualquer época futura.
4. A terminação não sai do algoritmo de época isolado, que pode abortar. Ela vem da liderança eventual: EC3 estabiliza um líder correto, e EP5 decide na última época. Antes da estabilização, o sistema pode atravessar épocas abortadas.
5. A uniformidade vem de graça no fail-noisy (slide 99). Se um algoritmo tolerasse decisões divergentes seguidas da falha de um dos que decidiu, a mesma execução com esse processo apenas lento e falsamente suspeitado quebraria o acordo regular. A suposição do modelo força a uniformidade.

Contraste com f < N. No fail-stop com P, o limite f < N aparece porque o algoritmo precisa de ao menos um processo correto para decidir. No fail-noisy, o limite f < N/2 aparece porque o algoritmo não distingue suspeita falsa de falha real. O Exercício 5.6 do livro mostra que sem maioria duas metades decidem valores diferentes, cada uma sem distinguir a outra de um grupo caído. Os detectores usados na prática são timeouts e heartbeats, que são detectores imperfeitos com exatidão eventual.

## Questão 4

A propriedade EP4 Lock-in (slide 84) diz: se um processo correto ep-decidiu v em uma época com timestamp ts' menor que ts, então nenhum processo correto ep-decide um valor diferente de v. Quem garante é o Algoritmo 5.6, Read/Write Epoch Consensus, usado dentro do leader-driven (Algoritmo 5.7). O argumento, em passos.

1. Decisão exige maioria. Se um correto ep-decidiu v na época ts', o líder daquela época recebeu `[ACCEPT]` de mais de N/2 processos e então fez `[DECIDED, v]` (slide 89). O conjunto M dos que responderam ACCEPT tem tamanho maior que N/2.
2. O ACCEPT grava o par. Cada processo que entrega `[WRITE, v]` executa `(valts, val) := (ets, v)` e só depois responde `[ACCEPT]`. Como ets é o timestamp ts' da época, cada processo de M tem `(ts', v)` gravado de forma persistente antes de responder. Esse é o ponto de não retorno: o par está na memória que sobrevive ao fim da época.
3. Toda leitura futura de maioria encontra M. Na época ts > ts', o líder faz `[READ]` e espera `[STATE, ts, v]` de mais de N/2 processos. Seja M' esse conjunto. Duas maiorias sempre se cruzam: |M ∩ M'| = |M| + |M'| - |M ∪ M'|, que é maior que N/2 + N/2 - N = 0. Logo pelo menos um processo de M' respondeu com `(ts', v)`.
4. O líder adota o maior timestamp. O líder aplica `highest(states)`, que escolhe o par de maior timestamp, e não o maior valor. Se o maior timestamp é ts', o líder adota v, mesmo que sua proposta privada fosse outra. O `[WRITE, tmpval]` então grava `(ts, v)`, ou seja, promove v para o timestamp da época atual.
5. Indução sobre as épocas intermediárias. Se a leitura do líder encontra um par `(ts'', v'')` com ts' menor que ts'' menor que ts, esse par veio de uma época intermediária. A época ts'' só pôde gravar v'' porque seu líder leu uma maioria que cruzava M, e pelo mesmo argumento v'' é v. Indutivamente, todo par gravado depois de ts' carrega v.
6. Fechamento. O líder não pode impor a própria proposta; ele é obrigado a propor o valor de maior timestamp lido. O WRITE da época atual grava `(ts, v)`, obtém ACCEPT de maioria e espalha v com timestamp ainda maior. Por isso nenhuma época posterior consegue escolher outro valor, e EP4 vale para todas as épocas seguintes.

Detalhes que completam o argumento. O critério é sempre o timestamp, nunca o valor; a unicidade dos timestamps (EC1 e EC2, slide 75) evita empate com valores diferentes, porque cada processo emite timestamps congruentes ao seu rank módulo N. A maioria é necessária nas duas pontas, na escrita e na leitura, para garantir a interseção. EP2 cuida do acordo dentro de uma época. No leader-driven (Algoritmo 5.7), quem decide dispara `uc.Decide` uma única vez, e decisões repetidas em épocas posteriores caem sempre em v por EP4, o que sustenta a uniformidade.

## Questão 5

O leader-driven consensus (Algoritmo 5.7, slides 97 a 100) não tem comunicação própria: ele combina o epoch-change (Algoritmo 5.5) com instâncias de epoch consensus (Algoritmo 5.6). A terminação vem de duas propriedades encadeadas.

1. EC3 Eventual leadership (slide 76) estabiliza a liderança. Existe um instante após o qual todo processo correto já iniciou alguma época e não inicia mais nenhuma, e a última época iniciada por todos é a mesma (ts, ℓ), com ℓ correto.
2. EP5 Termination do epoch consensus (slide 84) fecha a decisão. Se o líder ℓ é correto, ep-propôs um valor e nenhum correto aborta a época, então todo processo correto eventualmente ep-decide algum valor.

Como EC3 acontece. Ω, obtido de ◇P, dá exatidão e acordo eventuais: existe um processo correto ℓ que acaba confiado por todos para sempre e os corretos não confiam em outro correto. A partir daí:

- os demais processos deixam de emitir `NEWEPOCH`, porque só quem confia em si mesmo se candidata;
- ℓ incrementa seu timestamp de N em N e publica `[NEWEPOCH, ts]`;
- os timestamps são particionados por rank (ts começa em `rank(self)` e cresce de N em N), então dois processos nunca emitem o mesmo ts, e o ts de ℓ acaba ficando maior que o `lastts` de todos;
- quem recebe o NEWEPOCH de ℓ com ts maior aceita e dispara `⟨ec, StartEpoch|ts, ℓ⟩`.

A errata do Algoritmo 5.5 importa aqui (slide 80): quando um processo troca de líder confiado, ele envia NACK ao líder anterior. Quem recebe NACK e ainda confia em si mesmo incrementa o ts e republica. Sem essa mensagem, o líder ℓ poderia parar de tentar cedo demais e a última época de todos não teria ℓ, quebrando EC3.

Janelas de épocas candidatas. Antes da estabilização, subconjuntos de processos podem estar em épocas diferentes com líderes diferentes (slide 77). Cada processo que recebe StartEpoch aborta a época atual, devolve o estado `(valts, val)` no evento Aborted e inicializa a época nova com esse estado. As épocas abortadas não decidem, e as que decidem não divergem, porque o lock-in EP4 impede valores diferentes e a decisão exige maioria. O efeito das épocas concorrentes é atrasar a terminação, nunca quebrar o acordo.

Fechamento na época estável. Depois de EC3, ninguém inicia época nova e nenhum correto aborta. Como todos os corretos propõem por suposição, o líder ℓ tem um valor em `val` e chama `ep.Propose` (a guarda `proposed` evita propor duas vezes). Pelo EP5, o líder correto com proposta e sem abortos faz todo correto ep-decidir. Cada processo dispara `uc.Decide` uma vez, pela guarda `decided`.

Catch-up e learn. Quem já decidiu continua participando e pode ep-decidir de novo em épocas seguintes, sempre o mesmo valor por EP4. Isso ajuda os atrasados. Quem perdeu a época atual recupera o estado no `Aborted` e o transporta para a próxima. A mensagem `DECIDED` do epoch consensus faz o papel do learn do Paxos: é o passo em que os demais ficam sabendo do valor escolhido. Se ℓ não tiver proposta e nenhum outro processo também, a instância fica sem decisão; a suposição do capítulo de que todo correto propõe elimina esse caso.

## Questão 6

Paxos organiza os processos em papéis (slide 22 do deck de Paxos; MMC slides 5 a 7):

- réplica: mantém o estado da aplicação, recebe os clientes e responde.
- líder: um proposer distinguido, serializa os pedidos e coordena os acceptors.
- acceptor: guarda a memória tolerante a falhas do Paxos, com os valores aceitos.
- learner: aprende os valores decididos; em uma máquina de estados replicada, as réplicas fazem esse papel.

Mínimos para tolerar f falhas: réplicas e líderes f + 1 cada, acceptors 2f + 1. As vantagens da separação:

1. Latência menor. Com líder estável, a fase 1 fica vazia e o caminho do cliente até a resposta perde uma ida e volta. No MMC com a camada de réplicas são 6 mensagens unidirecionais; sem a camada de réplicas, 4. A colocation de líder e réplica deixa os passos do meio locais e derruba mais mensagens (MMC slide 18).
2. Throughput e pipelining. Vários comandos progridem em paralelo, um commander por slot, e um mesmo ballot decide vários slots (MMC slide 21). Os slots numeram as decisões e os ballots numeram as tentativas, escalas ortogonais. O líder emite accepts em lote e os acceptors só guardam o estado do acordo, sem executar a aplicação.
3. Desacoplamento de papéis. A configuração do consenso contém líderes e acceptors, não as réplicas (MMC slide 13). Dá para mudar um conjunto sem mexer no outro: as réplicas só precisam aprender a decisão e aplicar o log; os acceptors podem ser substituídos por suspeita de falha. Um processo pode acumular papéis quando convém (slide 23).
4. Tolerância à falha do líder. O líder serve à liveness, não à safety. Se ele cai, outro assume, roda a fase 1, aprende o que já estava aceito e retoma (Paxos slides 72, 79 e 80). A memória do valor escolhido mora no quórum de acceptors, não no líder. Com dois líderes pode haver duelo, mas nenhuma decisão divergente.
5. Isolamento da memória crítica. Só os acceptors precisam de armazenamento estável na escrita. As réplicas podem ser stateless quanto ao protocolo de acordo, o que reduz o custo de replicar estado.
6. Flexibilidade de implantação. O cliente não depende de uma réplica específica: difunde o pedido e aceita resposta de qualquer réplica. Se a réplica que respondeu falha, outra já tem o comando no log decidido.

O preço é a complexidade: mais tipos de processo, configuração por slot e a necessidade de sincronizar as réplicas. O ganho é desempenho e resiliência.

## Questão 7

A primeira fase do Paxos são dois passos (slide 25): 1A, o proposer envia `prepare(N)` a um quórum de acceptors; 1B, cada acceptor responde `promise(N, U)`, onde U é a proposta de maior número que ele já aceitou, se existir.

Utilidades:

1. Aprender valores possivelmente escolhidos. Um proposer novo não sabe se algum valor já foi aceito por um quórum. As promises devolvem os valores já aceitos, e o proposer é obrigado a propor o valor de maior número entre eles, ou qualquer valor se nenhuma promise trouxe valor (slide 26, exemplo do slide 66 com (2, B), (3, C) e (4, D) obrigando D). Isso impede sobrescrever uma decisão.
2. Reservar o ballot e trancar ballots antigos. O acceptor só adota numbers estritamente maiores e promete nunca aceitar nada abaixo de N. A partir daí, mensagens de ballots anteriores são descartadas ou geram preempted. Isso separa as rodadas e evita que duas rodadas concorrentes se misturem.
3. Garantir a interseção. Como prepare e accept usam quóruns de maioria, qualquer quórum de aceitação futura cruza o quórum que já aceitou um valor. É essa interseção que permite ao proposer descobrir o valor escolhido.

Por que não pode pular. Um proposer que fosse direto à fase 2 com um valor próprio poderia escolher um segundo valor em um ballot maior, violando a unicidade da decisão. A fase 1 é a barreira que força o valor antigo a renascer. Com dois proposers em duelo, a fase 1 também é o que faz o ballot maior vencer sem perder o que foi aceito.

Quando ela pode ser omitida. Com líder estável e ballots já reservados, os acceptors não têm valores novos a informar e o líder vai direto à fase 2. É o Multi-Paxos (slides 78 a 80). Quando o líder muda, a fase 1 volta, porque o novo líder precisa sincronizar seu estado com o que os acceptors já sabem. Omitir a fase 1 para sempre não é possível.

## Questão 8

Contexto: no MMC o cliente difunde `⟨request, c⟩` às réplicas, cada réplica propõe o comando para o seu slot não usado mais baixo, o líder coordena o consenso por slot e as réplicas aplicam em ordem estrita.

**a) Réplicas diferentes podem propor o mesmo comando em slots diferentes?**

Sim. O cliente difunde a requisição a todas as réplicas (MMC slide 8), e cada réplica tem controle local de slots: `slot_in` é o próximo slot que ela pretende usar e `slot_out` é o próximo a aplicar. O valor de `slot_in` pode diferir entre réplicas, porque depende do que cada uma já viu decidido e do que já propôs. Dois caminhos concretos colocam o mesmo comando em slots diferentes:

1. Duas ou mais réplicas recebem o mesmo request e cada uma o propõe para o seu slot livre mais baixo, que é diferente.
2. Uma réplica propõe o comando para um slot e perde a disputa para outro comando; a réplica devolve o comando derrotado para `requests` e ele será proposto em outro slot (MMC slide 24).

O protocolo não tem estado global de alocação de slots. As réplicas só convergem por meio das decisões.

**b) Um comando pode ser aceito, em diferentes slots, duplicado? Justifique.**

Sim. O consenso garante um único comando por slot, não um único slot por comando. Nada impede que dois slots diferentes cheguem ao mesmo comando. Os caminhos são os do item (a): difusão da mesma requisição a várias réplicas, reproposição após derrota e retransmissão do cliente quando ele não recebe resposta. O protocolo lida com a duplicação na camada de aplicação, pela deduplicação do item (c). Sem ela, um saque seria debitado duas vezes.

**c) Como se garante que um comando não executa mais de uma vez na máquina de estados?**

Pela deduplicação por par `(κ, cid)`, onde κ é o client id e cid é o command id. Esse par identifica a operação de forma única (MMC slides 8 e 24). Em `perform`, antes de aplicar, a réplica verifica se existe algum slot s menor que `slot_out` com `(s, (κ, cid, op))` no conjunto `decisions`. Se existir, a réplica não executa a operação de novo: apenas avança `slot_out` e responde ao cliente. Retransmissões do cliente reenviam o mesmo par e caem na mesma checagem. O efeito da operação acontece no máximo uma vez, mesmo que o comando apareça em vários slots.

**d) Como se garante que comandos diferentes não sejam aceitos no mesmo slot?**

Pelo quórum de maioria mais o aceite único por ballot mais a herança para ballots maiores:

1. Um acceptor só aceita `(b, s, c)` se b é igual ao seu `ballot_num` corrente (invariante A2). Para um mesmo ballot e um mesmo slot, no máximo um comando entra em consideração (A4).
2. O valor é escolhido quando uma maioria de acceptors aceita `(b, s, c)`. Dois comandos diferentes no mesmo slot exigiriam dois conjuntos de maioria disjuntos no mesmo ballot, impossível, porque duas maiorias sempre se cruzam e o processo da interseção não aceita dois comandos para o mesmo `(b, s)`.
3. Se um ballot b' maior tenta decidir o slot s, a invariante A5 garante a herança: se uma maioria aceitou `(b, s, c)` e `(b', s, c')` está aceito com b' maior que b, então c' é igual a c. O novo líder é obrigado a propor c, porque a fase 1 lê o maior valor aceito.
4. No máximo um commander é criado para `(ballot, slot, comando)` (C1 e C2). O commander só envia `decision` após o quórum de p2b.

O resultado é a invariante R1: não existem dois comandos diferentes decididos para o mesmo slot.

**e) Quantos passos de comunicação com líder estável até o cliente receber a resposta?**

Com líder estável, o ballot já foi aprovado pelo scout (adopted) e a fase 1 é omitida. O caminho é:

1. request: o cliente difunde `⟨request, c⟩` às réplicas (1 passo, N mensagens).
2. propose: a réplica que propõe envia `⟨propose, s, c⟩` ao líder (1 passo, 1 mensagem). Não há prepare, porque a fase 1 não se repete com líder estável.
3. accept/p2a: o líder envia `⟨p2a, (b, s, c)⟩` aos acceptors, em paralelo (1 passo, N - 1 mensagens, se o líder também for acceptor, ou 2f + 1 mensagens para os acceptors).
4. accepted/p2b: os acceptors respondem ao líder (1 passo, f + 1 mensagens, o quórum de maioria de 2f + 1).
5. decision: o líder envia `⟨decision, s, c⟩` às réplicas (1 passo, N - 1 mensagens).
6. response: a réplica que executou responde ao cliente (1 passo, 1 mensagem).

Contagem: 6 mensagens unidirecionais no caminho crítico, ou 6 passos de comunicação em sequência temporal ou causal. São 3 idas e voltas encadeadas: cliente e serviço, réplica e líder, líder e acceptors. O caminho clássico de decreto único sem a camada de réplicas tem 4 mensagens: cliente para o líder, accept, accepted e resposta.

Total em função de N, contando cada cópia e supondo N processos com todos os papéis e o líder também acceptor: N (request) + 1 (propose) + (N - 1) (p2a) + (f + 1) (p2b) + (N - 1) (decision) + 1 (response), que dá 3N + f + 1 mensagens, O(N). Se os papéis forem separados, os termos de broadcast continuam O(N) e o total segue O(N). Com colocation de líder e réplica, os dois passos do meio viram locais e o custo de rede cai para 4 mensagens.

## Questão 9

Os autores do Raft colocam a compreensibilidade como objetivo explícito de projeto (slide 4): na dúvida, escolher a alternativa mais fácil de entender. O resultado aparece em pontos concretos.

1. Decomposição em subproblemas independentes (slide 43): eleição de líder, replicação de log e safety. Cada um tem especificação e argumento de correção próprios. Resolver três problemas pequenos é mais fácil de entender e de implementar do que um protocolo monolítico com todas as interações ao mesmo tempo.
2. Strong leader. No Raft, as entradas de log fluem apenas do líder para os seguidores (slide 5). O líder nunca sobrescreve nem apaga entradas do próprio log. Isso elimina a discussão de valores concorrentes em uma mesma posição, que é o coração do Paxos com múltiplos proposers. A replicação vira "o líder manda, o follower obedece ou recusa por consistência de log".
3. Menos estados. São três estados (leader, follower, candidate) com transições explícitas e dois RPCs principais, RequestVote e AppendEntries, com regras listadas por receptor (slide 21). Não há as combinações de proposer, acceptor e learner nem rodadas com papéis acumulados do Paxos.
4. Mecanismos únicos e reaproveitados. O termo ordena tentativas e valida todo RPC; o prevLogIndex e o prevLogTerm consertam qualquer divergência de log; o commit por maioria de matchIndex se aplica a toda entrada. Poucas regras, aplicadas uniformemente.
5. Especificação detalhada o suficiente para implementar. O deck fixa o que é persistente e o que é volátil, o que atualizar antes de responder uma RPC, como o líder inicializa nextIndex e matchIndex, e como funciona a mudança de configuração por joint consensus. A crítica dos autores do Chubby citada no slide 2 é que faltava esse nível de detalhe na descrição do Paxos.
6. Segurança entre visões por construção. O log matching, a election restriction e a regra de commit formam uma cadeia de invariantes que o implementador pode checar uma a uma, sem analisar o protocolo inteiro de uma vez.

O custo é um líder mais forte que no Paxos: se o líder cai, o serviço para até a eleição. Em compensação, o número de casos que o implementador precisa entender é bem menor.

## Questão 10

O enunciado da questão dá a leitura correta: safety é eleger no máximo um líder, e esse líder precisa ter todas as entradas já efetivadas; progresso é a eleição terminar em algum momento, elegendo um processo com essas características.

Safety na mudança de líder.

1. Election safety: no máximo um líder por termo. Cada servidor vota no máximo uma vez por termo, e `votedFor` é persistido antes de a RPC ser respondida (slide 21). Para ser eleito é preciso maioria de votos, e duas maiorias se cruzam. Dois candidatos no mesmo termo não podem ambos obter maioria, e o processo da interseção não vota duas vezes. Termos com números diferentes também não produzem dois líderes simultâneos válidos, porque quem vê termo maior atualiza `currentTerm` e vira follower.
2. Election restriction (log up-to-date). O votante só concede o voto se o log do candidato estiver pelo menos tão atualizado quanto o seu, comparando primeiro `lastLogTerm` e depois `lastLogIndex` (slides 33 e 34). Um candidato com log atrasado não consegue votos de maioria.
3. Leader completeness: se uma entrada está commitada em algum termo, ela está presente no log de todo líder dos termos seguintes. Prova por interseção: quem commitou a entrada tem a entrada em uma maioria de servidores; quem elegeu o novo líder também usou uma maioria; as duas maiorias se cruzam em um servidor que tem a entrada; como esse servidor só vota em candidato com log pelo menos tão atualizado, o novo líder tem a entrada. Por indução, todas as entradas commitadas estão no log do líder atual.
4. Commit apenas com entrada do próprio termo. O líder só conta réplicas para commitar quando `log[N].term == currentTerm` (slide 21 e regra do slide 35). O contra-exemplo dos slides 36 a 39 mostra que uma entrada de termo antigo pode estar em uma maioria e ainda ser sobrescrita por um líder futuro. Ao commitar uma entrada do termo corrente, todas as anteriores ficam commitadas de forma indireta, porque o commit é sequencial.
5. Log matching: se duas entradas em logs diferentes têm o mesmo índice e o mesmo termo, elas guardam o mesmo comando e todas as entradas anteriores nos dois logs são idênticas (slide 31). É o que permite ao líder encontrar o ponto de divergência via prevLogIndex e prevLogTerm, apagar o sufixo conflitante e restaurar a consistência sem quebrar o que já foi commitado.
6. State machine safety: se um servidor aplicou a entrada no índice i, nenhum outro servidor aplica um comando diferente no mesmo índice (slide 31), consequência das propriedades anteriores.

Progresso na mudança de líder.

1. Detecção por timeout. O follower que não ouve do líder dentro do election timeout vira candidate, incrementa `currentTerm`, vota em si mesmo, reinicia o timer e envia RequestVote a todos (slides 11 a 13 e 21).
2. Maioria para eleger. Com votos de maioria o candidate vira leader e imediatamente manda AppendEntries vazio (heartbeat) para afirmar a liderança. O novo líder inicializa `nextIndex` e `matchIndex` e retoma a replicação.
3. Split vote e aleatoriedade. Sem aleatoriedade, dois candidates poderiam dividir os votos e repetir o empate para sempre. Os timeouts de eleição são aleatórios, tipicamente entre 150 e 300 ms, então a chance de empates repetidos cai rápido e cedo ou tarde um candidato dispara primeiro e vence (slides 17 e 18). É a aleatoriedade que quebra a simetria que o FLP explora.
4. Termos crescentes encerram disputas. Todo RPC carrega o termo. Quem recebe termo maior atualiza e vira follower; quem recebe termo menor recusa. Assim um líder antigo não atrapalha um novo, e dois líderes não coexistem no mesmo termo.
5. Retomada do serviço. Eleito um líder com log up-to-date, ele replica as entradas pendentes e commita. A liveness depende de sincronia parcial, ou seja, timeouts maiores que o tempo de ida e volta das mensagens. Safety não depende de tempo.

Resumo: safety = voto único por termo mais election restriction mais commit só do termo corrente; progresso = timeout aleatório mais maioria mais termos monotônicos.

## Questão 11

Com líder estável, o caminho do comando do cliente até a resposta:

1. O cliente envia o comando ao líder (1 mensagem, 1 passo).
2. O líder anexa a entrada ao log local e dispara AppendEntries em paralelo aos N - 1 followers (N - 1 mensagens, 1 passo).
3. Os followers gravam a entrada no log e respondem com sucesso (ACK). O líder precisa de maioria: com N = 2f + 1, a maioria é f + 1, e o próprio log do líder conta, então bastam f ACKs de followers (na prática o líder espera a maioria e responde).
4. Quando a maioria tem `matchIndex` maior ou igual ao índice da entrada e a entrada é do termo corrente, o líder avança `commitIndex`, aplica a entrada e responde ao cliente (1 mensagem, 1 passo).

Passos de comunicação: 4 mensagens unidirecionais, ou 4 passos em sequência temporal ou causal. São 2 idas e voltas: cliente e líder, líder e followers. Os followers que não estavam no quórum mínimo aprendem o novo `commitIndex` no próximo AppendEntries, que carrega `leaderCommit`; o heartbeat é justamente um AppendEntries vazio.

Número total de mensagens em função de N:

- Caminho crítico com quórum mínimo: 1 (request) + (N - 1) (AppendEntries) + f (ACKs, porque o líder conta com o próprio log) + 1 (response) = N + f + 1 mensagens. Com N = 2f + 1, isso dá 3f + 2.
- Se todos os N - 1 followers responderem antes de o líder fechar a resposta: 1 + (N - 1) + (N - 1) + 1 = 2N mensagens.
- Os followers fora do quórum recebem o commitIndex no AppendEntries seguinte, o que adiciona N - 1 mensagens amortizadas nas rodadas seguintes (uma cópia da entrada já commitada ou um heartbeat).

Comparação: são 4 mensagens unidirecionais contra as 6 do Paxos MMC com a camada de réplicas. A diferença vem de o Raft não separar réplica, líder e acceptor: o líder é uma réplica que atende o cliente e conduz o log.

## Questão 12

Os três mecanismos são números monotônicos que ordenam tentativas e permitem descartar mensagens velhas. A diferença está no que cada número governa.

| Mecanismo | O que identifica | Como evolui | Regra de descarte | Quem usa |
| --- | --- | --- | --- | --- |
| época | a tentativa de liderança, no par (timestamp, líder); valores carregam a época em que foram propostos | `ts := rank(self)` e incrementa de N em N; EC1 monotonicidade e EC2 consistência | mensagem de época menor é ignorada; o novo líder lê o estado de uma maioria e adota o valor de maior timestamp | leader-driven consensus, epoch change e epoch consensus do livro (Algoritmos 5.5, 5.6 e 5.7) |
| ballot | a rodada de consenso de uma instância, ou o conjunto de instâncias reservadas pelo líder | inteiro crescente por instância no Paxos clássico; no MMC é o par (rodada, id do líder), comparado em ordem lexicográfica | o acceptor só adota ballot estritamente maior; mensagem de ballot menor é ignorada ou gera preempted; p2a só vale se b é igual ao ballot corrente | Paxos de decreto único, Multi-Paxos e MMC |
| termo | a era de liderança inteira; governa a eleição e a validade de todo RPC | inteiro monotônico que só cresce; começa com uma eleição e termina quando o líder fica indisponível ou a eleição falha | termo maior faz o servidor virar follower e atualizar currentTerm; RPC de termo menor é recusado; voto registrado por termo; commit só de entrada do termo corrente | Raft: etcd, Consul, TiKV, KRaft |

Leitura de cada linha.

- Época. É o conceito do leader-driven consensus do livro (slides 75 a 84). Identifica a tentativa de coordenação de um líder e é a base do lock-in: o líder de uma época nova é obrigado a adotar o valor de maior timestamp lido de uma maioria. Os timestamps são particionados por rank, então dois processos nunca criam a mesma época.
- Ballot. No Paxos o ballot numera a rodada de uma instância de decreto; no MMC, o par (rodada, id do líder) evita colisão entre proposers. Um ballot decide vários slots, e um slot pode consumir vários ballots. A fase 1 é o que revalida os ballots a cada nova liderança.
- Termo. No Raft o termo é global: vale para a eleição, para os RPCs e para a regra de commit. Um líder por termo, e entradas de termos antigos não contam para o commit por maioria. O termo nunca reinicia, mesmo quando o líder cai.

Ponto comum. Nos três, um processo antigo não pode impor decisões depois que outro assumiu, e mensagens de tentativas velhas são filtradas pelo número. O que muda é o escopo: ballot governa a instância, época governa a liderança enquanto os valores carregam a época de origem, termo governa o protocolo inteiro.

## Questão 13

A razão é a interseção de quóruns. Um quórum é um subconjunto de processos suficiente para decidir. Com quóruns de maioria, quaisquer dois quóruns compartilham pelo menos um processo, e é esse processo que testemunha a decisão e impede duas decisões divergentes.

Prova por contagem (slides 64 e 90 do módulo 11; livro, Exercício 5.6).

1. Sejam Q1 e Q2 dois quóruns com |Q1| maior que N/2 e |Q2| maior que N/2.
2. Pela contagem de inclusão e exclusão: |Q1 ∩ Q2| = |Q1| + |Q2| - |Q1 ∪ Q2|. Como |Q1 ∪ Q2| é no máximo N, |Q1 ∩ Q2| é maior que N/2 + N/2 - N = 0. Os dois quóruns sempre se cruzam.
3. Quem decide registra o valor em uma maioria. Quem lê para decidir depois consulta outra maioria. A interseção carrega o valor decidido para dentro da nova decisão.

O caso f maior ou igual a N/2.

1. Divida os N processos em dois grupos A e B disjuntos, cada um com pelo menos N/2 processos. Com f maior ou igual a N/2, é possível que A e B contenham no máximo f falhos cada e continuem operando.
2. Nenhum dos dois grupos precisa do outro para formar quórum, porque cada um já tem tamanho suficiente para uma decisão própria se o quórum fosse N - f.
3. Um processo de A não distingue os processos de B de processos mortos, se o detector eventual suspeitar deles ou se as mensagens simplesmente atrasarem. O mesmo vale do lado de B.
4. A pode decidir v e B pode decidir w sem violar nenhuma suposição do modelo. O acordo quebra: os dois grupos estão corretos do ponto de vista de dentro, e cada um vê o outro como caído.

O argumento de progresso também leva ao mesmo limite. Para decidir apesar de f falhas, o algoritmo precisa ouvir N - f processos. Para que essa maioria exista mesmo quando as f falhas são escolhidas de forma adversarial ou quando um processo correto é falsamente suspeitado, exige-se N - f maior que N/2, o que dá f menor que N/2. Sem isso, o conjunto de respostas pode ficar abaixo da maioria.

Contraste com o fail-stop. Com detector perfeito P, o algoritmo tolera f menor que N, porque a detecção é exata e o conjunto de corretos é conhecido. O limite f menor que N/2 aparece quando o modelo não dá essa informação: fail-noisy, ◇P e Ω. Nesse regime a suspeita pode errar, e a única defesa é o cruzamento de maiorias.

Exemplo. Com N = 4 e f = 2, o quórum exigido por N - f seria 2. As metades {p1, p2} e {p3, p4} são disjuntas, cada uma tolera as duas falhas do outro lado e pode decidir um valor diferente. Com N = 5 e f = 2, a maioria é 3, qualquer par de maiorias se cruza em pelo menos 1, e o limite vale.

## Questão 14

A derivação do slide 9 do deck de PBFT, em passos.

1. O progresso tem que ser possível com n - f réplicas, porque f réplicas podem estar falhas e não responder.
2. Em um sistema assíncrono, as f que não responderam podem estar apenas atrasadas, e não falhas. Então, das n - f que respondem, até f podem ser bizantinas.
3. As respostas das réplicas honestas precisam superar em número as respostas das bizantinas: n - 2f maior que f.
4. Logo n maior que 3f. O menor valor inteiro é n = 3f + 1.

Leitura por interseção de quóruns (slide 12). Com n = 3f + 1, o quórum é n - f = 2f + 1. Dois quóruns quaisquer se cruzam em 2(2f + 1) - (3f + 1) = f + 1 réplicas. Como no máximo f são bizantinas, pelo menos uma da interseção é honesta. Essa réplica honesta carrega a informação de um quórum para o outro e impede decisões divergentes. É o mesmo mecanismo da maioria no caso crash, com aritmética maior por causa dos mentirosos.

O caso sem resposta. As réplicas bizantinas podem ficar caladas ou responder apenas a alguns destinatários. Se as honestas fossem em número n - 2f = f, elas não seriam maioria contra as f bizantinas. É por isso que o cliente espera f + 1 respostas iguais: com no máximo f falhas, f + 1 respostas garantem pelo menos uma réplica honesta. O mesmo raciocínio vale nas fases internas: um quórum de 2f + 1 tem f + 1 honestas garantidas quando as f bizantinas ficam de fora, o suficiente para que uma honesta carregue o certificado e denuncie a divergência.

Se f maior ou igual a N/3, o esquema quebra. Tome n = 3f e três grupos de f réplicas. Dois grupos de tamanho f cada formam um quórum de 2f = n - f. A interseção de dois quóruns assim tem tamanho f, que pode ser inteiramente bizantina. Dois grupos poderiam decidir valores diferentes sem que nenhuma honesta testemunhe a interseção. Com n menor que 3f, pior ainda.

Consequências no protocolo. n = 3f + 1 é o mínimo (Bracha e Toueg, citados no slide 8). O primário ordena, prepare e commit exigem 2f + 1, o view change exige 2f + 1 mensagens de view change para a new-view, e o cliente espera f + 1 replies iguais. Cada número sai da mesma aritmética de quóruns com f mentirosos.

## Questão 15

Cada fase do PBFT resolve um problema específico da replicação bizantina (slides 14 a 23).

1. pre-prepare, ordenação. O primário atribui a visão v e o número de sequência n à requisição e faz multicast de `(PRE-PREPARE, v, n, d)σp, m`, onde d é o digest D(m). Função: propor a posição da requisição no log e distribuir o conteúdo à vista de todos. Sem essa fase, cada réplica escolheria uma ordem e as réplicas divergiriam. O primário é quem serializa.
2. prepare, certificação da ordem. Cada réplica que aceita o pre-prepare envia `(PREPARE, v, n, d, i)σi` às outras. Com 2f prepares de backups diferentes que casam em v, n e d, mais o próprio pre-prepare, a réplica está `prepared(m, v, n, i)`, ou seja, 2f + 1 réplicas veem o mesmo (v, n, d). Função: impedir que um primário bizantino equivoque, mandando m para metade e m' para a outra metade com o mesmo (v, n). Dois grupos de 2f + 1 se cruzam em f + 1, com pelo menos uma honesta, e uma honesta não emite prepares com digests diferentes para o mesmo (v, n). Sem prepare, a ordem não teria testemunhas suficientes.
3. commit, garantia de execução e sobrevivência à troca de visão. Cada réplica prepared envia `(COMMIT, v, n, D(m), i)σi`. Com 2f + 1 commits, incluindo o próprio, a réplica está `committed-local` e executa a operação na ordem n. Função dupla: garantir que pelo menos 2f + 1 réplicas vão executar a requisição e criar o certificado necessário para o view change. O novo primário coleta view changes de 2f + 1 réplicas; a interseção com o certificado de commit tem f + 1 réplicas, com pelo menos uma honesta, então a requisição reaparece na visão nova. Sem commit, uma réplica poderia executar, falhar, e a requisição mudar de posição ou desaparecer na visão seguinte.
4. reply, entrega ao cliente. Depois de `committed-local`, a réplica executa de forma determinística, obtém r e envia `(REPLY, v, t, c, i, r)σi` ao cliente. O cliente espera f + 1 respostas iguais, de réplicas diferentes, com o mesmo timestamp t e o mesmo resultado r. Função: confirmar o resultado e garantir que pelo menos uma resposta veio de réplica honesta, porque no máximo f das n réplicas são falhas. Como as honestas executam a mesma ordem determinística, qualquer resposta honesta tem o mesmo resultado.

Dependências entre as fases. O pre-prepare fixa (v, n) e o digest. O prepare certifica que a atribuição é vista por um quórum e é imune à equivocação do primário. O commit certifica que a execução sobrevive ao view change. O reply entrega o resultado ao cliente com a garantia de que uma honesta confirmou. O caso normal custa O(N^2) mensagens por fase, um multicast de todas para todas, e o cliente vê duas rodadas de ida e volta para escrita e uma para leitura (slide 3).

## Questão 16

O view change do PBFT custa O(N^3) em volume de bits, não em número de mensagens soltas. A conta sai da estrutura descrita nos slides 25 a 27 do deck de PBFT.

Estrutura. Cada backup envia uma mensagem VIEW-CHANGE com:

- n, o número de sequência do último checkpoint estável.
- C, o conjunto de 2f + 1 mensagens de checkpoint que provam o estado, ou seja, O(N) itens.
- P, para cada requisição m preparada depois de n, o certificado Pm com 2f + 1 mensagens PREPARE. Cada Pm tem O(N) itens.

Conta em bits.

1. O número de requisições preparadas depois do último checkpoint é O(N), limitado pela política de checkpoint e pela janela de trabalho. Cada certificado Pm tem O(N) mensagens assinadas, cada uma com O(1) bits de assinatura mais o payload. Então cada VIEW-CHANGE carrega O(N) x O(N) = O(N^2) bits.
2. O novo primário precisa coletar 2f + 1 VIEW-CHANGEs válidas para montar a NEW-VIEW. Só a coleta movimenta O(N) x O(N^2) = O(N^3) bits recebidos.
3. A NEW-VIEW contém V, o conjunto das O(N) mensagens de view change, e O, o conjunto de pre-prepares. Cada pre-prepare carrega a requisição com o certificado de O(N) prepares, ou é uma requisição nula. A NEW-VIEW é um multicast para N réplicas: O(N) destinatários x O(N^2) bits de conteúdo dá O(N^3) bits transmitidos.
4. Somando as três parcelas, o volume total é O(N^3) bits.

Por que o número de mensagens soltas é apenas O(N^2). Cada uma das O(N) réplicas envia uma VIEW-CHANGE e recebe uma NEW-VIEW, o que dá O(N^2) mensagens. O que explode é o conteúdo embutido: os certificados de preparação viajam dentro das mensagens. É por isso que a literatura fala em O(N^3) em bits e descreve o caso normal como O(N^2).

Por que os certificados são grandes. A prova de que uma requisição está preparada precisa ser verificável por quem recebe, então carrega 2f + 1 assinaturas. O checkpoint limita o tamanho do log e, portanto, o número de certificados, mas não muda a ordem assintótica.

Consequência. Esse custo motivou protocolos com view change linear, como HotStuff, e otimizações de sincronização no BFT-SMaRt, que é uma versão não pipelined do PBFT. O Hyperledger Fabric usa SmartBFT nessa linha para o orderer bizantino. O log truncado por checkpoint é o que mantém o custo praticável, porque sem ele os conjuntos P cresceriam sem limite.
