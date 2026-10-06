# Exercícios - tempo, detectores de defeitos e eleição

## Como usar

Resoluções completas para estudar, não para copiar. Cada resposta traz o raciocínio, o resultado e onde o conceito aparece nos módulos. Quando a questão pede "argumente", a resposta vem em passos para você conseguir reproduzir na prova.

Referências dos módulos: 03 (relógios físicos), 04 (relógios lógicos), 05 (estados globais), 06 (sincronia e assincronia), 07 (FLP) e 08 (detectores de defeitos).

## Lista 1: tempo, detectores, eleição

### Questão 1. Fatores que impedem relógios físicos de ficarem perfeitamente sincronizados mesmo com algoritmos de sincronização

Os fatores se somam. Nenhum deles pode ser eliminado por completo.

- Deriva de cristal (drift). Osciladores reais têm frequência diferente da nominal e a diferença muda com temperatura e envelhecimento. A taxa de desvio rho nunca é zero, e o erro volta a crescer logo depois de cada sincronização, na razão de 2 * rho * delta_t entre dois relógios que derivam em sentidos opostos (módulo 03, slides 6 a 8).
- Atrasos de comunicação desconhecidos e assimétricos. O protocolo mede o tempo total de ida e volta, mas não consegue separar ida de volta sem suposições. Se a volta é mais lenta que a ida, o relógio é ajustado errado em aproximadamente metade da assimetria. Foi para atacar isso que o PTP passou a carimbar no hardware.
- Tempo de serviço no servidor. Se o servidor gasta um tempo I para responder, o cliente não sabe separar I do tempo de rede. A precisão do Cristian cai para (T_round / 2 - min) mesmo filtrando a amostra de menor RTT.
- Granularidade finita dos contadores e do próprio ajuste. O relógio só marca instantes discretos, então existe um erro irreduzível de leitura.
- Impossibilidade de carimbar simultaneidade. Não existe tempo global absoluto ao qual recorrer. Dois eventos em nodos diferentes nunca têm ordem temporal determinada com certeza, como diz a citação de Coulouris no slide 3.
- Jitter e picos de carga. Congestionamento, filas e pausas de GC fazem o atraso variar dentro e entre sincronizações. O limite de erro vale para o modelo, não para cada medição.

Resumo: com deriva limitada e atraso limitado, o desvio entre relógios fica limitado por um valor conhecido (resultado de Lamport e Melliar-Smith). Erro zero não existe.

### Questão 2. Diferença de informação entre relógios de Lamport e vetoriais ao comparar dois eventos

Relógio de Lamport (escalar). Cada evento recebe um número C(e). A garantia é só em um sentido:

```
se a → b, então C(a) < C(b)
```

A recíproca não vale. C(a) < C(b) não implica a → b. Dois eventos concorrentes podem ter qualquer relação entre seus números, inclusive C(a) < C(b). Pior, eventos distintos podem ter o mesmo valor, e o desempate por rank (ex.: menor id vence) impõe uma ordem total artificial que não corresponde à causalidade. Para ordenar, o escalar funciona. Para decidir se dois eventos são causalmente relacionados ou concorrentes, não.

Relógio vetorial. Cada evento carrega um vetor de n componentes. Com a comparação componente a componente, tem-se o isomorfismo (propriedade 1):

```
e → e' se e somente se VC(e) < VC(e')
```

Ou seja, o carimbo vetorial preserva exatamente a estrutura causal. A comparação distingue três casos: a antes de b, b antes de a, ou concorrentes (propriedade 3). A informação extra tem preço: n inteiros por evento e mensagem, contra 1 do escalar. Relógios matriciais generalizam para n² componentes e respondem "o que o processo Pk sabe do relógio de Pl".

Intuição da diferença. O escalar responde "quantos eventos aconteceram antes deste, no total". O vetor responde "quantos eventos de cada processo, especificamente, aconteceram antes deste". É essa decomposição por processo que permite detectar dependência e concorrência. O módulo 04 cobre isso nos slides 16, 30 e 42 a 47.

### Questão 3. Cone de causalidade de um evento e sua relação com a ordenação causal

O cone de causalidade (ou passado causal) de um evento e é o conjunto dos eventos que podem tê-lo influenciado:

```
θ(e) = { e' | e' → e } ∪ { e }
```

É o menor corte consistente que contém e. Dois números medem o cone (slide 42, texto de Raynal):

- altura. Com incremento d = 1, a altura é o carimbo de Lamport menos 1, ou seja, o tamanho do maior caminho causal que termina em e. Mede a duração lógica mínima, em eventos, mesmo com todo o paralelismo possível.
- peso. É a soma das componentes do carimbo vetorial menos 1, o número total de eventos no passado causal. No exemplo do slide 44, b tem vetor (4,3,3) e peso 9.

Relação com a ordenação causal. Todo protocolo de entrega causal funciona entregando uma mensagem somente depois que o cone inteiro dela foi entregue. O carimbo vetorial da mensagem diz exatamente quais eventos de cada processo precisam estar no passado local de quem recebe. Sem isso, uma resposta poderia aparecer antes da pergunta de que depende. A entrega causal do módulo 10 e os testes de concorrência do módulo 05 são aplicações diretas do cone.

### Questão 4. Reconstrução do diagrama e dos estados globais

Dados:

```
P1: (1,0) (2,0) (3,0) (4,0) (5,3)
P2: (2,1) (2,2) (2,3) (4,4)
```

Regra de leitura. Evento interno ou de envio incrementa a componente do próprio processo. Recebimento faz o máximo componente a componente com o carimbo da mensagem, depois incrementa a própria componente.

Dedução das mensagens.

- P2 e1 = (2,1). A componente própria saiu de 0 para 1 depois de fazer max com o carimbo recebido. O max deu (2,0), então a mensagem tinha TS (2,0), que é exatamente o evento P1 e2. Logo P1 e2 envia m1 e P2 e1 recebe m1.
- P2 e2 = (2,2) e P2 e3 = (2,3). Só a componente própria cresce, então são eventos internos, exceto que P2 e3 precisa ser o envio da mensagem que aparece em P1 e5, como mostra o item a seguir.
- P1 e5 = (5,3). Antes do incremento o vetor era (4,3). O max com o carimbo recebido deu (4,3), logo o carimbo tinha segunda componente 3 e primeira menor ou igual a 4. O único evento de P2 com segunda componente 3 é P2 e3 = (2,3). Logo P2 e3 envia m2 e P1 e5 recebe m2.
- P2 e4 = (4,4). Antes do incremento o vetor era (4,3). O max deu (4,3), logo o carimbo tinha primeira componente 4 e segunda menor ou igual a 3. O único evento de P1 com primeira componente 4 é P1 e4 = (4,0). Logo P1 e4 envia m3 e P2 e4 recebe m3.
- P1 e1 = (1,0), P1 e3 = (3,0) e P2 e2 = (2,2) são internos (ou envios cuja entrega não aparece na janela observada). P1 e5 e P2 e4 são concorrentes: (5,3) e (4,4) têm componentes que vão em sentidos opostos.

Diagrama de tempo e mensagens (tempo da esquerda para a direita):

```
P1   (1,0)     (2,0)      (3,0)       (4,0)        (5,3)
      e1         e2         e3          e4           e5
                 |                       \            ^
                 | m1                     \ m3        | m2
                 v                         v          |
P2             (2,1)      (2,2)       (2,3)       (4,4)
                 e1         e2          e3          e4
```

Conferência das causalidades: m1 sai em P1 e2 e chega em P2 e1; m2 sai em P2 e3 e chega em P1 e5; m3 sai em P1 e4 e chega em P2 e4. Existem execuções reais com ordens de tempo consistentes com isso: m1 antes de P2 e1, P2 e3 antes de P1 e5, P1 e4 antes de P2 e4. Note que P1 e4 e P2 e3 são concorrentes, então o diagrama pode ser desenhado com qualquer ordem relativa entre eles.

Estados globais possíveis (cortes consistentes).

Com dois processos, o corte (c1, c2) é consistente quando as duas condições da propriedade 5 valem:

```
VC(a_c1)[1] >= VC(b_c2)[1]   e   VC(b_c2)[2] >= VC(a_c1)[2]
```

Onde a_i são os eventos de P1 e b_j os de P2. Testando todos os pares:

| c1 | evento de corte em P1 | c2 válidos |
| --- | --- | --- |
| 0 | antes de tudo | 0 |
| 1 | (1,0) | 0 |
| 2 | (2,0) | 0, 1, 2, 3 |
| 3 | (3,0) | 0, 1, 2, 3 |
| 4 | (4,0) | 0, 1, 2, 3, 4 |
| 5 | (5,3) | 3, 4 |

Total: 1 + 1 + 4 + 4 + 5 + 2 = 17 estados globais consistentes.

Casos descartados, para entender o filtro. (2, 4) é inconsistente porque o corte em P2 inclui (4,4), que recebeu m3 de P1 e4, e o corte em P1 para antes de e4. (5, 0), (5, 1) e (5, 2) são inconsistentes porque o corte em P1 inclui o recebimento de m2, e o corte em P2 não inclui o envio e3. (0, 1) e (1, 1) são inconsistentes porque o corte em P2 inclui o recebimento de m1 sem o envio e2 de P1.

Em forma de reticulado, por níveis (número total de eventos executados):

```
nível 0: (0,0)
nível 1: (1,0)
nível 2: (2,0)
nível 3: (2,1) (3,0)
nível 4: (2,2) (3,1) (4,0)
nível 5: (2,3) (3,2) (4,1)
nível 6: (3,3) (4,2)
nível 7: (4,3)
nível 8: (4,4) (5,3)
nível 9: (5,4)
```

As arestas ligam cortes que diferem pela execução de um evento. Os níveis têm 1, 1, 1, 2, 3, 3, 2, 1, 2 e 1 nós, para o total de 17. Um corte só aparece se todos os seus predecessores causais também aparecerem. É isso que o "espaço de estados globais" significa: os estados que o sistema pode ter tido, não apenas os que teve.

### Questão 5. Por que com fair-loss links se pode construir um link perfeito

Perfect link (PL) tem três propriedades, e cada uma vem de uma peça (módulo 02, slides 11 a 27):

- PL1 entrega confiável. Em fair-loss, se p envia m infinitas vezes para q, e q é correto, então q entrega m infinitas vezes (FLL1). O link stubborn retransmite para sempre, o que transforma um envio finito em infinito. Logo a mensagem chega pelo menos uma vez.
- PL2 sem duplicação. Stubborn entrega repetidas vezes por construção. O link perfect por cima mantém um conjunto de mensagens já entregues e descarta as repetições.
- PL3 sem criação. Fair-loss não entrega mensagem que não foi enviada (FLL3), e nenhuma camada acima inventa mensagens.

A composição usada no curso é Perfect over Stubborn over FairLoss. A versão achatada do slide 18 junta tudo num algoritmo só: guarda o que foi enviado, reenvia a cada Timeout e deduplica na entrega. A ideia central é que "talvez" (fair-loss permite perda) vira "eventualmente" (retransmissão eterna) e a deduplicação limpa o excesso. Sem o reenvio infinito, um envio único pode se perder. Sem a deduplicação, a entrega deixa de ser única.

### Questão 6. Sistemas síncronos, parcialmente síncronos e assíncronos

a) Definições (módulo 06, slides 5, 7 e 14).

- Síncrono. Existem limites temporais conhecidos para comunicação e processamento, válidos desde o início. Equivalentemente, existem relógios com desvio máximo conhecido. O algoritmo pode usar os limites para safety e para liveness.
- Assíncrono. Nenhuma suposição temporal. Não há limite para atraso de mensagem nem para velocidade de processo, e um processo lento é indistinguível de um processo morto.
- Parcialmente síncrono. Os limites existem, mas não são conhecidos pelos processos (definição clássica). Na variante eventualmente síncrona, os limites passam a valer depois de um instante desconhecido, o GST (tempo de estabilização global). O slide 14 usa essa forma. Antes do GST, o sistema se comporta como assíncrono.

b) Portabilidade entre modelos (módulo 06, resposta da pergunta 6 da lista).

- Algoritmo assíncrono roda em qualquer modelo mais forte sem mudança. As garantias continuam, porque ele não usou suposição temporal. O custo é eficiência: paga o preço de não confiar em tempo mesmo quando os limites existem.
- Algoritmo síncrono não preserva garantias no modelo assíncrono. A prova de corretude usa o limite de atraso. Se o limite deixa de valer, podem existir execuções em que ele viola propriedades, inclusive safety.
- Algoritmo parcialmente síncrono roda nos três modelos. Mantém safety sempre e garante terminação quando os limites valem. É o modelo mais portável e o que corresponde à prática.
- Algoritmo síncrono pode ser usado em sistema parcialmente síncrono durante as janelas de sincronia, sem promessa de progresso na assincronia. Se ele usa o limite para safety, a janela assíncrona é risco de corretude, não só de atraso.

Exemplo do material: a eleição de líder assíncrona do slide 9 custa N broadcasts e termina sem tempo. A síncrona do slide 10 custa 1 mensagem e depende de T maior que o atraso máximo. As duas resolvem o mesmo problema com preços diferentes.

### Questão 7. Enunciado exato do resultado FLP

O resultado de Fischer, Lynch e Paterson (1985): em um sistema de passagem de mensagens totalmente assíncrono, com canais confiáveis, no qual no máximo um processo pode falhar por parada (crash) e não há detecção de falhas, não existe protocolo determinístico que resolva consenso com terminação garantida. Mais precisamente:

- o protocolo pode preservar safety (validade, integridade e acordo) em todas as execuções;
- existem execuções admissíveis em que nenhum processo correto decide;
- logo, a propriedade de terminação não pode ser garantida.

O que "impossibilidade" significa (slide 6): não é que o algoritmo nunca decide. É que existem execuções em que ele não decide, e como essas execuções são admissíveis (respeitam o modelo), o algoritmo não garante terminação. A prova vale para a forma mais fraca de consenso, em que basta um processo decidir, então vale para todas as formas mais fortes.

A causa raiz: sem limites de tempo, um processo lento e um processo que caiu são indistinguíveis. O escalonador adversarial pode sempre adiar a mensagem ou o passo que destravaria a decisão, mantendo o sistema em estado bivalente para sempre.

### Questão 8. Por que a impossibilidade não se verifica com sincronia parcial

Com sincronia parcial, os limites existem (ainda que desconhecidos, ou válidos a partir de um instante). Isso torna implementável um detector eventualmente perfeito (módulo 08), e sobre ele se constrói consenso com maioria de processos corretos, por exemplo o leader-driven consensus com épocas. O teorema FLP continua verdadeiro, mas o modelo deixou de ser totalmente assíncrono: a suposição temporal é a hipótese extra que o FLP não proíbe.

A parte da argumentação do FLP que é impactada é o poder do escalonador adversarial, em especial a construção do Lema 3 (a execução que permanece bivalente). A prova explora a capacidade de adiar indefinidamente a entrega de uma mensagem ou o passo de um processo, sem nunca violar o modelo. Com limites temporais válidos a partir do GST, o atraso não pode crescer para sempre: uma mensagem que demora além do limite só acontece antes da estabilização. Depois do GST, a mensagem "crítica" chega em tempo limitado, e a cadeia de adiamentos infinitos deixa de ser uma execução admissível. Os outros dois lemas (comutatividade de passos em processos distintos e existência de configuração inicial bivalente) continuam valendo. O que cai é só a capacidade de manter a indecisão para sempre.

### Questão 9. Suposições temporais por trás dos detectores

a) Detector perfeito (P). Supõe um sistema síncrono: limites de atraso de mensagem, de processamento e de deriva de relógio conhecidos desde o início. O algoritmo usa um timeout fixo ∆ maior que o pior caso do ciclo pedido, processamento e resposta. Com isso, "não respondeu em ∆" implica "caiu", o que dá exatidão forte, e quem caiu é detectado por todos em um número limitado de janelas, o que dá completude forte. A suposição temporal é forte e precisa valer o tempo todo.

b) Detector eventualmente perfeito (◇P). Supõe um sistema parcialmente síncrono: existem limites e um instante de estabilização, mas nenhum dos dois é conhecido a priori. O algoritmo Increasing Timeout começa com ∆ curto, aceita suspeitas falsas e cresce o delay quando uma suspeita é desmentida. Depois da estabilização, o delay alcança um valor que cobre o pior caso real, e a exatidão forte eventual vale. A suposição é mais fraca e mais realista que a de P.

O ponto geral: cada classe de detector é um contrato sobre erro de suspeita, e a implementação de cada classe esconde um nível diferente de suposição temporal. O detector encapsula a suposição, para que o algoritmo de consenso fique escrito sem tempo explícito.

### Questão 10. Por que eleição de líder se reduz a detecção de defeitos

Porque a identidade do líder depende só da informação sobre falhas, não da computação dos processos (módulo 08, slide 21). O algoritmo de eleição monárquica deixa isso explícito:

```
upon event <P, Crash|p> do
    suspected := suspected ∪ {p}

upon leader ≠ maxrank(Π \ suspected) do
    leader := maxrank(Π \ suspected)
    trigger <le, Leader|leader>
```

O código não contém nenhuma outra fonte de informação. A saída é uma função pura do conjunto de suspeitos do detector. Consequências:

- com detector perfeito P se constrói Leader Election (Módulo 2.7), com a garantia de que o líder só sai quando cai (LE2);
- com detector eventualmente perfeito ◇P se constrói Ω (líder único e correto a partir de um instante, mas com trocas permitidas antes);
- com menos informação que isso, não há como escolher líder de forma correta, porque qualquer escolha pode recair sobre um processo morto.

A recíproca também vale em certos modelos: um detector de líder eventual pode substituir o detector de defeitos em algoritmos de consenso (é o caso de Ω no leader-driven consensus). A redução é a base do módulo 09: modelos de sistema são combinações de processos, canais e detectores.

### Questão 11. Número total de mensagens do detector por janela delta

No detector de heartbeat com timeout (Algoritmo 2.5, Exclude on Timeout), em cada janela definida pelo timer:

- cada processo envia um HEARTBEAT REQUEST para cada um dos n processos do sistema: n envios por processo, n² no sistema;
- cada processo responde a cada REQUEST recebido com um HEARTBEAT REPLY: mais n por processo, n² no sistema;
- total: 2n² mensagens ponto a ponto por janela, contando o envio para si mesmo como o pseudocódigo faz.

Se o processo não envia heartbeat para si mesmo, o total é 2n(n-1). Se o algoritmo deixa de enviar para processos já detectados, o custo cai proporcionalmente ao número de processos ainda não detectados. No Algoritmo 2.7 (Increasing Timeout) a contagem por janela é a mesma, mas a janela cresce a cada suspeita desmentida, então a taxa de mensagens por unidade de tempo cai com o tempo. Esse custo O(n²) por janela é uma das razões pelas quais sistemas reais usam gossip ou acusação indireta (SWIM).

### Questão 12. Como a suposição de sincronia é usada para provar as propriedades do detector perfeito

O Algoritmo 2.5 pressupõe sistema síncrono e links perfeitos. A prova usa o limite nos dois sentidos.

Exatidão forte (nenhum processo é detectado antes de cair). O timeout ∆ é escolhido maior que o pior caso de envio do request, entrega, processamento, envio da resposta e entrega da resposta, com processamento local e deriva de relógio desprezíveis. Se q detecta p no fim de uma janela, foi porque p não respondeu. Como o sistema é síncrono e os links são perfeitos, se p estivesse correto teria recebido o pedido e respondido dentro de ∆. Contradição. Logo p caiu.

Completude forte (todo processo que caiu é permanentemente detectado por todo processo correto). Se p caiu, ele não executa mais passos e não envia mais nada. Os links perfeitos não entregam mensagens que ninguém enviou, então nenhum processo correto recebe resposta de p. Na primeira janela em que p não responde, todo processo correto que ainda não o tinha marcado o adiciona a `detected` e dispara Crash. Como `detected` só cresce no algoritmo, a detecção é permanente. A partir daí, p é detectado para sempre.

Os dois argumentos dependem do mesmo pressuposto: existe um ∆ cujo valor cobre o pior caso. Sem o limite conhecido, a exatidão forte não pode ser provada para nenhum ∆ fixo.

### Questão 13. Como o Algoritmo 2.7 (Increasing Timeout) garante as propriedades do detector eventualmente perfeito

Completude forte. Igual à do detector perfeito. Um processo caído para de responder e, se a suspeita for restaurada em algum momento, isso exigiria uma mensagem dele, que não existe. Todos os processos corretos acabam suspeitando dele permanentemente. O crescimento do delay não muda isso: a suspeita só é desfeita por evidência de vida.

Exatidão forte eventual. Considere o instante em que o sistema fica síncrono (GST) e seja B o limite real de ida e volta com processamento e deriva. O delay começa em ∆. A cada janela em que existe um processo vivo que estava suspeito, o algoritmo faz delay := delay + ∆. Como ∆ é positivo, depois de um número finito de casos desses o delay ultrapassa B. Depois desse ponto, toda mensagem entre processos corretos chega dentro do prazo, nenhuma suspeita falsa nova surge e nenhuma suspeita antiga sobre processo correto permanece sem ser restaurada. A partir daí, processos corretos não são suspeitados por processos corretos.

Por que o crescimento é monótono e o delay não voltou a diminuir. O algoritmo só cresce o delay, nunca diminui. Isso garante que, uma vez alcançado o limite necessário, ele não se perde. O custo é que suspeitas falsas iniciais podem durar até o ajuste. A especificação de ◇P permite exatamente isso.

### Questão 14. Como a eleição de líder ômega garante suas propriedades

Há dois caminhos no material.

Caminho 1, Monarchical Eventual Leader Detection (Algoritmo 2.8) sobre ◇P. O líder é maxrank(Π menos suspeitos).

- ELD1 (eventual accuracy, todos os corretos confiam em algum processo correto a partir de um instante). Pela completude forte do ◇P, todo processo caído é permanentemente suspeitado a partir de algum momento. Então o conjunto de suspeitos converge para um conjunto que contém todos os caídos. O processo de maior rank entre os não suspeitados é correto (não está suspeito para sempre) e passa a ser confiado por todos.
- ELD2 (eventual agreement, dois corretos não confiam em processos corretos diferentes a partir de um instante). Pela exatidão forte eventual do ◇P, depois da estabilização nenhum processo correto suspeita de outro correto. Todos os corretos passam a ter o mesmo conjunto de suspeitos (os caídos) e calculam o mesmo maxrank. Logo todos confiam no mesmo processo.

Caminho 2, Elect Lower Epoch (Algoritmo 2.9), sem detector subjacente, para crash-recovery. Cada processo guarda em disco um epoch, que conta quantas vezes caiu e recuperou, e envía heartbeats com esse valor. Cada processo mantém candidatos (processo, maior epoch ouvido). No timeout, escolhe o candidato de menor epoch, com desempate por rank. Como o número de falhas para em algum momento, a partir de um instante os processos corretos têm o mesmo epoch e o mesmo candidato de maior rank vence em todos os módulos. O delay cresce a cada troca de líder, o que reduz a instabilidade e ajuda a convergir. Isso dá ELD1 e ELD2 sem precisar de um detector de defeitos embaixo. É o que torna Ω útil no modelo fail-recovery.

## Exercício: estados globais

O PDF 3b pede o diagrama com relógios vetoriais, o espaço de estados globais do sistema e a aplicação do algoritmo de snapshot com duas questões de pressupostos. Dados do exercício:

```
P1: (1,0) (2,2) (3,2) (4,2)
P2: (0,1) (0,2) (0,3) (4,4)
```

### Questão 1. Diagrama dos processos, eventos e mensagens

Dedução das mensagens pela mesma regra da questão 4 da lista 1.

- P1 e2 = (2,2). Antes do incremento o vetor era (1,0). O max com o carimbo deu (1,2), então a mensagem tinha segunda componente 2 e primeira menor ou igual a 1. O evento de P2 com segunda componente 2 é P2 e2 = (0,2). Logo P2 e2 envia m1 e P1 e2 recebe m1.
- P2 e4 = (4,4). Antes do incremento o vetor era (0,3). O max deu (4,3), então o carimbo tinha primeira componente 4 e segunda menor ou igual a 3. O evento de P1 com primeira componente 4 é P1 e4 = (4,2). Logo P1 e4 envia m2 e P2 e4 recebe m2.
- P1 e3 = (3,2) e P1 e4 = (4,2) são internos, exceto que e4 é o envio de m2.
- P2 e3 = (0,3) é interno, ou um envio que não é recebido dentro da janela observada. Nada nos vetores de P1 registra a terceira componente de P2, então não há como afirmar que P1 recebeu uma mensagem de P2 e3.
- P1 e1 = (1,0) e P2 e1 = (0,1) são os primeiros eventos de cada processo.

Diagrama:

```
P1   (1,0)          (2,2)   (3,2)         (4,2)
      e1              e2      e3            e4
                        ^                    \
                        | m1                  \ m2
                        |                      v
P2   (0,1)  (0,2)  (0,3)                      (4,4)
       e1     e2     e3                        e4
```

Causalidades garantidas: P2 e2 antes de P1 e2 (m1); P1 e4 antes de P2 e4 (m2). P1 e2, e3, e4 e P2 e3 são concorrentes entre si quando não há caminho de mensagem ligando os dois lados. O evento P2 e3 pode ser desenhado em qualquer posição entre P2 e2 e P2 e4 sem alterar o diagrama causal, desde que nenhuma mensagem dele chegue a P1.

### Questão 2. Diagrama de possíveis estados globais

Com a propriedade 5, o corte (c1, c2) é consistente quando:

```
VC(a_c1)[1] >= VC(b_c2)[1]   e   VC(b_c2)[2] >= VC(a_c1)[2]
```

Testando todos os pares:

| c1 | evento de corte em P1 | c2 válidos |
| --- | --- | --- |
| 0 | antes de tudo | 0, 1, 2, 3 |
| 1 | (1,0) | 0, 1, 2, 3 |
| 2 | (2,2) | 2, 3 |
| 3 | (3,2) | 2, 3 |
| 4 | (4,2) | 2, 3, 4 |

Total: 4 + 4 + 2 + 2 + 3 = 15 estados globais consistentes.

Leitura dos descartes. Cortes com c1 = 0 ou 1 e c2 = 4 são inconsistentes porque incluem P2 e4, que recebeu m2 de P1 e4, enquanto P1 para antes de e4. Cortes com c1 = 2, 3 ou 4 e c2 = 0 ou 1 são inconsistentes porque incluem P1 e2, que recebeu m1 de P2 e2, enquanto P2 para antes de e2. É a mesma regra gráfica: toda seta que cruza o corte precisa ter a base à esquerda e a ponta à direita.

Em níveis, pelo número total de eventos executados:

```
nível 0: (0,0)
nível 1: (1,0) (0,1)
nível 2: (1,1) (0,2)
nível 3: (1,2) (0,3)
nível 4: (1,3) (2,2)
nível 5: (2,3) (3,2)
nível 6: (3,3) (4,2)
nível 7: (4,3)
nível 8: (4,4)
```

Note que (2,2) só aparece no nível 4: para incluir P1 e2, é preciso incluir P2 e2 (m1), e para incluir P2 e4 é preciso incluir P1 e4 (m2). Essa é a informação que o reticulado carrega e que uma lista ingênua de prefixos não carrega.

### Questão 3. Snapshot passo a passo em um cenário com dois processos

Cenário, usando o mesmo diagrama da questão 1 e supondo que P1 inicia o snapshot depois de enviar m2.

```
P1: e1, e2 (recebe m1), e3, e4 (envia m2), e5 (inicia snapshot)
P2: e1, e2 (envia m1), e3, e4 (recebe m2), e5
```

Suponha que m1 ainda estava em trânsito quando P1 gravou seu estado e que m2 já tinha sido recebido por P2 antes de P2 gravar. Aplicando Chandy-Lamport:

1. P1 grava seu estado local σ1 e envia a marcadora SNAP pelos canais de saída, incluindo o canal P1 → P2. P1 marca o canal de entrada P2 → P1 como "gravando". O canal P1 → P2 é registrado como vazio do lado de P1.
2. P2 recebe a marcadora de P1. Como é a primeira, P2 grava seu estado local σ2, envia a marcadora de volta pelo canal P2 → P1 e marca o canal P1 → P2 (entrada) como vazio, porque a marcadora de P1 chegou antes de qualquer outra mensagem pendente nesse canal. O canal P2 → P1 fica em gravação do lado de P2.
3. P1 recebe a marcadora de P2. Finaliza o estado do canal P2 → P1 com as mensagens que chegaram nesse canal depois de P1 começar a gravar. Como m1 foi enviada antes de e2 e já tinha sido recebida, as mensagens em trânsito dependem do instante: se m1 estivesse entre o envio de P2 e2 e a gravação de P1, ela apareceria em x2,1 = { m1 }. Se já tivesse sido entregue, x2,1 = {}.
4. P2 recebe a marcadora de volta de P1 e finaliza o estado do canal P1 → P2 como vazio, porque P1 enviou a marcadora logo depois de gravar e m2 já tinha sido recebida por P2 antes disso. Se m2 estivesse em trânsito na hora da gravação de P2, ela estaria em x1,2.

Resultado. O snapshot é a tupla (σ1, σ2) mais os estados de canal. A consistência vem de que todo recebimento dentro do corte tem o envio correspondente dentro do corte. Se uma mensagem ficou em trânsito na fronteira, ela aparece no estado do canal, e não no estado do destinatário, o que mantém a contabilidade correta.

### Questão 4. Anomalia sem topologia fortemente conexa

Cenário mínimo, dois processos p1 e p2 com um único canal na direção p1 → p2.

- Se p1 inicia, funciona: p1 grava e manda a marcadora; p2 grava ao receber, e p2 não tem canal de entrada pendente porque o único canal existente é o de p1, que já entregou a marcadora.
- Se p2 inicia, quebra. p2 grava seu estado e envia marcadoras pelos canais de saída. Como não existe caminho de p2 para p1, p1 nunca recebe marcadora e continua executando e enviando mensagens normais, sem nunca gravar estado. Do lado de p2, o canal p1 → p2 nunca é finalizado, porque finalizar exige receber uma marcadora vinda de p1, que não grava e não envia. A condição "todos os canais finalizados" nunca vale, e a participação de p2 nunca termina.

A anomalia é dupla: o snapshot fica incompleto (só cobre os processos alcançáveis a partir do iniciador) e pode não terminar (um processo com canal de entrada vindo de quem não grava espera para sempre). A conectividade forte serve exatamente para garantir que qualquer iniciador alcança todos os processos.

### Questão 5. Anomalia sem canais FIFO

Sem FIFO, a marcadora pode ultrapassar mensagens normais, e há dois casos, ambos quebram a consistência.

Caso 1, mensagem enviada depois da gravação chega antes da marcadora. p1 grava o estado e envia a marcadora para p2. Logo depois, p1 envia a mensagem m' pelo mesmo canal. Sem FIFO, m' pode chegar a p2 antes da marcadora. Se p2 ainda não gravou, ele processa m' e depois grava, e o estado de p2 inclui o recebimento de uma mensagem cujo envio está fora do corte de p1. Se p2 já estava gravando o canal, ele acrescenta m' ao estado do canal x1,2, e o snapshot declara em trânsito uma mensagem que foi enviada depois do ponto de gravação do remetente. Nos dois casos, o resultado não corresponde a nenhum corte consistente.

Caso 2, mensagem enviada antes da gravação chega depois da marcadora. p1 envia m antes de gravar e envia a marcadora logo depois. Sem FIFO, a marcadora chega antes de m. p2 finaliza o canal x1,2 como vazio ao ver a marcadora e não inclui o recebimento de m no seu estado. A mensagem m "desaparece": o envio está no estado de p1, o recebimento não está no estado de p2 e m não está no estado de nenhum canal. É um envio sem recebimento, o que nenhum corte consistente permite.

Por isso a FIFO aparece como pressuposto do algoritmo: com ela, a marcadora funciona como uma barreira que separa o que é anterior e o que é posterior no canal. O módulo 05, seção de snapshot, traz o argumento completo e as extensões que relaxam a FIFO com custo extra. O exercício 3 da lista de broadcasts pede a mesma ideia pelo lado do algoritmo de entrega.
