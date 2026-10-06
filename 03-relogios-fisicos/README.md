# Módulo 03 - Relógios físicos e sincronização

## O que este módulo cobre

Material dos slides 2 (Tempo: Sincronização de relógios), páginas 1 a 26. O módulo explica por que relógios de computadores diferentes não marcam o mesmo tempo, como medir e limitar esse desvio, e quais algoritmos aproximam os relógios entre si ou dos padrões de tempo civil.

Tópicos cobertos:

- relógio de hardware: oscilador, contador, tick (slide 4);
- deriva de cristal, taxa de desvio rho, relógio rápido e lento (slides 5 a 7);
- desvio máximo entre relógios e regra de ressincronização (slide 8);
- ajuste de relógio sem voltar no tempo (slide 9);
- sincronização interna e externa (slide 10);
- servidor passivo (Cristian), servidor ativo, Berkeley, média global e média local (slides 11 a 17);
- algoritmo simples e algoritmo de média com limites de desvio (complemento teórico);
- TAI, UTC, segundos bissextos, sinais de rádio e GPS (slide 18);
- NTP (slides 19 a 23);
- TrueTime do Spanner (slides 24 a 26).

## Conceitos e definições

### Relógio de hardware (slide 4)

Um relógio de computador tem três partes (slide 4):

- oscilador de cristal, que oscila em frequência fixa;
- contador decrementado a cada pulso do oscilador; quando chega a 0 gera uma interrupção;
- registrador de armazenamento, usado para recarregar o contador toda vez que ele chega a 0.

Cada interrupção é um clock tick. O software lê a contagem de ticks e a converte em tempo. Todo o resto do módulo decorre de um fato: o cristal é estável, mas cristais diferentes oscilam em frequências ligeiramente diferentes (slide 5).

### Deriva (drift) e taxa de desvio

A diferença de frequência entre cristais é pequena e ainda assim acumula. O slide 6 dá a ordem de grandeza: até 1 segundo de diferença a cada 1.000.000 de segundos, ou seja 1 segundo a cada 11,6 dias. Por isso o relógio precisa ser ressincronizado periodicamente (slide 6).

Notação do slide: t é o tempo real e C_p(t) é o tempo marcado pelo relógio do processo p. Se todos os relógios fossem perfeitos, C_p(t) = t para todo p e todo t, e idealmente dC/dt = 1 (slide 6).

Como isso não acontece, define-se r, a taxa máxima de desvio, tal que (slide 6):

```
(1 - r) <= dC/dt <= (1 + r)
```

- dC/dt = 1: relógio perfeito;
- dC/dt > 1: relógio rápido;
- dC/dt < 1: relógio lento (slide 7).

Neste material, uso a notação padrão rho no lugar do r dos slides e delta no lugar do s dos slides. São exatamente as mesmas quantidades.

### Skew, desvio e sincronização

Dois relógios estão sincronizados se a diferença entre eles não passa de uma constante definida, chamada s nos slides (slide 9). Essa diferença é o skew. Skew é um valor instantâneo; deriva é a taxa com que o skew cresce.

Se dois relógios derivam em direções opostas, depois de um intervalo delta_t desde a última sincronização o desvio máximo entre eles é (slide 8):

```
2 * rho * delta_t
```

Para garantir que o desvio nunca passe de delta, é preciso ressincronizar dentro de:

```
2 * rho * delta_t < delta   =>   delta_t < delta / (2 * rho)
```

Exemplo do slide 8: se o desvio aceitável é 1 unidade de tempo e r = 0,005 (5 unidades de tempo a cada 1000), então ressincronizar a cada 1 / (2 * 0,005) = 100 unidades de tempo. O exemplo usa r = 0,005 para facilitar a conta, muito acima do valor de cristais reais.

### Ajuste de relógio (slide 9)

Duas regras de correção aparecem no slide 9:

- relógios nunca devem voltar no tempo nem dar saltos muito grandes;
- ajusta-se aumentando ou diminuindo a velocidade do relógio. Exemplo: se a interrupção adiciona 8 ms, pode adicionar 9 ms ou 7 ms.

Essa é a diferença entre slew (ajuste gradual da frequência) e step (salto no valor).

### Sincronização interna e externa (slide 10)

- Interna: a noção de tempo é derivada dos relógios envolvidos. O objetivo é deixar os relógios próximos uns dos outros.
- Externa: a noção de tempo é injetada no sistema, vinda de fora. O objetivo é deixar os relógios próximos de um padrão externo.

A distinção corresponde a precisão (quão próximos os relógios estão entre si) e exatidão (quão próximos estão do tempo de referência). Um conjunto de relógios pode ser internamente coerente e externamente errado em horas.

## Especificações e propriedades

### Propriedades de um serviço de sincronização

- Precisão limitada: existem delta e um instante de referência t tais que |C_p(t) - C_q(t)| <= delta para todos os processos p e q. Formalização usual do livro (cap. 3): relógios delta-sincronizados internamente.
- Exatidão limitada: existe epsilon tal que |C_p(t) - UTC(t)| <= epsilon, o que corresponde à sincronização externa.
- Taxa limitada: (1 - rho) <= dC/dt <= (1 + rho) para todo instante (slide 6). O livro chama esses relógios de rho-bounded.
- Monotonicidade: C(t2) > C(t1) para t2 > t1. O slide 9 proíbe que o relógio volte no tempo, porque programas usam leituras de relógio para medir intervalos e ordenar eventos.
- Saltos pequenos: a correção muda a velocidade, não o valor (slide 9).
- Tolerância a relógios defeituosos: um relógio com comportamento arbitrário não pode arrastar a média do sistema. Berkeley e as variações da média global descartam valores fora de um intervalo aceitável (slides 15 e 16).

### Condições para sincronizar

Não existe limite de erro sem alguma suposição sobre o sistema. Para sincronizar são necessárias:

- limite de deriva: rho conhecido, como no slide 6;
- limite de atraso: tempo máximo (ou mínimo) de entrega das mensagens. O slide 11 assume ida e volta iguais e tempo de serviço 0; o slide 12 contabiliza o tempo de serviço I; o slide 14 usa um tempo aproximado de propagação Ta;
- saber quando ressincronizar: delta_t < delta / (2 * rho), do slide 8.

Sem limite de atraso, o erro da estimativa pode ser arbitrariamente grande, porque nada limita o tempo que uma mensagem passa no caminho. Com deriva limitada e atraso limitado, existe um limite determinístico para o desvio entre relógios. Esse resultado vem de Lamport e Melliar-Smith (1985) e é o que dá base aos algoritmos simples e de média.

## Algoritmos

### Servidor passivo: Cristian (slides 11 e 12)

O servidor espera ser perguntado. O cliente envia hora=? em T0, o servidor responde hora=T, onde T é o instante no servidor, e o cliente recebe a resposta em T1 (slide 11).

```
cliente:
    T0 = leitura do relogio local
    envia (HORA_REQ)
    recebe (HORA_REP, T)          # T e o instante no servidor
    T1 = leitura do relogio local
    novo_horario = T + (T1 - T0) / 2
```

Passo a passo:

1. T1 - T0 é o tempo total de ida e volta medido no relógio do cliente.
2. A metade desse tempo é a estimativa do tempo de ida.
3. T + metade é a hora estimada do servidor no instante da recepção.
4. O cliente acerta o relógio para esse valor.

O slide 11 deixa explícitas as hipóteses: tempo de tráfego do request igual ao tempo de tráfego do reply e tempo de serviço igual a 0. O slide 12 relaxa a segunda hipótese. Se o servidor leva I unidades de tempo para processar a solicitação:

```
novo_horario = T + (T1 - T0 - I) / 2
```

Análise do erro. Seja T_round = T1 - T0 e min o menor tempo possível de transmissão em um sentido. A hora do servidor no instante em que a resposta chega ao cliente está entre T + min e T + (T_round - min). A estimativa T + T_round / 2 fica, no pior caso, a (T_round / 2 - min) do valor real. Consequência prática: quanto menor o tempo de ida e volta medido, menor o erro possível. O limite superior do erro é conhecido pelo próprio cliente.

Múltiplas medidas (slide 13). O método de Cristian (o slide escreve Christian, 1989) faz várias medidas de T0 e T1, descarta as medidas acima de um limite por serem não confiáveis, calcula a média das restantes e usa metade do valor como correção. A variante do slide 13 é mais direta: a medida com menor T0 - T1 é a mais próxima do ideal e é a que deve ser usada. As duas ideias atacam o mesmo problema: um atraso anormalmente grande em uma amostra envenena a estimativa.

### Servidor ativo (slide 14)

O servidor difunde o valor da hora T para todos periodicamente. Cada computador conhece o tempo aproximado de propagação Ta e se ajusta para T + Ta (slide 14).

```
servidor, a cada periodo:
    broadcast(HORA, T)

cliente:
    ao receber (HORA, T):
        C = T + Ta
```

Problema apontado no slide: se a mensagem chega muito tarde em um nodo por problema de transmissão, o nodo se ajusta a um valor errado. Não há o que o receptor possa fazer para distinguir um atraso grande de um relógio adiantado, porque o atraso de ida não é observável em uma mensagem unidirecional.

### Berkeley (slide 15)

Variação do servidor ativo, com o servidor tomando a iniciativa de perguntar:

```
mestre, a cada periodo:
    para cada escravo i: envia (PEDIDO_HORA)
    recebe de cada i a hora H_i, com o instante de chegada
    para cada i: D_i = H_i - valor_mestre corrigido pelo atraso conhecido ate i
    descarta D_i fora do intervalo aceitavel
    media = media dos D_i restantes
    para cada i: envia (AJUSTE, media - D_i)
    ajusta o proprio relogio pela media
```

Pontos do slide 15:

- o servidor conhece o tempo de propagação de cada computador até ele;
- com os valores em mãos, calcula a média e informa a cada computador a diferença do relógio dele em relação à nova média;
- só entram na média relógios que não diferem mais de um certo intervalo, o que elimina relógios errados que poderiam causar grande efeito no horário global.

### Média global distribuída (slide 16)

Não existe servidor. Cada processo difunde o valor do seu relógio em um instante T0 + i * R, onde T0 é um valor combinado no passado, i é o índice do intervalo e R é o tamanho do intervalo de sincronização (slide 16).

```
processo p:
    no inicio do intervalo T0 + i*R:
        broadcast(HORA, C_p)
        esperar T unidades de tempo, guardando cada mensagem (q, H_q)
        com o instante local de recepcao
    para cada mensagem recebida (q, H_q):
        D_q = C_p(instante_de_recepcao) - H_q
    diff = media(D_q)
    C_p = C_p + diff
```

O slide 16 exige um sistema de broadcast, o que limita o algoritmo a redes pequenas (slide 17). A variação citada no slide 16 é o descarte de valores fora de um limite aceitável, altos ou baixos.

### Média local (slide 17)

Cada processo troca informações apenas com os vizinhos e calcula o novo horário a partir dos valores recebidos deles (slide 17). Não precisa de broadcast nem de conhecer todos os processos, então escala para redes maiores. O preço é a convergência mais lenta: a informação de tempo se propaga por salto e a rede precisa ser conectada.

### Algoritmo simples e algoritmo de média (complemento)

Os slides 8 e 9 dão a matemática, mas não dão o nome desses algoritmos. A teoria padrão (Lamport e Melliar-Smith, 1985) trata assim:

Algoritmo simples. Em um sistema síncrono, cada processo difunde seu relógio a cada intervalo delta_t e os demais acertam o relógio para o valor recebido mais o atraso conhecido. Como o atraso de difusão é limitado e conhecido, o erro residual é dominado pela deriva acumulada desde a última troca. Com dois relógios derivando em direções opostas, o skew máximo fica 2 * rho * delta_t, o mesmo resultado do slide 8. A ressincronização precisa ocorrer a cada delta / (2 * rho) para manter o skew abaixo de delta.

Algoritmo de média. Cada processo calcula a média dos valores (ou a média das diferenças, como no slide 16) em vez de copiar um único valor. A média reduz o peso de qualquer relógio individual e aproxima o conjunto do valor central. O limite exato depende do modelo de deriva; o efeito garantido é que um único relógio extremo não determina o resultado, desde que os outliers sejam descartados.

Enquanto o algoritmo simples faz todos os relógios seguirem um valor, o algoritmo de média faz todos os relógios convergirem para um ponto comum. Nos dois casos, o limite de erro depende do intervalo entre sincronizações e de rho.

## Intuição e por quês

Por que 2 * rho e não rho. O desvio de um relógio para o tempo real cresce no máximo rho * delta_t. Dois relógios derivando em sentidos opostos se afastam no dobro da velocidade, daí 2 * rho * delta_t (slide 8). O pior caso é esse, e é ele que dimensiona o intervalo de ressincronização.

Por que ressincronizar. A deriva não desaparece; ela só pode ser zerada em um instante. Depois disso o erro volta a crescer linearmente. O intervalo delta / (2 * rho) é a validade de cada sincronização.

Por que a simetria importa. O cliente mede apenas a soma dos dois tempos de tráfego. Com a suposição de ida igual à volta, cada lado fica com T_round / 2. Se a volta é muito mais lenta que a ida, o relógio é ajustado para trás do valor correto em aproximadamente metade da assimetria. Essa suposição é o ponto fraco do servidor passivo, e é o que motiva timestamps de hardware no PTP.

Por que o mínimo de T_round funciona. O erro da estimativa é limitado por T_round / 2 - min. Como min é fixo, a amostra com o menor T_round tem o menor limite de erro. Filtrar amostras ruins não é otimização, é parte do algoritmo (slide 13).

Por que descartar outliers. Um relógio com defeito tem comportamento arbitrário e pode estar horas fora do valor correto. Uma média com um valor desses se desloca para o valor errado para todo o sistema. Berkeley limita a média aos relógios dentro de um intervalo (slide 15), e a média global descarta valores fora de limite (slide 16).

Por que não existe sincronização perfeita. O slide 3 dá o argumento de Coulouris: não existe um tempo absoluto e global ao qual recorrer, e não há como carimbar eventos em nodos diferentes com precisão suficiente para saber se ocorreram na mesma ordem ou ao mesmo tempo. Somam-se a isso: atrasos de comunicação desconhecidos e assimétricos, serviço com duração variável no servidor, deriva entre sincronizações, granularidade finita do oscilador e o tempo que o próprio ajuste consome. O que existe é erro limitado por um valor conhecido, não erro zero.

Por que ajustar a velocidade em vez de saltar. Um salto para trás quebra qualquer programa que mediu intervalo por diferença de leituras de relógio, e pode fazer um evento parecer anterior a outro já observado. O slide 9 resolve isso mudando a frequência do relógio por um tempo.

## Exemplos reais

- UTC e TAI (slide 18). Relógios atômicos derivam cerca de 1 parte em 10^13. O segundo padrão, desde 1967, é definido como 9.192.631.770 períodos da transição entre os dois níveis hiperfinos do estado fundamental do Césio-133. O tempo atômico e o tempo astronômico saem de compasso porque a rotação da Terra desacelera, então o UTC insere (ou, mais raramente, remove) segundos bissextos. Sinais de UTC são transmitidos por estações de rádio e satélites. O slide 18 cita precisão de 0,1 a 10 ms para estações terrestres e cerca de 1 microssegundo para sinais GPS.
- NTP (slides 19 a 23). Instanciação direta do servidor passivo. Um par de mensagens troca T1 (envio do cliente), T2 (recepção no servidor), T3 (resposta do servidor) e T4 (recepção no cliente). O offset estimado é theta = ((T2 - T1) + (T3 - T4)) / 2 e o atraso de ida e volta é RTT = (T4 - T1) - (T3 - T2). O cliente combina várias amostras e vários servidores: filtra por plausibilidade, seleciona por RTT e disciplina o relógio com ajuste de frequência. Precisões citadas no slide 20: dezenas baixas de milissegundos em WANs, abaixo de 1 ms em LANs e abaixo de 1 microssegundo com fonte de tempo precisa, como oscilador de césio ou receptor GPS. O slide 23 resume: servidores primários (stratum 1) sincronizados a padrões nacionais por rádio, satélite e modem; servidores secundários (stratum 2 em diante) sincronizados aos primários de forma hierárquica; modos master/slave, simétrico e multicast; confiabilidade por servidores redundantes e caminhos diversos; algoritmos que reduzem jitter, mitigam múltiplas fontes e evitam servidores com defeito; o relógio do sistema é disciplinado em tempo e frequência por um algoritmo adaptativo que responde a jitter da rede e wander do oscilador. O slide 21 cita 10 a 20 milhões de servidores e clientes NTP implantados, com mais de 230 servidores primários na Internet.
- PTP, IEEE 1588. Protocolo de sincronização para redes locais com timestamping em hardware. Um mestre e escravos trocam mensagens de sincronização e de medição de atraso, e o hardware marca os instantes de envio e recebimento. O resultado é precisão em submicrossegundos em redes locais, ordens de grandeza melhor que o NTP sobre Ethernet comum. É usado em automação industrial, telecomunicações e mercado financeiro. A conexão com o módulo: o timestamping de hardware ataca justamente a incerteza de atraso e a assimetria que o slide 11 assume resolvidas.
- GPS. Satélites carregam relógios atômicos e transmitem sinais de tempo. O slide 18 cita precisão da ordem de 1 microssegundo para o sinal recebido. Receptores com saída de pulso por segundo (PPS) e osciladores disciplinados por GPS chegam bem abaixo disso, na faixa de dezenas de nanossegundos. O GPS é a fonte de stratum 0/1 típica do NTP.
- TrueTime do Spanner (slides 24 a 26). Em vez de expor um instante, expõe um intervalo TTinterval com incerteza limitada, cujos extremos são do tipo TTstamp. TT.now() devolve um intervalo que contém garantidamente o tempo absoluto no momento da chamada (slide 26). A época é análoga ao tempo UNIX com smearing de segundos bissextos (slide 26). O sistema usa a incerteza explicitamente: transações esperam a incerteza passar antes de considerar um instante confirmado (commit-wait), e leituras usam o intervalo para decidir a ordem. O texto do slide 26 está truncado no material fonte, mas a ideia central está registrada: em vez de fingir precisão, o sistema publica o limite do próprio erro.
- Relógios monotônicos em sistemas operacionais. CLOCK_REALTIME segue o tempo civil, pode ser ajustado por NTP e pode andar para trás. CLOCK_MONOTONIC nunca anda para trás e serve para medir intervalos, mas não diz nada sobre a hora do dia e não é comparável entre máquinas. É a distinção do slide 9 (não voltar no tempo) materializada no sistema operacional.
- Slew contra step. O ntpd e o chronyd ajustam com slew quando o desvio é pequeno e fazem step quando o desvio é grande. O limiar típico do ntpd é 128 ms. O slew preserva a monotonicidade; o step corrige rápido e quebra a monotonicidade. É a escolha que o slide 9 descreve em termos de ajustar a velocidade do relógio.
- Aplicações que precisam de tempo preciso (slide 22). Journaling e logging de transações em banco distribuído, ordens de compra e venda no mercado, carimbos de tempo com certificação criptográfica, controle de tráfego aéreo, programação de rádio e TV, detecção de intrusos, sincronização multimídia em teleconferência, ordenação de eventos em simulação interativa, monitoramento de rede, detecção precoce de equipamento com falha, engenharia de tráfego com serviços diferenciados e jogos distribuídos.

## Conexões com outros módulos

- Módulo 04 (relógios lógicos). Quando não há relógio físico confiável, a ordenação de eventos se faz por contadores e relações causais, sem tempo real. O módulo 04 responde à primeira parte do slide 3: ordenar sem tempo global.
- Módulo 06 (sincronia e assincronia). O algoritmo de Cristian e o NTP só têm limite de erro porque existem limites de atraso. Sem eles, o erro fica indefinido. O modelo de tempo é a fronteira entre os dois módulos.
- Módulo 05 (estados globais). Snapshot e corte consistente usam ordem de eventos, não a hora dos relógios físicos.
- Módulo 07 (FLP) e 08 (detectores de defeitos). Sincronização e deriva limitada são exemplos concretos de suposição temporal; os detectores de defeitos resumem o que o sistema supõe sobre tempo.
- Módulo 12 (Paxos e Raft). Liveness de Raft depende de timeouts calibrados; relógios que saltam ou que derivam demais afetam eleições e leases.
- Módulo 09 (modelo de sistema). O módulo 03 fornece os fatos físicos que fundamentam o eixo temporal do modelo.

## Pegadinhas e erros comuns

- Confundir deriva com skew. Deriva é a taxa (dC/dt fora de 1); skew é a diferença instantânea entre dois relógios. O primeiro é causa, o segundo é efeito.
- Usar apenas rho na conta do intervalo. O pior caso envolve dois relógios e vale 2 * rho, não rho (slide 8).
- Esquecer o atraso da mensagem no orçamento de erro. Mesmo com relógios perfeitos, um atraso assimétrico produz erro de sincronização.
- Achar que (T1 - T0) / 2 mede o atraso de ida. Ele mede metade do tempo total observado, e só coincide com o atraso de ida se a rede for simétrica e o servidor não gastar tempo.
- Trocar o papel de servidor passivo e servidor ativo. No passivo, o cliente pergunta (slides 11 a 13). No ativo, o servidor difunde (slide 14).
- Em Berkeley, supor que o mestre é confiável por ser mestre. O slide 15 descarta relógios fora de um intervalo, e o mestre também pode ser o valor errado.
- Ler o slide 10 como se as duas sincronizações fossem sinônimos. Interna garante coerência entre os relógios; externa garante aderência ao padrão. Uma não implica a outra.
- Tratar o NTP como precisão de milissegundos em qualquer cenário. O slide 20 separa as faixas: dezenas de milissegundos em WAN, submilissegundo em LAN, submicrossegundo com fonte precisa.
- Achar que relógio de computador é monotônico por natureza. CLOCK_REALTIME não é, e um step do NTP pode movê-lo para trás.
- Usar tempo de relógio de parede para medir duração de operações. Medição de intervalo pede relógio monotônico.
- Ignorar segundos bissextos. O UTC não é uniforme; o TrueTime usa smearing justamente para lidar com isso (slide 26).
- Supor que o TrueTime devolve um instante. Ele devolve um intervalo com incerteza limitada (slide 26), e é a incerteza que torna o resultado correto.
- Ajustar o relógio para o valor estimado sem olhar para o erro máximo conhecido. A estimativa só é aceitável quando o limite do erro é menor que a precisão exigida pela aplicação.
- Esquecer que a mensagem difundida em atraso quebra o servidor ativo. O slide 14 aponta o problema e não oferece solução no receptor: em uma mensagem unidirecional, o atraso de ida não é observável.

## Resumo de bolso

- Relógio de hardware: cristal, contador, registrador, tick (slide 4).
- Cristais diferentes oscilam diferente; a diferença acumula (slide 5). Ordem citada: 1 s a cada 10^6 s, ou 1 s em 11,6 dias (slide 6).
- Modelo: (1 - rho) <= dC/dt <= (1 + rho) (slide 6). Rápido se dC/dt > 1, lento se dC/dt < 1 (slide 7).
- Sincronizados: diferença menor ou igual a delta (slide 9).
- Pior caso de afastamento: 2 * rho * delta_t (slide 8).
- Ressincronizar a cada delta / (2 * rho) (slide 8).
- Nunca voltar no tempo; ajustar a velocidade, não saltar (slide 9).
- Interna deriva dos relógios do sistema; externa injeta referência (slide 10).
- Cristian: novo horario = T + (T1 - T0) / 2, com serviço nulo (slide 11); com serviço I, T + (T1 - T0 - I) / 2 (slide 12); erro limitado por T_round / 2 - min (complemento).
- Cristian com várias amostras: descartar as piores, usar a média ou a amostra de menor ida e volta (slide 13).
- Servidor ativo: C = T + Ta, frágil a atrasos (slide 14).
- Berkeley: servidor pergunta, calcula média, descarta outliers, informa o ajuste a cada um (slide 15).
- Média global: broadcast em T0 + i * R, espera T, média das diferenças (slide 16). Média local: só vizinhos, escala melhor (slide 17).
- Externo: TAI, UTC, segundos bissextos, estações de rádio e GPS (slide 18). NTP é a instanciação em rede (slides 19 a 23). TrueTime é incerteza explícita (slides 24 a 26).

## Perguntas de autoavaliação

1. Quais são as três partes de um relógio de computador e o que cada uma faz?
Resposta: oscilador de cristal, contador decrementado a cada pulso e registrador que recarrega o contador quando ele zera; cada interrupção é um tick (slide 4).

2. Por que relógios de cristal derivam mesmo sem falha?
Resposta: cada cristal oscila em sua própria frequência fixa; cristais diferentes diferem entre si, e a diferença acumula (slides 5 e 6).

3. O que diz a equação de rho?
Resposta: (1 - rho) <= dC/dt <= (1 + rho). rho limita o quanto a taxa do relógio pode se afastar de 1 (slide 6).

4. Qual é o desvio máximo entre dois relógios que derivam em direções opostas após delta_t?
Resposta: 2 * rho * delta_t (slide 8).

5. Com delta tolerado de 1 unidade de tempo e rho = 0,005, de quanto em quanto tempo ressincronizar?
Resposta: a cada 100 unidades de tempo, de 1 / (2 * 0,005) (slide 8).

6. Por que o slide proíbe que o relógio volte no tempo?
Resposta: programas comparam leituras e medem intervalos com o relógio; andar para trás ou dar salto grande corrompe essas medidas e a ordem dos eventos (slide 9).

7. Qual a diferença entre sincronização interna e externa?
Resposta: interna deriva a noção de tempo dos relógios do próprio sistema; externa injeta uma referência de fora, como UTC (slide 10).

8. Qual a diferença entre exatidão e precisão?
Resposta: exatidão mede a distância ao padrão externo; precisão mede a distância entre os relógios do sistema. Sincronização externa ataca exatidão; interna, precisão.

9. Escreva a fórmula do servidor passivo sem tempo de serviço e diga o que cada termo significa.
Resposta: novo_horario = T + (T1 - T0) / 2, onde T0 é o envio, T1 é a recepção e T é a hora no servidor (slide 11).

10. Como fica a fórmula quando o servidor gasta I unidades de tempo?
Resposta: novo_horario = T + (T1 - T0 - I) / 2 (slide 12).

11. Quais hipóteses o servidor passivo faz sobre a rede?
Resposta: tempo de ida igual ao tempo de volta e tempo de serviço conhecido ou nulo (slides 11 e 12).

12. Qual é o erro máximo do servidor passivo em função do tempo de ida e volta?
Resposta: T_round / 2 - min, onde T_round é o tempo de ida e volta medido e min é o menor tempo de transmissão em um sentido. Por isso se prefere a amostra de menor T_round (slide 13).

13. O que o Cristian faz com várias amostras?
Resposta: descarta medidas acima de um limite e usa a média das restantes, ou usa diretamente a amostra de menor T0 - T1 (slide 13).

14. Por que o algoritmo Berkeley descarta relógios fora de um intervalo?
Resposta: para impedir que um relógio defeituoso desloque a média de todo o sistema (slide 15).

15. Qual a diferença entre média global e média local?
Resposta: a global exige broadcast e conhecer todos os processos, o que limita o tamanho da rede; a local troca apenas com vizinhos e escala melhor, convergindo por salto (slides 16 e 17).

16. Se o servidor ativo difunde a hora e a mensagem chega muito tarde, o que acontece?
Resposta: o nodo ajusta para T + Ta e fica errado, porque não consegue distinguir atraso de relógio adiantado em uma mensagem unidirecional (slide 14).

17. De onde vêm os sinais de tempo precisos citados nos slides?
Resposta: de relógios atômicos (padrão do Cs-133, 9.192.631.770 períodos), transmitidos por estações de rádio e satélites como o GPS; 0,1 a 10 ms para estações terrestres e cerca de 1 microssegundo para GPS (slide 18).

18. O que é o TrueTime e qual a diferença para uma API de relógio comum?
Resposta: devolve um intervalo TTinterval com incerteza limitada, garantidamente contendo o tempo absoluto no instante da chamada, em vez de um instante sem noção de incerteza; a época é análoga ao tempo UNIX com smearing de segundos bissextos (slides 25 e 26).

19. Por que não existe sincronização perfeita?
Resposta: não existe tempo global absoluto (slide 3); atrasos são assimétricos e variáveis; a deriva acumula entre sincronizações; o serviço leva tempo e a resolução do oscilador é finita. O que se obtém é erro limitado, não nulo.

20. O que diferencia slew de step?
Resposta: slew ajusta a frequência e preserva a monotonicidade; step salta o valor e corrige rápido, com risco de retroceder o relógio (slide 9).
