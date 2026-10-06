# Módulo 07 - Assincronia, falhas e o resultado FLP

## O que este módulo cobre

O deck (30 slides) apresenta o problema do consenso em ambiente assíncrono com falhas e o resultado de impossibilidade de Fischer, Lynch e Paterson (FLP), publicado na JACM em 1985 e apresentado antes no PODS de 1983. O material segue o artigo original e os slides do livro de Cachin, Guerraoui e Rodrigues. Todas as citações (slide N) se referem ao PDF de 30 páginas deste deck.

O roteiro:
- o problema do consenso e a especificação precisa com as propriedades C1 a C4 (slides 3 e 4);
- o enunciado do FLP e o sentido exato de "impossibilidade" (slides 5 e 6);
- a estrutura da prova: intuição e estratégia geral (slides 7 e 8);
- as suposições do modelo: uma falha de parada, canais confiáveis, assincronia total, ausência de detector e forma fraca de consenso (slides 8 e 9);
- o modelo formal: autômatos, buffer de mensagens, configurações, eventos e schedules (slides 10 a 14);
- a prova em três lemas: comutatividade, configuração inicial bivalente e "pumping" de eventos (slides 15 a 26);
- discussão do resultado (slides 27 e 28);
- detectores de defeitos como forma de escapar do resultado sem colocar tempo na especificação (slides 29 e 30).

O deck não contém algoritmo de consenso. Ele contém a prova de que nenhum algoritmo determinístico resolve o problema no modelo adotado.

## Conceitos e definições

### Consenso, forma informal (slide 3)

- Conjunto de n processos.
- Os processos propõem valores para decisão.
- O valor decidido é um dos valores propostos.
- Todos os processos adotam o mesmo valor.
- O algoritmo tem que terminar.

### Consenso, forma precisa (slide 4)

Interface da abstração, instância c:
- requisição: (c, Propose | v), propõe o valor v;
- indicação: (c, Decide | v), entrega o valor v decidido.

Propriedades:
- C1 Termination: todo processo correto decide algum valor.
- C2 Validity: se um processo decide v, então v foi proposto por algum processo.
- C3 Integrity: nenhum processo decide duas vezes.
- C4 Agreement: dois processos corretos não decidem valores diferentes.

O slide chama a especificação de consenso regular. Na variante uniforme, o agreement vale para qualquer par de processos, inclusive um processo que falha depois de decidir (complemento do livro, Módulo 5.2). O FLP usa a versão regular e ainda enfraquece a terminação.

### Enunciado do FLP (slides 5, 6 e 8)

Suposições:
- Um processo pode falhar por parada (crash), sem recuperação.
- O sistema é assíncrono: não há hipótese sobre velocidades relativas dos processos nem sobre o atraso de entrega de mensagens.
- Não há habilidade de detectar a morte de um processo. É impossível distinguir um processo que parou de um processo que está apenas muito lento (slide 8).
- Não há falhas bizantinas.
- O sistema de mensagens é confiável: entrega todas as mensagens, corretamente e exatamente uma vez.
- N maior ou igual a 2 (slide 10).

Conclusão: não existe protocolo de consenso completamente assíncrono que tolere sequer uma morte de processo não anunciada. Todo algoritmo de consenso tolerante a falhas tem execuções admissíveis que nunca terminam (slides 6 e 28).

O que a palavra "impossibilidade" cobre (slide 6):
- Não existe algoritmo que garanta a terminação do consenso.
- Não significa que o algoritmo nunca decida em nenhuma execução.
- Significa que existem execuções em que ele não decide.
- Logo, ele não garante a terminação.

### Forma fraca de consenso usada na prova (slide 9)

A prova vale para a forma mais fraca, o que estende o resultado para todas as formas mais fortes:
- consenso binário: cada processo tem valor inicial 0 ou 1;
- um processo correto decide entrando em um estado de decisão;
- todos os processos corretos que decidem escolhem o mesmo valor;
- a prova exige apenas que algum processo decida ao menos uma vez (nem todos precisam decidir);
- tanto 0 quanto 1 têm que ser valores de decisão possíveis, o que elimina a solução trivial de decidir sempre o mesmo valor.

### Modelo formal (slides 10 a 14)

Processos (slide 10):
- P é um sistema assíncrono de N processos, com N maior ou igual a 2.
- Cada processo p tem um registrador de entrada x_p de um bit e um registrador de saída y_p com valores em {b, 0, 1}.
- O estado interno é composto pelos registradores, pelo program counter e por armazenamento interno.
- Os estados iniciais fixam valores para tudo, exceto o registrador de entrada.
- O registrador de saída começa em b (indefinido).
- Estados com y_p igual a 0 ou 1 são estados de decisão.
- p age deterministicamente segundo uma função de transição.
- A função de transição não pode mudar o registrador de saída depois da decisão. O registrador é write-once.
- O sistema P inteiro é especificado pelas funções de transição e pelos valores iniciais dos registradores de entrada.

Passo atômico (slide 11): um processo pode, em um passo, receber uma mensagem, fazer computação local e enviar um conjunto finito de mensagens.

Rede (slide 12): a rede é um conjunto de mensagens, o buffer.
- send(p, m): coloca a mensagem m endereçada a p no buffer.
- receive(p): remove alguma mensagem endereçada a p do buffer e devolve m (a mensagem foi entregue) ou devolve o marcador nulo e deixa o buffer intacto (atraso).
- Toda mensagem é eventualmente entregue se o destino fizer infinitas tentativas de recebimento. Mensagens podem ser atrasadas por tempo arbitrário e entregues fora de ordem.

Configuração, passo, evento (slides 13 e 14):
- Configuração: o estado interno de cada processo mais o conteúdo do buffer de mensagens.
- Configuração inicial: todos os processos em estados iniciais e buffer vazio.
- Um passo leva uma configuração a outra e é um passo primitivo de um único processo p.
- O passo tem duas fases: primeiro receive(p) sobre o buffer, obtendo m em M união {nulo}; depois, com base no estado de p e em m, p entra em um novo estado interno e envia um conjunto finito de mensagens.
- Como os processos são determinísticos, o passo é completamente determinado pelo par e = (p, m), chamado evento. O evento é o recebimento de m por p. Nota: o evento (p, nulo) sempre pode ser aplicado.
- e(C) é a configuração resultante. Dizemos que e pode ser aplicado a C.
- Schedule a partir de C: sequência finita ou infinita de eventos aplicáveis em sequência a partir de C. A sequência de passos associada é uma run.
- Se o schedule é finito, sigma(C) é a configuração resultante, dita alcançável a partir de C. Configuração alcançável a partir de alguma configuração inicial é acessível. Todas as configurações mencionadas na prova são acessíveis.

Correção do protocolo (slide 16):
- Uma configuração C tem valor de decisão v se algum processo está em estado de decisão com y_p igual a v.
- Um protocolo de consenso é parcialmente correto se: (1) nenhuma configuração acessível tem mais de um valor de decisão; (2) para cada v em {0, 1}, alguma configuração acessível tem valor de decisão v.
- Run admissível: no máximo um processo falho e todas as mensagens enviadas a processos não falhos são eventualmente recebidas.
- Run decisora: algum processo alcança um estado de decisão nessa run.
- P é totalmente correto apesar de uma falha se é parcialmente correto e toda run admissível é decisora.
- Teorema principal: todo protocolo parcialmente correto tem alguma run admissível que não é decisora.

Correção parcial e total de um algoritmo (slide 17):
- correção parcial: se o algoritmo termina, saindo de um estado onde as pré-condições valem, então as pós-condições valem (safety);
- correção total: o algoritmo termina e é parcialmente correto (safety mais liveness).

Valência de configurações (slide 19):
- Seja C uma configuração e V o conjunto de valores de decisão das configurações alcançáveis a partir de C.
- C é bivalente se |V| igual a 2: ainda não decidiu, os dois valores continuam alcançáveis.
- C é univalente se |V| igual a 1: a decisão já aconteceu.
- C é 0-valente ou 1-valente se é univalente e o valor de decisão é, respectivamente, 0 ou 1.

Outras definições:
- Duas configurações são vizinhas se uma resulta da outra em um passo (slide 23).
- Comutatividade: schedules que envolvem conjuntos disjuntos de processos não interagem (Lema 1, slide 15).

## Especificações e propriedades

As quatro propriedades de consenso (slide 4) separadas por natureza:

| Propriedade | Papel | FLP |
| --- | --- | --- |
| C2 Validity | safety, nada de valor inventado | preservada |
| C3 Integrity | safety, decide no máximo uma vez | preservada |
| C4 Agreement | safety, ninguém diverge | preservada |
| C1 Termination | liveness, todo correto decide | é o alvo do FLP |

A prova não ataca C2, C3 e C4. Ela mostra que C1 não pode ser garantida junto com as outras três no modelo assíncrono com uma falha. Nas execuções hostis construídas pela prova, o sistema nunca decide: as propriedades de safety valem trivialmente porque nada acontece.

As condições de correção parcial do artigo (slide 16) são a versão da safety usada na prova:
1. nenhuma configuração acessível tem mais de um valor de decisão (cobre agreement e integrity);
2. cada valor 0 e 1 aparece como decisão em alguma configuração acessível (cobre a não trivialidade, o análogo de validity).

A segunda condição é o que impede o protocolo preguiçoso de decidir sempre 0. A prova do Lema 2 depende dela: existem configurações iniciais 0-valentes e 1-valentes.

Note a diferença entre as condições do artigo e a especificação do livro. O artigo só exige que algum processo decida em cada execução admissível (slide 9), não que todos os corretos decidam. Mostrar impossibilidade para essa exigência mais fraca mostra impossibilidade para C1 como está no slide 4.

## Algoritmos

Este deck não apresenta algoritmo de consenso, pelo motivo óbvio. O que existe para apresentar é a prova e, nela, o escalonador adversarial que constrói a execução que não decide. O pseudocódigo abaixo é a construção da Seção 3 do artigo, na forma usada pelos slides 18 a 26.

### Lema 1: comutatividade (slide 15)

Enunciado: se a partir de C os schedules sigma_1 e sigma_2 levam a C_1 e C_2, e os conjuntos de processos que dão passos em sigma_1 e sigma_2 são disjuntos, então sigma_2 pode ser aplicado a C_1, sigma_1 pode ser aplicado a C_2, e os dois caminhos levam à mesma configuração C_3.

Explicação: nenhum dos dois schedules interfere no estado do outro, porque processos distintos não compartilham estado e as mensagens ficam no buffer. Isso permite trocar a ordem de passos de processos diferentes.

### Lema 2: existe configuração inicial bivalente (slide 20)

Passo a passo do argumento:
1. Chame duas configurações iniciais de adjacentes se diferem apenas no valor inicial x_p de um único processo p.
2. Suponha que não existe configuração inicial bivalente. Pela condição 2 da correção parcial, existe configuração acessível que decide 0 e existe configuração acessível que decide 1. Toda configuração acessível descende de uma inicial, então existem configurações iniciais 0-valente e 1-valente.
3. Duas configurações iniciais quaisquer se ligam por uma cadeia de configurações adjacentes, trocando um valor de entrada por vez. Percorrendo a cadeia entre a 0-valente e a 1-valente, existe um par de configurações adjacentes C0 (0-valente) e C1 (1-valente) que difere apenas no valor inicial do processo p.
4. Considere uma run decisora admissível a partir de C0 na qual p não dá nenhum passo. Essa run existe porque o protocolo tolera uma falha: p pode ser justamente o processo falho, e os outros precisam decidir.
5. A mesma sequência de eventos pode ser aplicada a C1, porque as duas configurações diferem apenas no estado interno de p, que não interfere nos demais.
6. As duas runs são indistinguíveis para todos os outros processos e terminam no mesmo valor decidido.
7. Se o valor é 1, então C0 é bivalente (de C0 se alcança uma decisão 1 e C0 já podia decidir 0). Se o valor é 0, C1 é bivalente. Contradição em qualquer caso.
8. Logo existe configuração inicial bivalente.

Uso da suposição de falha: a run decisora em que p não dá passos só pode ser invocada porque o protocolo tem que tolerar a falha de p. Sem isso, a exigência de terminação não diria nada sobre runs com p silencioso.

### Lema 3: pumping de eventos (slides 21 a 26)

Enunciado: seja C bivalente e e = (p, m) um evento aplicável a C. Seja W o conjunto das configurações alcançáveis a partir de C sem aplicar e, e seja D o conjunto das configurações e(E) com E em W, onde e é aplicável. Então D contém alguma configuração bivalente.

Leitura do enunciado: mesmo adiando o recebimento da mensagem m o quanto se quiser, existe um jeito de finalmente receber m e cair ainda em uma configuração bivalente. Isso permite ao escalonador entregar qualquer mensagem sem forçar a decisão.

Passo a passo do argumento:
1. Como e é aplicável a C e como mensagens podem ser atrasadas arbitrariamente, a mensagem m continua no buffer de toda configuração E alcançável de C sem aplicar e. Então e é aplicável a toda E em W, e é aplicável a C (slide 22).
2. Suponha, para contradição, que D não contém configurações bivalentes. Então toda configuração D em D é univalente (slide 22).
3. Como C é bivalente, existem configurações alcançáveis E0 (0-valente) e E1 (1-valente). Para cada i, ou E_i foi obtida sem aplicar e, e então F_i = e(E_i) está em D, ou e foi aplicado no caminho até E_i, e nesse caso existe F_i em D do qual E_i é alcançável. Nos dois casos F_i é i-valente, logo D contém configurações 0-valentes e 1-valentes (slide 23).
4. Por indução, existem configurações vizinhas C0 e C1 em W tais que D_i = e(C_i) é i-valente, para i igual a 0 e 1. Sem perda de generalidade, C1 = e'(C0), com e' = (p', m') (slide 23).
5. Caso p' diferente de p: e e e' são eventos de processos diferentes e comutam (Lema 1). Então D1 = e'(D0). Um passo a partir de uma configuração 0-valente não pode levar a uma configuração 1-valente, porque a decisão não muda. Contradição (slide 24).
6. Caso p' igual a p: os dois eventos são do mesmo processo p, e a comutatividade não vale. Tome sigma, uma run decisora finita a partir de C0 em que p não dá passos (existe porque p pode ser o único processo falho). Seja A = sigma(C0). Como sigma é decisora, A é univalente (slide 26).
7. Por comutatividade, sigma se aplica a D0 e a D1, levando a E0 = sigma(D0), que é 0-valente, e E1 = sigma(D1), que é 1-valente.
8. Ainda por comutatividade, e(A) = E0 e e(e'(A)) = E1. Ou seja, de A se alcança uma configuração 0-valente aplicando e, e uma configuração 1-valente aplicando e' e depois e.
9. Então A é bivalente, contradizendo o fato de A ser univalente por terminar uma run decisora. Contradição (slide 26).

Observação do artigo: qualquer run decisora a partir de uma configuração bivalente passa por um passo único que leva de bivalente a univalente. Esse é o evento crítico, o passo que fixa o valor da decisão. A prova mostra que o escalonador sempre consegue evitar esse passo.

### O escalonador adversarial: a execução que nunca decide

```
C := configuração inicial bivalente          // Lema 2
fila := ordem arbitrária dos N processos
buffer ordenado pelo tempo de envio, mais antigo primeiro

para sempre:
    p := primeiro processo da fila
    m := mensagem mais antiga endereçada a p no buffer de C, se existir; senão nulo
    e := (p, m)
    C := alguma configuração bivalente alcançável de C por um schedule que tem e como último evento   // Lema 3
    mover p para o fim da fila
```

Explicação passo a passo:
- Cada etapa começa em uma configuração bivalente, garantida pelo Lema 2 no início e pelo Lema 3 nas demais.
- O escalonador escolhe o próximo processo por fila circular. Assim todo processo dá infinitos passos em uma execução infinita.
- Ao escalonar p, o escalonador entrega a mensagem mais antiga endereçada a p. Se não há mensagem, p dá um passo com o marcador nulo, que é sempre aplicável.
- Cada mensagem é a mais antiga em algum momento, então cada mensagem é entregue em tempo finito. A run resultante é admissível: nenhum processo falha e toda mensagem enviada a processo correto (todos são corretos) é recebida.
- Nenhuma decisão é alcançada, porque cada etapa termina em configuração bivalente. Logo a run não é decisora.
- O teorema segue: nenhum protocolo parcialmente correto é totalmente correto apesar de uma falha (slide 16, Teorema 1).

### Tentativas ingênuas e por que falham

Vale conhecer os candidatos de algoritmo que não resistem, porque as sabatinas costumam pedir o contra-argumento.

```
// tentativa A: esperar todos os N valores
broadcast(meu valor)
esperar valores de todos os N processos
decidir o menor valor
```
Falha em liveness: se um processo crasha, os demais esperam para sempre. No modelo do FLP, mensagens para processo falho não precisam ser entregues e o processo não envia mais nada.

```
// tentativa B: decidir o primeiro valor que chegar
broadcast(meu valor)
decidir o primeiro valor recebido
```
Falha em agreement: a rede pode atrasar mensagens e entregar fora de ordem. Dois processos podem receber primeiros valores diferentes, cada um decide um valor. Nada no modelo impede isso.

```
// tentativa C: timeout e decidir pela maioria do que chegou
broadcast(meu valor)
esperar delta unidades de tempo
decidir o valor mais votado entre as mensagens recebidas
```
Falha em agreement: em um sistema assíncrono, delta não tem relação com o atraso real. Um processo pode expirar o timeout sem ter recebido uma mensagem que apenas atrasou, e decidir diferente dos demais. Aumentar delta não corrige: para qualquer delta existe um atraso maior compatível com o modelo. É esse buraco que a prova formaliza.

## Intuição e por quês

Slow versus dead. O argumento central é epistêmico: um processo não tem como saber se outro morreu ou está apenas lento, porque o modelo não dá nenhum limite de tempo. Qualquer regra do tipo "se não recebi nada em delta, considere morto" é uma aposta. No modelo assíncrono, alguma execução faz a aposta falhar, e a decisão sai errada.

Atraso de mensagens como ferramenta do adversário. O FLP não precisa de perda de mensagens nem de falha bizantina. O adversário só precisa atrasar mensagens (slide 27). Em particular, a mensagem e do Lema 3 pode ser adiada indefinidamente; a prova mostra que, mesmo assim, existe um momento seguro para entregá-la, ou seja, o atraso nunca força a decisão.

Por que uma única falha basta. O protocolo tem que ser correto para toda run admissível, e runs admissíveis incluem aquelas em que um processo fica em silêncio. A possibilidade de um processo silencioso entra na prova duas vezes: no Lema 2 e no Lema 3, caso p' igual a p, sempre para obter uma run decisora em que o processo p não dá passos. Sem essa suposição, a prova não fecha.

A run hostil não tem crash nenhum. A execução construída pelo escalonador mantém todos os processos corretos e entrega todas as mensagens. O que a torna não decisora é apenas a ordem de entrega. A impossibilidade nasce da combinação "tolerar uma falha possível" com "não poder distinguir falha de lentidão".

Por que o determinismo importa. O passo é uma função determinística do estado e da mensagem recebida (slide 10). É isso que permite falar de valência bem definida de uma configuração e de passos que "fixam" o valor decidido. Protocolos aleatorizados escapam do FLP justamente por não se encaixarem nessa definição, como o consenso de Ben-Or.

A própria especificação é fraca. A prova vale para consenso binário no qual basta algum processo decidir (slide 9). Isso simplifica a prova e fortalece o resultado. Não adianta trocar a especificação por uma mais fraca: qualquer versão mais forte de consenso herda a impossibilidade.

O que não é afetado. As propriedades de safety do consenso continuam alcançáveis no modelo assíncrono. Só a liveness cai. Por isso sistemas reais separam "segurança sem hipóteses de tempo" de "progresso sob hipóteses de tempo".

Detectores em vez de tempo. Os slides 29 e 30 propõem atacar o problema com detectores de defeitos: um elemento adicional que informa quais processos colapsaram e quais estão corretos, sem exigir precisão. Assim é possível raciocinar com propriedades axiomáticas, sem introduzir tempo na especificação de canais e processos. O preço é que a hipótese temporal fica embutida na implementação do detector.

Improbabilidade prática. Os slides 27 e 28 observam que as execuções que não terminam são muito improváveis na prática, mas existem. "Consenso impossível" quer dizer "nem sempre possível", não "nunca possível".

## Exemplos reais

Raft em etcd e Consul. A eleição de líder usa timeouts aleatórios. Se as mensagens atrasam além do timeout, o líder é derrubado e outro assume. A safety do Raft não depende de tempo; a liveness depende de o sistema ficar tempo suficiente sincronizado para o líder aparecer e replicar. Um período de atrasos imprevisíveis é o análogo prático da run hostil do FLP.

Paxos em Chubby e Spanner. Os acceptors persistem promessas e valores aceitos em armazenamento estável, então o protocolo tolera crash com recuperação. Um proposer estável (eleito por mecanismo de liderança, do tipo Omega) dá liveness. Sem sincronia parcial, o protocolo mantém safety e pode não avançar.

Bitcoin. Não tem eleição de líder clássica nem detector de falhas. Os mineradores fazem prova de trabalho e a cadeia mais longa define a ordem. A segurança assume limite de propagação de blocos (sincronia, ainda que folgada) e maioria de poder de hash honesto. A finalidade é probabilística: um bloco pode ser revertido em um reorg. Bitcoin não implementa consenso determinístico e por isso não contradiz o FLP; ele troca terminação garantida por terminação provável com profundidade de confirmações.

Two-phase commit. Um coordenador que crasha depois de alguns participantes terem votado deixa os demais bloqueados, porque não há como distinguir coordenador morto de coordenador lento. O protocolo preserva safety e perde liveness exatamente na fronteira do FLP.

Timeouts de TCP, keepalive e heartbeats. São detectores imperfeitos usados em toda RPC. Eles acusam processo lento como morto; a disciplina de projeto derivada do FLP é nunca tomar decisão permanente com base em um timeout.

Ben-Or e HoneyBadgerBFT. O consenso aleatorizado de Ben-Or usa moedas para quebrar a simetria que a prova do FLP explora; a aleatoriedade entra onde o determinismo era usado. HoneyBadgerBFT é um protocolo BFT assíncrono que usa moeda comum e não depende de timeouts para o acordo. Nos dois casos a terminação é com probabilidade 1, não garantida para toda execução.

## Conexões com outros módulos

Módulo 06 (sincronia e assincronia): formaliza os modelos de tempo usados aqui. O FLP é o divisor de águas entre o modelo assíncrono e os modelos com sincronia.

Módulo 08 (detectores de defeitos): os slides 29 e 30 apontam os detectores como a saída. A teoria de detecção de defeitos transforma "instantes de sincronia" em propriedades de completude e acurácia. O resultado clássico é que Omega, o detector de líder eventual, é suficiente para o consenso.

Módulo 09 (modelo de sistema): o conjunto de suposições do FLP (processo crash-stop, links perfeitos, assincronia, nenhum detector) corresponde ao modelo fail-silent. É o modelo mais fraco da lista do módulo 09.

Módulo 11 (consenso): define consenso, consenso uniforme e as variações. A prova do FLP restringe o que pode ser prometido em cada variação.

Módulo 12 (Paxos e Raft): são as respostas de engenharia. Safety incondicional, liveness com sincronia parcial e detector de líder eventual.

Módulo 13 (variações de consenso): consenso aleatorizado e o uso de moedas para escapar do Lema 3.

Módulo 14 (PBFT): falha bizantina em vez de crash. A impossibilidade assíncrona vale também no caso bizantino; a solução usa sincronia parcial e autenticação.

Módulo 10 (broadcast): difusão confiável é realizável no mesmo modelo assíncrono em que o consenso é impossível, porque agreement sobre a entrega de uma mensagem não exige decidir em meio a propostas conflitantes. Serve como contraste.

## Pegadinhas e erros comuns

- "FLP diz que consenso é impossível." Falta o contexto: impossível para protocolos determinísticos, em sistema assíncrono, com até uma falha de parada, e apenas quanto à terminação.
- "O resultado depende de perda de mensagens." Não. O sistema de mensagens é confiável e entrega cada mensagem exatamente uma vez (slide 8). Só o atraso é livre.
- "Com um só processo falho, basta esperar mais." Não existe "mais" em um sistema sem limite de atraso. Para qualquer espera existe uma execução com atraso maior.
- "O FLP exige que um processo realmente falhe." A run construída não tem falha alguma. A prova usa a possibilidade de falha para exigir runs decisoras em que um processo fica em silêncio.
- "A decisão pode ser alterada depois." Não. O registrador de saída é write-once (slide 10) e a run hostil simplesmente nunca decide.
- "Bivalente significa que já decidiu dois valores." Bivalente significa que os dois valores continuam alcançáveis a partir dali; nada foi decidido (slide 19).
- "Univalente e decidida são a mesma coisa." Univalente é o que se observa do ponto de vista de uma configuração: apenas um valor de decisão é alcançável. A decisão pode já ter acontecido ou estar a caminho.
- "Timeout resolve o FLP." Um timeout só é correto se houver limite de tempo. Sem limite, ele acusa processos lentos como mortos e pode causar duas decisões diferentes.
- "FLP vale com falha bizantina." O artigo assume crash. A extensão existe, mas não está nos slides e não deve ser atribuída ao paper.
- "C1 já estava garantida pelas outras propriedades." C1 é liveness e é exatamente a propriedade sacrificada; C2, C3 e C4 são safety.
- "Sincronia parcial torna o FLP irrelevante." Ela torna possível restaurar liveness, mas só depois de o sistema entrar no regime sincronizado. Antes disso, a execução pode parecer a run do FLP.
- "Consenso impossível significa que ninguém decide." Significa nem sempre possível (slide 28). As execuções que decidem são a maioria na prática.
- "Aleatoriedade viola a especificação de consenso." Protocolos aleatorizados entregam a abstração com probabilidade alta e terminação com probabilidade 1, um enfraquecimento explícito da garantia.

## Resumo de bolso

- FLP: nenhum protocolo determinístico de consenso é totalmente correto em sistema assíncrono que tolere uma falha de parada (slides 5, 8 e 16).
- O artigo considera crash, canal confiável, atraso arbitrário, nenhum detector, N maior ou igual a 2 (slides 8 e 10).
- A prova vale para consenso binário em que basta algum processo decidir (slide 9). Forma fraca implica impossibilidade nas formas fortes.
- Configuração: estados dos processos mais buffer. Evento: par (processo, mensagem recebida). Schedule: sequência de eventos; run: sequência de passos (slides 13 e 14).
- Lema 1: schedules de processos disjuntos comutam (slide 15).
- Lema 2: existe configuração inicial bivalente (slide 20).
- Lema 3: de uma configuração bivalente, qualquer evento pode ser aplicado por último sem sair da zona bivalente (slides 21 a 26).
- Escalonador: fila circular, entrega a mensagem mais antiga, mantém bivalência. A run é admissível e nunca decide (slides 16 e 26).
- Safety sobrevive, liveness morre. O que cai é C1 Termination (slides 4 e 17).
- Bivalente: os dois valores ainda alcançáveis. Univalente: um só. 0-valente e 1-valente: valor fixado (slide 19).
- A impossibilidade vem da indistinguibilidade entre processo lento e processo morto (slide 8).
- Detectores de defeitos e modelos com sincronia são as duas saídas práticas. O FLP não proíbe consenso, proíbe consenso sem hipóteses adicionais (slides 27 a 30).

## Perguntas de autoavaliação

Cada pergunta tem resposta curta logo abaixo.

1. Enuncie o resultado FLP em uma frase.
   R: Não existe protocolo determinístico de consenso totalmente correto em sistema assíncrono que tolere uma falha de parada, ou seja, toda solução tem execuções admissíveis que não terminam.

2. Quais falhas o artigo considera?
   R: Falhas de parada (crash), uma no máximo. Falhas bizantinas estão fora.

3. O que o artigo assume sobre o sistema de mensagens?
   R: Confiável, sem perda e sem corrupção, com entrega de cada mensagem exatamente uma vez, podendo atrasar por tempo arbitrário e entregar fora de ordem (slide 8).

4. O que o FLP não afirma?
   R: Não afirma que o algoritmo nunca decide, nem que safety é impossível. Afirma que existem execuções (admissíveis) que não decidem e que, por isso, a terminação não é garantida (slide 6).

5. Defina configuração bivalente e univalente (slide 19).
   R: Bivalente: os dois valores de decisão continuam alcançáveis (|V| = 2). Univalente: apenas um valor é alcançável (|V| = 1); se é 0, 0-valente, se é 1, 1-valente.

6. O que é um evento na prova? Por que o passo é determinado por ele?
   R: Evento é o par (p, m), recebimento de m por p. Os processos são determinísticos, então estado e mensagem determinam o novo estado e as mensagens enviadas (slide 13).

7. Enuncie o Lema 1 e diga para que ele serve.
   R: Schedules com conjuntos disjuntos de processos comutam e levam à mesma configuração. Serve para trocar a ordem de passos de processos diferentes na análise de casos do Lema 3 (slide 15).

8. Enuncie o Lema 2 e a ideia da prova.
   R: Existe configuração inicial bivalente. Se não existisse, haveria configurações iniciais vizinhas 0-valente e 1-valente diferindo só no valor de um processo p; a run decisora em que p não dá passos é indistinguível para os demais e decidiria o mesmo valor nos dois casos, criando uma configuração bivalente (slide 20).

9. Onde a possibilidade de falha é usada na prova?
   R: No Lema 2 e no Lema 3, caso p igual a p', para obter uma run decisora em que um processo escolhido não dá passos. O protocolo precisa decidir mesmo se esse processo falhou.

10. Enuncie o Lema 3 com suas palavras.
    R: Se C é bivalente e o evento e é aplicável a C, então existe configuração bivalente alcançável a partir de C aplicando e como último evento (slides 21 a 26).

11. Explique a contradição no caso p' diferente de p do Lema 3.
    R: e e e' comutam, logo D1 = e'(D0). Um passo a partir de configuração 0-valente não pode produzir configuração 1-valente. Contradição (slide 24).

12. Explique a contradição no caso p' igual a p do Lema 3.
    R: Toma-se run decisora sigma a partir de C0 sem passos de p. A = sigma(C0) é univalente. Por comutatividade, A alcança E0 (0-valente) via e e E1 (1-valente) via e' seguido de e. Logo A é bivalente, contradição (slide 26).

13. Por que a run construída pelo escalonador é admissível?
    R: A fila circular dá infinitos passos a todo processo e toda mensagem é a mais antiga em algum momento, sendo entregue. Nenhum processo falha, então a exigência de no máximo um falho vale e todas as mensagens a corretos são recebidas (slide 16 e artigo, Seção 3).

14. Onde o atraso arbitrário de mensagens é essencial?
    R: Permite que e seja aplicável a toda configuração alcançada sem aplicar e, porque a mensagem continua no buffer, e permite ao escalonador adiar qualquer entrega indefinidamente.

15. Onde o determinismo é essencial?
    R: Na definição de passo como função determinística de (p, m), que sustenta valência, comutatividade e a análise de casos. Protocolos aleatorizados escapam do resultado.

16. O que muda com sincronia parcial?
    R: Passam a existir limites de tempo válidos a partir de um instante de estabilização (GST). Timeouts se tornam eventualmente corretos e o consenso determinístico volta a ser implementável. O FLP corresponde a uma execução que nunca entra em regime sincronizado.

17. Por que a prova usa a forma mais fraca de consenso?
    R: Porque a impossibilidade para a forma fraca (binária, um processo decide) implica a impossibilidade para todas as formas mais fortes (slide 9).

18. Como sistemas reais convivem com o FLP?
    R: Mantêm safety sem hipóteses de tempo e condicionam a liveness a sincronia parcial, detectores de líder eventual, ou usam aleatoriedade com garantias probabilísticas.
