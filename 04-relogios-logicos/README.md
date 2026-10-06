# Módulo 04 - Relógios lógicos e ordenação causal

Material de estudo do deck "3-Tempo-RelogiosLogicos" (Prof. Fernando Luís Dotti, PUCRS). As citações na forma (slide N) usam a numeração de páginas do PDF, igual aos marcadores PAGE do arquivo de texto extraído. O deck mistura slides próprios, trechos do artigo de Lamport (1978) e trechos do texto de Michel Raynal sobre relógios lógicos.

## O que este módulo cobre

O slide 2 separa dois aspectos do tempo em sistemas distribuídos:

- o tempo necessário para a ocorrência das ações do sistema, que rende as noções de sincronia, assincronia e sincronia parcial (assunto do módulo 06);
- a disponibilidade de informação temporal associada aos eventos do sistema. Este módulo trata desse segundo aspecto.

Roteiro:

- ordem parcial causal, a relação happened-before de Lamport (slides 5 a 8);
- relógios escalares de Lamport: condição do relógio, condições C1 e C2, regras de implementação IR1 e IR2 (slides 9 a 11);
- ordem total por carimbo mais desempate por id de processo (slides 17 a 19, 26 a 30);
- limitações do escalar: a implicação vale em um sentido só e eventos concorrentes podem empatar (slides 16 e 30);
- uso da ordem total em exclusão mútua com o algoritmo de Ricart-Agrawala (slides 31 a 39);
- relógios vetoriais: definição, regras R1 e R2, propriedades 1 a 5, isomorfismo com a causalidade (slides 42 a 47);
- comparação entre Lamport e vetorial, espaço ocupado e a extensão para relógios matriciais (slides 49 e 50);
- aplicações: entrega causal (CBCAST, slide 48), detecção de concorrência e cortes consistentes.

Motivação do slide 3: Lamport observa que interessa a ordem relativa entre eventos, e não o tempo absoluto de cada um. Quando a especificação fala de tempo físico, o sistema precisa de relógios físicos; quando a especificação pode ser escrita só com eventos observáveis, a causalidade basta.

## Conceitos e definições

**Evento.** O sistema é um conjunto de processos. Cada processo é uma sequência de eventos. Um evento pode ser a execução de uma instrução, o envio de uma mensagem, a recepção de uma mensagem ou um passo interno (slide 3, texto de Lamport).

**Relação happened-before (→).** Definição do slide 5:

- se a e b são eventos do mesmo processo e a ocorre antes de b, então a → b;
- se a é o envio de uma mensagem e b é a recepção dessa mensagem, então a → b;
- se a → b e b → c, então a → c (transitividade);
- não vale a → a (irreflexividade).

→ é uma ordem parcial irreflexiva no conjunto de eventos do sistema. Dizer a → b significa que a pode ter efeito sobre b, ou seja, que a afeta causalmente b (slide 5). O slide 6 ilustra os encadeamentos locais (p1 → p2 → p3, q1 → q2 → q3, r1 → r2 → r3) e o slide 7 fecha um caminho por transitividade: p1 → q2, q2 → q3, q3 → q4, q4 → r3 implica p1 → r3.

**Eventos concorrentes.** a e b são concorrentes, ou independentes, quando a ≠ b, não vale a → b e não vale b → a. Notação: a || b. O slide 8 pergunta "p3 → q3 ou q3 → p3?" e a resposta é nenhuma das duas: os eventos são concorrentes. A concorrência é a regra, não a exceção, em uma execução distribuída.

**Execução concorrente.** Cada processo é localmente sequencial, mas entre processos não existe ordem dada. O diagrama de espaço-tempo mostra linhas de processo, setas de mensagem e nada mais; qualquer ordenação entre eventos de processos diferentes que não estejam ligados por uma cadeia causal é uma escolha.

**Relógio lógico.** Um relógio lógico associa um número a cada evento (slide 10). Para cada processo Pi existe um relógio Ci e uma função Ci(a) que dá o valor do relógio em um evento a de Pi. O valor de Ci muda entre eventos; mudar o relógio não é, ele mesmo, um evento (slide 9, texto de Lamport).

**Condição do relógio (Clock Condition).** Para quaisquer eventos a e b: se a → b então C(a) < C(b) (slides 9 e 10). Essa é a única exigência de correção de um relógio lógico. A recíproca não é exigida, porque ela forçaria eventos concorrentes a terem o mesmo valor (slide 9, texto de Lamport).

**Condições C1 e C2.** O slide 10 separa a condição do relógio em duas partes:

- C1: se a e b são eventos do mesmo processo Pi e a ocorre antes de b, então Ci(a) < Ci(b);
- C2: se a é o envio de uma mensagem por Pi e b é a recepção dessa mensagem por Pj, então Ci(a) < Cj(b).

**Relógio de Lamport (escalar).** Um inteiro por processo, incrementado entre eventos e ajustado na recepção de mensagens (slides 9 e 11). O carimbo de um evento é o valor do relógio no evento.

**Ordem total.** O slide 17 define a extensão da ordem parcial para uma ordem total. Se a é evento de Pi e b é evento de Pj, então a precede b na ordem total quando:

- Ci(a) < Cj(b) (o carimbo decide), ou
- Ci(a) = Cj(b) e Pi < Pj (o id do processo desempata).

O slide 19 resume: a ordem total por relógio lógico seguido de id para desempate é uma ordem possível e respeita as ordens parciais.

**Relógio vetorial (vector clock).** Um vetor de n componentes por processo, onde n é o número de processos (slides 43 e 44):

- vti[i] é o relógio lógico local de Si, o progresso de Si visto por Si;
- vti[j] é o que Si conhece do progresso local de Sj, uma imagem local do valor de vtj[j], atualizada na recepção de mensagens;
- o vetor inteiro é a visão local de Si do tempo global lógico usado para carimbar eventos.

O carimbo de um evento é o valor do vetor no processo que produziu o evento.

**Comparação de vetores.** Testes do slide 45, com vh e vk vetores:

- vh ≤ vk se e somente se, para toda componente x, vh[x] ≤ vk[x];
- vh < vk se e somente se vh ≤ vk e existe alguma componente x com vh[x] < vk[x];
- vh || vk se e somente se não vale vh < vk e não vale vk < vh.

**Corte e corte consistente.** Um corte é um ponto de corte em cada história de processo, (c1, ..., cn). O corte é consistente quando nenhum processo registra eventos de outro processo posteriores ao ponto de corte desse outro processo. A caracterização exata com vetores é a propriedade 5, abaixo. O módulo 05 desenvolve snapshots e estados globais.

**Altura e peso do cone causal.** Com incremento d = 1, se um evento e tem carimbo de Lamport h, então h - 1 é a duração lógica mínima, em unidades de eventos, necessária para produzir e; é a quantidade de eventos no maior caminho causal que termina em e (slide 42, texto de Raynal). O peso do cone é a soma das componentes do carimbo vetorial menos 1, o número total de eventos que precedem causalmente e. No exemplo da figura do slide 44, o evento b tem carimbo vetorial (4,3,3): 4 eventos de Site 1 precedem b e o peso do cone é 9 (4 + 3 + 3 - 1).

**Histórico (slides 42 e 49).** Parker et al. usaram em 1983 um sistema rudimentar de vetores para detectar inconsistências de dados duplicados por particionamento. Liskov e Ladin usaram vetores em serviços altamente disponíveis. A teoria foi desenvolvida em 1988, de forma independente, por Fidge, Mattern e Schmuck. Strom e Yemini usaram para recuperação otimista. Relógios matriciais foram propostos por Wuu e Bernstein em 1984, com uso semelhante por Lynch e Satin em 1987.

## Especificações e propriedades (se aplicável)

### Garantias do relógio de Lamport

- Se a → b, então C(a) < C(b). É a condição do relógio (slide 10).
- A recíproca não vale. De C(a) < C(b) conclui-se apenas que b → a é falso, ou seja, que a e b são concorrentes ou a → b (anotação dos slides 16 e 22, observações do slide 30). Olhar o relógio não permite afirmar que um evento aconteceu antes do outro em sentido causal.
- Se C(a) = C(b) e a e b são eventos distintos, então a e b são concorrentes, porque um precederia o outro apenas com carimbos estritamente ordenados.
- A ordem total do slide 17 estende a ordem causal: se a → b, então a precede b na ordem total. O contrário não vale: a ordem total também ordena pares concorrentes, de forma arbitrária e determinística.
- O slide 30 registra que a ordem total permite avaliar uma execução possível do sistema, mas não afirma que um evento menor aconteceu antes de um maior quando não há relação de causa.

### Propriedades dos relógios vetoriais (1 a 5)

A numeração abaixo segue a formulação do curso para propriedades de relógios vetoriais. O deck deste módulo enuncia o isomorfismo e os testes de vetores (slide 45) e as regras R1 e R2 (slide 44).

Antes das propriedades, a definição usada: V < V' quando V diferente de V' e, para todo k de 1 a n, V[k] ≤ V'[k].

**Propriedade 1 (Strong Clock Condition, isomorfismo com a causalidade).** Para dois eventos quaisquer e e e' do sistema:

> e → e' se e somente se VC(e) < VC(e').

O slide 45 apresenta a mesma equivalência na forma x → y se e somente se vh < vk. Esse é o isomorfismo: o conjunto de eventos parcialmente ordenado por → e o conjunto de carimbos vetoriais parcialmente ordenado por < têm a mesma estrutura. O carimbo vetorial não perde informação causal.

**Propriedade 2 (Simple Strong Clock Condition, consistência forte).** Seja ei um evento no processo pi e ej um evento no processo pj:

> ei → ej se e somente se VC(ei)[i] ≤ VC(ej)[i].

Interpretação: pj, no evento ej, tem registro de eventos de pi que alcançam o evento ei. A comparação usa a componente do processo de origem.

**Propriedade 3 (Concorrência).** O evento ei do processo pi é concorrente com o evento ej do processo pj quando:

> ei || ej se e somente se VC(ei)[i] > VC(ej)[i] e VC(ej)[j] > VC(ei)[j].

Cada processo tem, sobre o próprio passado, mais eventos do que o outro registra. Na forma de vetores, equivale a VC(ei) || VC(ej) (slide 45).

**Propriedade 4 (Inconsistência de pares).** Seja ei um evento no processo pi e ej um evento no processo pj, com i diferente de j. Os eventos são inconsistentes entre si quando:

> VC(ei)[i] < VC(ej)[i] ou VC(ej)[j] < VC(ei)[j].

O teste verifica se um evento depende de eventos do outro processo posteriores ao evento comparado. Dois eventos nessas condições não podem estar ambos na fronteira de um corte consistente.

**Propriedade 5 (Corte consistente).** Um corte definido por (c1, ..., cn), pontos de corte nas histórias dos processos 1 a n, é consistente se e somente se:

> para todo i e j, 1 ≤ i, j ≤ n: VC(ei^ci)[i] ≥ VC(ej^cj)[i],

onde ei^ci é o evento de corte do processo pi. Em palavras: o evento de corte de cada processo registra, sobre o próprio processo, o maior avanço conhecido no sistema. Se um processo conhecesse um evento de pi posterior ao corte de pi, o corte seria inconsistente.

### Fatos adicionais

- Carimbos vetoriais de eventos distintos nunca são iguais. Eventos causalmente ordenados têm vetores comparáveis, eventos concorrentes têm vetores incomparáveis.
- A dimensão dos vetores não pode ser menor que n (slide 42, texto de Raynal). Um vetor com menos de n componentes não representa a causalidade de todos os processos.
- O relógio matricial, extensão do vetorial, tem a propriedade: para todo k, min(mti[k,i]) ≥ t implica que Pi sabe que todo outro processo sabe que o progresso de Pi é no mínimo t (slide 49). Isso permite descartar informação obsoleta, em conjunto com um log.

## Algoritmos (pseudocódigo fiel aos slides + explicação passo a passo)

### Relógio de Lamport

Regras dos slides 9 e 11 (no slide 11 aparecem como RI1 e RI2):

```
RI1: cada processo Pi incrementa Ci entre quaisquer dois eventos consecutivos

RI2(a): se a é o envio de uma mensagem m por Pi, então m contém Tm = Ci(a)
RI2(b): ao receber m, Pj atribui a Cj um valor maior ou igual ao valor atual,
        sendo maior que Tm
```

Na prática, o recebimento é um evento e conta como tal:

```
evento interno ou envio em Pi:
    Ci := Ci + 1
    carimbo(evento) := Ci

envio de m:
    Ci := Ci + 1
    envia (m, Ci) para Pj

recepção de (m, Tm) em Pj:
    Cj := max(Cj, Tm) + 1
    carimbo(recepção) := Cj
    entrega m
```

Passo a passo:

1. O contador começa em zero e só cresce. Cada evento local novo recebe um valor estritamente maior que o anterior, o que garante C1.
2. Antes de enviar, o processo incrementa e coloca o valor no campo Tm da mensagem.
3. Na recepção, o processo toma o máximo entre o próprio contador e o carimbo recebido, e soma 1. O máximo garante que o carimbo do recebimento fique maior que Tm, o que garante C2. A soma 1 conta o próprio evento de recepção segundo IR1.
4. O slide 9 observa que o evento de recepção ocorre depois do ajuste de Cj. Ajustar o relógio não é um evento; carimbar a recepção é.
5. Por indução no caminho causal, C1 mais C2 implicam a condição do relógio.

### Ordem total por carimbo mais id

Algoritmo do slide 17, usado nos slides 18 a 26 com eventos rotulados como carimbo.id (por exemplo, 1.1, 1.2, 1.3, 2.1):

```
para dois eventos a em Pi e b em Pj:
    a precede b na ordem total se:
        Ci(a) < Cj(b), ou
        Ci(a) = Cj(b) e i < j
```

Passo a passo:

1. Compare os carimbos. Carimbos diferentes bastam para decidir, e a decisão respeita a causalidade.
2. No empate, compare os ids dos processos. O critério é arbitrário, mas é determinístico e igual para todos os observadores, então a relação resultante é uma ordem total.
3. Todos os processos que aplicam a mesma regra chegam à mesma ordem. Isso é o que permite usar a ordem total em algoritmos que exigem decisões consistentes.
4. O slide 19 mostra que essa ordem respeita as ordens parciais; o slide 25 mostra a ordem no tempo real do exercício e o slide 26 a ordem de Lamport, que são diferentes.

### Ricart-Agrawala: ordem total aplicada à exclusão mútua

Os slides 31 a 39 mostram o uso de carimbos de Lamport mais desempate por id em uma exclusão mútua distribuída com um recurso compartilhado. Esboço:

```
estado local: fora, esperando, na seção crítica (SC)
carimbo local: relógio de Lamport do processo
prioridade de um pedido: par (carimbo, id do processo), comparado lexicograficamente

Entrada na SC:
    pedir()
        ts := avança o relógio de Lamport
        envia (ReqEntry, ts, id) a todos os processos
        espera respOk de todos

Recepção de (ReqEntry, ts_j, id_j) em Pi:
    se Pi está na SC, ou Pi está esperando e (ts_i, id_i) < (ts_j, id_j):
        adia a resposta (guarda o pedido)
    senão:
        envia respOk

Saída da SC:
    envia respOk para todos os pedidos adiados
```

Passo a passo:

1. Cada pedido leva o carimbo do relógio de Lamport no momento do pedido, o que respeita a ordem causal entre pedidos.
2. Quem recebe só responde de imediato se o pedido tem prioridade maior que o próprio pedido pendente. Caso contrário, adia.
3. O empate de carimbos é resolvido pelo id do processo. Os slides 33 a 35 destacam a exigência: ambos os processos precisam decidir da mesma forma quem tem o direito, e o par (carimbo, id) dá essa decisão consistente. Sem o desempate, dois pedidos com o mesmo carimbo se bloqueiam.
4. O resultado é que o pedido de menor prioridade espera, e a exclusão mútua se mantém sem relógio físico.

### Relógios vetoriais

Regras do slide 44:

```
R1: antes de produzir um evento (interno, envio ou recepção):
    vti[i] := vti[i] + d, com d > 0

R2: cada mensagem m carrega o relógio vetorial vh do processo emissor no momento do envio.
    Ao receber (m, vh), o processo Si primeiro atualiza o conhecimento:
    para todo k de 1 a n: vti[k] := max(vti[k], vh[k])
    e em seguida executa R1, antes de entregar m
```

Em pseudocódigo:

```
evento interno em Si:
    R1
    carimbo := vti

envio de m por Si:
    R1
    envia (m, vti)

recepção de (m, vh) em Si:
    para k := 1..n: vti[k] := max(vti[k], vh[k])    // R2
    vti[i] := vti[i] + d                            // R1
    carimbo := vti
    entrega m
```

Passo a passo:

1. O processo incrementa a própria componente antes de cada evento. A componente própria funciona como um relógio de Lamport local e cresce de 1 em 1 quando d = 1.
2. No envio, o vetor inteiro atual acompanha a mensagem. O custo por mensagem é n inteiros.
3. Na recepção, o máximo componente a componente absorve todo o conhecimento causal que a mensagem carrega. Depois o processo incrementa a própria componente para carimbar o evento de recepção.
4. A entrega acontece depois da atualização. Inverter essa ordem produz carimbos errados.
5. Com d = 1, vti[i] conta os eventos produzidos por Si, e vti[j] conta quantos eventos de Sj precedem causalmente o evento carimbado (slides 44 e 45).
6. Para reconstruir o diagrama a partir dos carimbos (exercício dos slides 46 e 47): a componente própria cresce de 1 em 1 na ordem local; um salto em componentes de outros processos indica uma recepção de mensagem; a mensagem que causou o salto é a do processo cuja componente bate exatamente com o valor absorvido.

### CBCAST: entrega causal com vetores

O slide 48 registra a aplicação: entrega de mensagens respeitando ordenação causal, com vector clocks e buffer de mensagens até que as mensagens causadoras tenham sido entregues. O teste padrão de entrega é:

```
estado: vti conta as mensagens já entregues por Si
recepção de (m, vh) vindo de Pj:
    se vh[j] = vti[j] + 1 e, para todo k diferente de j, vh[k] ≤ vti[k]:
        R2, R1, entrega m
    senão:
        guarda m no buffer e tenta de novo quando outra mensagem for entregue
```

Passo a passo:

1. vh[j] = vti[j] + 1 verifica que m é a próxima mensagem de Pj na ordem causal, sem lacunas.
2. vh[k] ≤ vti[k] para k diferente de j verifica que tudo que aconteceu antes do envio de m já foi entregue.
3. Se algum teste falha, a mensagem fica no buffer. Ela não pode ser entregue antes das causas.
4. Sem o buffer, a ordem de entrega poderia violar a ordem causal mesmo com vetores corretos.

### Relógios matriciais

Definição e regras do slide 49. Cada processo Pi tem uma matriz mti[1..n, 1..n]:

- mti[i,i] é o relógio lógico local de Pi;
- mti[i,.] é o relógio vetorial de Pi;
- mti[k,l] é a visão de Pi sobre o conhecimento de Pk a respeito do relógio de Pl.

```
R1: antes de produzir um evento: mti[i,i] := mti[i,i] + d
R2: ao receber mensagem de Pj: para k := 1..n:  mti[i,k] := max(mti[i,k], mtj[j,k])
                              para k,l := 1..n: mti[k,l] := max(mti[k,l], mtj[k,l])
```

A primeira linha da atualização é a regra do relógio vetorial. A segunda propaga o resto da matriz. A propriedade do slide 49 (para todo k, min(mti[k,i]) ≥ t implica que Pi sabe que todos sabem que o progresso de Pi chegou a t) é o que autoriza Pi a descartar informação obsoleta, desde que o mecanismo venha acompanhado de um log.

## Intuição e por quês

**Por que não usar o relógio físico.** Relógios físicos têm desvio (drift) e ficam dessincronizados. Dois eventos em máquinas diferentes não podem ser comparados com segurança por seus carimbos físicos, e uma especificação escrita em termos de tempo físico exige relógios reais no sistema (slide 3, texto de Lamport). A relação → não usa relógio físico algum: só a ordem local e as mensagens.

**O que a causalidade compra.** a → b significa que a pode ter afetado b. Se o sistema precisa que uma operação não seja vista antes de sua causa, a ordem causal é exatamente a informação necessária. Daí a entrega causal, a detecção de conflitos e a definição de cortes consistentes.

**Por que o escalar perde informação.** O relógio de Lamport guarda um número por processo. Ele é o resultado de um máximo ao longo dos caminhos, e o máximo descarta o detalhe de quem sabe o quê. Dois eventos concorrentes podem acabar com o mesmo carimbo, e carimbos diferentes não provam causalidade. O vetor mantém uma componente por processo, então nada é descartado e a representação fica exata. O preço é o espaço: O(1) contra O(n) por processo e por mensagem, e O(n²) na versão matricial.

**Por que o desempate por rank é seguro.** O desempate só é aplicado a eventos concorrentes, que não têm relação causal alguma a preservar. Qualquer critério determinístico serve, desde que todos os processos usem o mesmo. O rank do processo é conveniente porque todo mundo o conhece.

**Por que o vetor distingue causalidade de concorrência.** Cada componente do vetor conta eventos de um processo que alcançam o evento carimbado. Se todos avançam até o outro, os eventos se alcançam; se cada um tem eventos locais que o outro não conhece, os eventos são concorrentes. Comparar dois vetores inteiros é verificar as duas condições ao mesmo tempo.

**Por que cortes consistentes aparecem aqui.** Um corte consistente é um "instante" que respeita a causalidade. A propriedade 5 mostra que a consistência se lê diretamente nos carimbos vetoriais dos eventos de corte, o que liga relógios lógicos a snapshots, depuração distribuída e recuperação (slides 45 e 48, referências do texto de Raynal).

**Altura e peso do cone.** A altura do cone (carimbo de Lamport menos 1) mede o paralelismo mínimo da computação até aquele evento: mesmo com todo o paralelismo possível, esses eventos tiveram que ocorrer em sequência. O peso do cone (soma do vetor menos 1) mede o tamanho da história causal. Comparar os dois dá uma medida de quanta concorrência havia (slide 42).

## Exemplos reais

- Riak: armazenamento chave-valor com vector clocks por chave para detectar escritas concorrentes. O conflito aparece como siblings, e a resolução é responsabilidade da aplicação. A partir do Riak 2.0 o mecanismo passou a usar dotted version vectors, que limitam o crescimento do carimbo. O mecanismo concreto é o vector clock por chave, exatamente como no slide 44.
- Voldemort (LinkedIn): chave-valor no estilo Dynamo que versiona valores com vector clocks e pode devolver versões concorrentes na leitura. A resolução de inconsistência é configurável. Mesmo mecanismo: um vetor de versões por valor.
- Amazon Dynamo: o artigo de 2007 descreve vector clocks para capturar causalidade entre versões de um mesmo item, com truncamento do carimbo para limitar o tamanho. Riak e Voldemort são descendentes dessa linha.
- Cassandra: não usa vector clocks. Cada célula recebe um timestamp físico na escrita, e conflitos são resolvidos por last-write-wins. A ordem é a do relógio físico, não a causal, então skew de NTP pode descartar uma escrita silenciosamente. O contraste com Riak e Voldemort mostra duas políticas diferentes: detectar concorrência ou decidir por tempo físico.
- HLC (hybrid logical clocks): emparelha o tempo físico com um contador lógico no estilo Lamport, usando o máximo na recepção. CockroachDB usa HLC para timestamps de transações, e o "cluster time" do MongoDB também é um HLC. O mecanismo concreto é o ajuste max(C, Tm) + 1 do slide 11, com a parte física entrando no lugar do contador puro.
- Tracing distribuído (Jaeger, Zipkin): cada span tem referência de parent, e a propagação de contexto monta um DAG de causalidade. Não há vector clocks nos dois sistemas; spans sem relação pai-filho são comparados apenas por relógio físico, e o desvio entre máquinas aparece como durações negativas ou barras deslocadas. O Jaeger tem ajuste de clock skew. A estrutura do traço é a relação happened-before do slide 5, registrada por referência de pai, não por carimbo.
- CRDTs: delta-state CRDTs usam version vectors para saber qual intervalo causal de deltas enviar a cada réplica. Automerge identifica operações por um par (contador de Lamport, id do ator), ou seja, a ordem total do slide 17 com desempate por rank. Operações concorrentes são detectadas na comparação e resolvidas pelas regras do tipo de dado.
- Jogos com simulação determinística (lockstep): cada rodada de simulação executa os comandos na mesma ordem em todos os clientes, ordenados por (tick, assento do jogador). É o padrão do slide 17 aplicado a partidas: carimbo da rodada mais desempate fixo. Em servidores de eventos de jogo, o mesmo contador por sessão dá uma ordem reproduzível de eventos para replays e auditoria.

## Conexões com outros módulos

- Módulo 03 (relógios físicos): mostra por que sincronizar relógios físicos é difícil e custa mensagens. Este módulo constrói a alternativa que não depende de tempo físico.
- Módulo 05 (estados globais): leva adiante cortes, consistência de corte, história causal e snapshots. As propriedades 4 e 5 preparam essa discussão, e a reconstrução de diagramas a partir de carimbos vetoriais é o mesmo raciocínio usado em snapshots.
- Módulo 06 (sincronia e assincronia): fornece as hipóteses sobre tempo. No modelo assíncrono não há tempo físico utilizável, e os relógios lógicos ficam sendo a única noção de ordem disponível.
- Módulo 07 (FLP): a impossibilidade se apoia no modelo assíncrono com falhas, onde não se distingue processo lento de processo morto e não existe ordem global de eventos.
- Módulo 10 (broadcast): o CBCAST do slide 48 é a entrega causal com vetores. A difusão com ordem total usa a ordem acordada pelo consenso, um passo além da ordem local por carimbos.
- Módulos 11 e 12 (consenso, Paxos e Raft): o log replicado é uma ordem total acordada entre réplicas, com índices e termos como relógio lógico do log. A diferença: a ordem total de Lamport é calculada localmente; a do log é decidida por consenso.
- Módulos 13 e 14 (variações de consenso e PBFT): pedidos ordenados por (visão, número de sequência), o mesmo papel do par (carimbo, id).
- Módulo 15 (exercícios): o deck propõe o exercício dos slides 21 e 24 (associar carimbos de Lamport, discutir a ordem relativa de pares de eventos, construir a ordem total) e o exercício dos slides 46 e 47 (reconstruir o diagrama de uma execução a partir dos carimbos vetoriais).

## Pegadinhas e erros comuns

- Afirmar que C(a) < C(b) implica a → b. Não implica. A conclusão correta é que b → a é falso, logo a → b ou a || b (slides 16, 22 e 30). Esse é o erro que o slide 16 chama atenção explicitamente, porque a recíproca é tentadora.
- Ler o relógio de Lamport como tempo real. Um carimbo maior não significa que o evento aconteceu depois no mundo físico; a ordem de Lamport é uma ordem causal estendida.
- Esquecer o desempate. Com carimbos iguais, dois pedidos de processos diferentes ficam empatados, e sem id a ordem total nem existe. No Ricart-Agrawala, o slide 35 mostra o caso concreto de dois pedidos com o mesmo timestamp (lcl = 1, ids diferentes).
- Concluir algo de carimbos iguais. Dois eventos distintos com C(a) = C(b) são concorrentes. Igualdade não é "mesmo instante".
- Confundir ordem total com ordem causal. A ordem total ordena também pares concorrentes; ela é uma extensão, e no par concorrente a ordem é uma escolha.
- Inverter a ordem na recepção do vetor. A sequência correta é max (R2), depois incremento da componente própria (R1), depois entrega. Qualquer inversão quebra as propriedades 1 e 2.
- Esquecer de incrementar a própria componente no envio ou na recepção. O vetor carimba o estado depois do evento local; a componente própria é o contador de eventos do processo.
- Comparar vetores sem a condição de diferença. A definição de < exige V diferente de V' além de cada componente menor ou igual. Sem isso, um vetor seria menor que ele mesmo.
- Testar concorrência olhando uma componente só. O teste correto (propriedade 3) usa as componentes próprias dos dois eventos, ou a incomparabilidade dos vetores.
- Ler as componentes que não são a própria como contadores locais. Elas podem saltar de valor na recepção, e refletem o conhecimento que o processo tem dos outros.
- Achar que dá para usar menos de n componentes. A dimensão n é necessária para representar a causalidade entre n processos (slide 42).
- Confundir detecção de concorrência com resolução de conflito. O vector clock detecta; quem resolve é a política de merge, LWW ou a aplicação (como no Riak, onde o cliente resolve siblings).
- Confundir conflito por concorrência com conflito por relógio dessincronizado. Siblings em Riak e Voldemort vêm de causalidade incomparável; descartes de escrita em sistemas last-write-wins vêm de skew do relógio físico.
- Entregar mensagem causal na chegada. O CBCAST só entrega quando as causas foram entregues; o resto vai para o buffer (slide 48).
- Usar o carimbo de Lamport para reconstruir quem causou quem. Para isso é necessário o vetor; o escalar não distingue causalidade de concorrência.
- No corte consistente, comparar a componente própria do corte com a componente do próprio processo apenas. A propriedade 5 quantifica sobre todos os pares i, j.
- Se o slide 45 escrever o teste da componente do emissor com < estrito, use ≤. Com VC(ei)[i] = VC(ej)[i], o evento ei também precede ej; a igualdade é justamente o caso em que ej registra ei como o último evento conhecido de pi.

## Resumo de bolso

- a → b: ordem local, envio antes da recepção, transitividade; irreflexiva; ordem parcial.
- a || b: nem a → b nem b → a. Concorrência não tem ordem, nem no tempo físico nem no lógico.
- Condição do relógio de Lamport: a → b implica C(a) < C(b). A recíproca não vale.
- C1: ordem local preservada. C2: envio antes da recepção. IR1: incrementa entre eventos. IR2: carimba o envio e usa max com o carimbo recebido na recepção.
- Recepção: Cj := max(Cj, Tm) + 1, e o evento de recepção é carimbado depois do ajuste.
- Ordem total: (carimbo, id do processo) em ordem lexicográfica. Estende →, decide empates, precisa ser aplicada igual por todos.
- De C(a) < C(b) conclui-se a → b ou a || b. De C(a) = C(b) conclui-se a || b.
- Relógio vetorial: vti[i] para o progresso local, vti[j] para o conhecimento de Sj; R1 incrementa a própria componente antes de cada evento; R2 faz max componente a componente na recepção, depois R1, antes de entregar.
- vh < vk: vh ≤ vk componente a componente e vh diferente de vk. vh || vk: nem vh < vk nem vk < vh.
- Propriedade 1: e → e' se e somente se VC(e) < VC(e'). Isomorfismo com a causalidade.
- Propriedade 2: ei → ej se e somente se VC(ei)[i] ≤ VC(ej)[i].
- Propriedade 3: ei || ej se e somente se VC(ei)[i] > VC(ej)[i] e VC(ej)[j] > VC(ei)[j].
- Propriedade 4: inconsistência de pares quando VC(ei)[i] < VC(ej)[i] ou VC(ej)[j] < VC(ei)[j]; esses eventos não compartilham fronteira de corte consistente.
- Propriedade 5: corte consistente quando VC(ei)[i] ≥ VC(ej)[i] para todo i, j.
- Espaço: Lamport O(1) por processo e por mensagem; vetorial O(n); matricial O(n²). A dimensão do vetor não pode ser menor que n.
- Aplicações: CBCAST e entrega causal, detecção de concorrência, cortes consistentes, depuração distribuída, checkpoints (slide 48 e texto de Raynal).

## Perguntas de autoavaliação

**1. Quais são as quatro cláusulas da relação happened-before do slide 5?**
Ordem local dentro de um processo; envio antes da recepção; transitividade; irreflexividade. A relação é uma ordem parcial irreflexiva.

**2. Por que → é uma ordem parcial e não total?**
Porque existem pares de eventos sem relação causal e sem ordem entre eles. Esses pares são concorrentes.

**3. Quando dois eventos são concorrentes?**
Quando não vale a → b nem b → a. No slide 8, p3 e q3 são concorrentes.

**4. O que diz a condição do relógio e por que a recíproca não é exigida?**
Se a → b então C(a) < C(b). A recíproca forçaria eventos concorrentes a terem o mesmo valor, o que contradiz a existência de eventos concorrentes com ordem causal distinta (slide 9).

**5. O que C1 e C2 exigem e como IR1 e IR2 garantem isso?**
C1 exige que eventos do mesmo processo tenham carimbos crescentes; IR1 incrementa entre eventos consecutivos. C2 exige que o carimbo do envio seja menor que o da recepção; IR2 carimba a mensagem no envio e faz o receptor avançar o relógio além de Tm.

**6. Qual é o valor do relógio de Pj depois de receber uma mensagem com Tm = 4, se Cj valia 1?**
Cj := max(1, 4) + 1 = 5, considerando que a recepção é um evento.

**7. Se C(a) < C(b), o que se pode concluir sobre a e b?**
Que b → a é falso. Logo, a → b ou a e b são concorrentes. Nada mais.

**8. Se C(a) = C(b), o que se pode concluir?**
Que a e b são concorrentes, caso sejam eventos distintos. Um precederia o outro apenas com carimbos estritamente ordenados.

**9. Como se define a ordem total de Lamport e o que ela preserva?**
Compara-se (carimbo, id do processo) lexicograficamente. Ela é total, respeita a ordem causal e resolve empates por rank, desde que aplicada igual por todos.

**10. Por que o desempate por id é necessário no Ricart-Agrawala?**
Porque dois pedidos podem ter o mesmo carimbo. Sem o id, os dois processos não decidem da mesma forma quem tem prioridade e ambos podem entrar na seção crítica ou ambos esperar (slides 33 a 35).

**11. Qual é a diferença central entre relógio de Lamport e relógio vetorial?**
O escalar dá a condição do relógio e uma ordem total, mas não distingue causalidade de concorrência. O vetorial dá o isomorfismo com a causalidade: a → b é equivalente a VC(a) < VC(b), e eventos concorrentes têm vetores incomparáveis.

**12. Qual o custo de espaço de cada mecanismo?**
Lamport: um inteiro por processo e por mensagem. Vetorial: n inteiros por processo e por mensagem. Matricial: n² inteiros por processo.

**13. Enuncie a propriedade 1 (Strong Clock Condition).**
Para eventos e e e': e → e' se e somente se VC(e) < VC(e'). É o isomorfismo com a causalidade (slide 45).

**14. Enuncie a propriedade 2 (Simple Strong Clock Condition).**
Para ei no processo pi e ej no processo pj: ei → ej se e somente se VC(ei)[i] ≤ VC(ej)[i].

**15. Como se testa concorrência com vetores?**
ei || ej se e somente se VC(ei)[i] > VC(ej)[i] e VC(ej)[j] > VC(ei)[j]. Equivalentemente, os vetores são incomparáveis.

**16. O que é inconsistência de pares e o que ela impede?**
Dois eventos de processos diferentes são inconsistentes quando um depende de eventos do outro processo posteriores ao evento comparado: VC(ei)[i] < VC(ej)[i] ou VC(ej)[j] < VC(ei)[j]. Eles não podem estar ambos na fronteira de um corte consistente.

**17. Como se caracteriza um corte consistente com carimbos vetoriais?**
Com pontos de corte (c1, ..., cn): para todo i, j, VC(ei^ci)[i] ≥ VC(ej^cj)[i]. Cada evento de corte registra, sobre o próprio processo, o maior avanço conhecido no sistema.

**18. Um evento tem carimbo vetorial (4,3,3) com d = 1. Quantos eventos o precedem causalmente?**
Nove: 4 + 3 + 3 - 1. O peso do cone causal é a soma das componentes menos 1 (slide 42).

**19. O que o CBCAST usa e por que bufferiza?**
Usa vector clocks e entrega na ordem causal. Bufferiza mensagens cujas causas ainda não foram entregues, para não violar a ordem causal (slide 48).

**20. O que significa a propriedade do relógio matricial sobre o mínimo da coluna?**
Se min sobre k de mti[k,i] ≥ t, então Pi sabe que todo processo sabe que o progresso de Pi chegou a t. Isso permite descartar informação obsoleta (slide 49).
