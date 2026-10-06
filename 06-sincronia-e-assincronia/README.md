# Módulo 06 - Sincronia e assincronia

## O que este módulo cobre

Material dos slides 4 (Sincronia e Assincronia em SD), páginas 1 a 16. O módulo define os três modelos temporais usados nos algoritmos distribuídos da disciplina e mostra como eles mudam o custo e a garantia dos protocolos.

Tópicos cobertos:

- os dois aspectos do tempo em sistemas distribuídos (slides 2 e 3);
- definição de sistema síncrono (slide 5);
- o que a sincronia permite (slide 6);
- definição de sistema assíncrono (slide 7);
- eleição de líder assíncrona contra síncrona, com pseudocódigo (slides 8 a 10);
- consequências da assincronia, incluindo FLP (slide 11);
- o dilema entre custo da sincronia e complexidade da assincronia (slides 12 e 13);
- sincronia parcial e eventually synchronous (slides 14 e 15);
- por que os modelos dão origem a algoritmos diferentes (slide 16).

## Conceitos e definições

### Os dois aspectos do tempo (slides 2 e 3)

O slide 2 separa o problema do tempo em dois aspectos:

- a disponibilidade de uma noção temporal para ordenar os eventos;
- a possibilidade de assumir limites temporais para a ocorrência de eventos.

O módulo 03 (relógios físicos) e o módulo 04 (relógios lógicos) tratam do primeiro aspecto. Este módulo trata do segundo, que é o que define se o sistema é síncrono, assíncrono ou parcialmente síncrono. Os dois aspectos são independentes: dá para ordenar eventos sem relógio físico e dá para ter limites de tempo sem ordenar eventos por tempo real.

### Sistema síncrono (slide 5)

Assumir um sistema distribuído síncrono significa (slide 5):

- assumir que existem limites temporais conhecidos para tempos de comunicação e tempos de processamento;
- alternativamente, assumir que existem relógios e que se conhece o desvio máximo de um relógio em relação ao tempo real, ou seja, relógios sincronizados.

As duas formulações são equivalentes na prática. A primeira supõe que toda mensagem chega dentro de um tempo máximo conhecido e que todo passo de processamento leva um tempo conhecido. A segunda supõe relógios com erro limitado por um valor conhecido, o que é a propriedade rho-bounded do módulo 03. Qualquer uma das duas dá ao algoritmo algo que ele não teria de outra forma: a capacidade de concluir "se nada chegou até agora, então algo aconteceu com o processo ou com o link".

### Sistema assíncrono (slide 7)

Assumir um sistema distribuído assíncrono significa não fazer nenhuma suposição sobre tempos de comunicação e de processamento (slide 7).

Não existe limite superior para o atraso de uma mensagem. Um passo de processamento pode levar qualquer tempo. Nada impede que uma mensagem demore anos. Um algoritmo construído nesse modelo não pode usar nenhuma constante de tempo em sua prova, porque não existe nenhuma correta.

### Sincronia parcial (slides 14 e 15)

A sincronia parcial assume (slide 14):

- que as suposições temporais são satisfeitas eventualmente, sem dizer exatamente quando;
- que existe um tempo depois do qual as suposições temporais são verdade, mas não se sabe quando.

O slide 14 dá o nome em inglês: eventually synchronous. O slide 15 explica a motivação: os sistemas não são sempre síncronos, têm comportamento assíncrono, mas para o sistema funcionar é necessário que eventualmente o comportamento assíncrono cesse, ou seja, que mensagens sejam entregues e processos computem.

Os algoritmos desse modelo devem garantir (slide 15):

- durante a assincronia, o sistema mantém safety;
- durante a sincronia, o sistema faz progresso.

Essa separação entre safety e progresso é o contrato central do modelo. O algoritmo não promete terminar durante qualquer período ruim, e promete não violar a corretude enquanto o período ruim dura.

### Taxonomia fina (complemento)

A literatura (Dwork, Lynch e Stockmeyer, 1988) distingue três casos dentro do que os slides chamam de modelos temporais:

- limites conhecidos a priori e sempre válidos: modelo síncrono;
- limites que existem mas não são conhecidos pelos processos: modelo parcialmente síncrono na definição clássica;
- limites que passam a valer depois de um instante desconhecido, chamado de tempo de estabilização global (GST): modelo eventualmente síncrono.

O slide 14 cobre o terceiro caso e usa o nome do terceiro caso. O livro adota a mesma divisão tripla no capítulo de modelo de sistema. Para efeito de prova e de projeto, a diferença que importa é sempre a mesma: o algoritmo pode depender de um limite que ele conhece, de um limite que existe mas ele não conhece, ou de um limite que só vale depois de um tempo que ele não controla.

## Especificações e propriedades

### O que a sincronia permite (slide 6)

O slide 6 lista o que fica possível com limites temporais conhecidos:

- detectar falhas com limites temporais conhecidos;
- medir atrasos de tráfego;
- estimar desempenho do pior caso;
- sincronizar relógios para acesso pelos processos;
- fazer coordenação do protocolo baseado em tempo, com uso de timestamps em decisões distribuídas.

Cada item é uma propriedade concreta. Detectar falha com limite: se o processo q não respondeu dentro de T, e T é maior que o atraso máximo e que o tempo máximo de processamento, então q falhou. Medir atraso: a diferença entre envio e recepção é interpretável. Pior caso: o algoritmo tem limite superior de tempo. Coordenação por timestamp: a ordem dos timestamps é a ordem dos eventos, o que permite decidir sem rodadas extras de mensagens.

### Contrato de safety e progresso

- Safety: válida em todos os instantes e sob qualquer comportamento temporal, inclusive quando os limites não valem. Exemplos: nunca dois líderes no mesmo mandato, nunca duas transações confirmadas em ordem inconsistente.
- Progresso (liveness): exige que as suposições temporais estejam valendo. Exemplos: a eleição termina, a transação confirma, o consenso decide.

Algoritmos assíncronos tendem a colocar toda a garantia em safety e a deixar o progresso por conta de suposições externas. Algoritmos síncronos podem usar os limites dentro da prova de safety, o que é mais forte e mais frágil ao mesmo tempo.

### Relação entre os modelos

Os três modelos se relacionam por inclusão de suposições:

- todo sistema síncrono é parcialmente síncrono (em particular, é eventualmente síncrono com GST igual ao instante inicial);
- todo sistema parcialmente síncrono é assíncrono no sentido de que os limites podem não valer durante a assincronia;
- o modelo assíncrono não garante nenhum dos dois.

Regras de uso de algoritmos entre modelos, que é a pergunta 6 da lista de exercícios:

- Algoritmo assíncrono roda em qualquer modelo mais forte sem mudança. Suas garantias continuam válidas, porque ele não usou nenhuma suposição temporal. O que se perde é eficiência: o algoritmo paga o preço de não confiar em tempo, mesmo quando os limites existem. Na eleição do slide 9, são N broadcasts, contra 1 mensagem do algoritmo síncrono do slide 10.
- Algoritmo síncrono não preserva suas garantias no modelo assíncrono. A prova de corretude usa o limite de atraso; sem ele, o algoritmo pode violar propriedades. Na eleição do slide 10, se T deixa de ser maior que o atraso máximo, mais de um processo pode transmitir e processos diferentes podem concluir coisas diferentes sobre quem foi o primeiro.
- Algoritmo parcialmente síncrono roda nos três modelos, mantendo safety sempre e garantindo terminação quando os limites valem. É o modelo mais portável na prática e o que corresponde aos sistemas reais descritos no slide 13.
- Algoritmo síncrono pode ser usado em sistema parcialmente síncrono apenas durante os períodos de sincronia, e sem promessa de progresso durante a assincronia. Se ele usa o limite para garantir safety e não só para terminar, a janela assíncrona é um risco de corretude.

Em resumo: assumir mais permite algoritmos mais simples e mais baratos, e entrega garantias que só valem enquanto a suposição valer. Assumir menos permite algoritmos que sempre mantêm safety, com protocolos mais complexos e progresso condicionado.

## Algoritmos

### Problema de eleição (slide 8)

O slide 8 enuncia o problema, extraído do texto What Models Are Good And What Are Good Models:

- os processos P1, P2, ..., Pn devem escolher um líder;
- cada Pi tem um identificador único uid(i);
- deve-se projetar um protocolo assíncrono e um síncrono para que os processos aprendam o identificador do líder;
- os processos começam ao mesmo tempo e se comunicam por broadcast.

Os dois protocolos resolvem o mesmo problema com custos e suposições diferentes. A comparação é o ponto do módulo.

### Eleição assíncrona (slide 9)

```
cada processo Pi:
    difunde (i, id(i))
    espera a mensagem de cada outro processo
    elege o processo com menor id(i) entre as mensagens recebidas
```

Passo a passo:

1. Todo processo difunde seu identificador uma vez.
2. Cada processo espera receber a mensagem de todos os outros.
3. Com todas as mensagens em mãos, todos calculam o mesmo mínimo, porque viram o mesmo conjunto.
4. O eleito é o de menor identificador.

Custo: N mensagens difundidas, uma por processo. O algoritmo não usa relógio nem limite de tempo. A ordem de chegada das mensagens é irrelevante para o resultado, porque o critério é o menor identificador, que não depende de tempo. A terminação depende de todos os processos receberem todas as mensagens; se um processo falha ou uma mensagem nunca chega, a espera não termina. As suposições de comunicação precisam ser fortes o bastante para isso (links confiáveis ou retransmissão, e conhecimento do conjunto de processos).

### Eleição síncrona (slide 10)

```
seja T uma constante maior que o maior atraso de entrega de mensagens
    (assumindo execucao local sem custo, por simplicidade)

cada processo Pi:
    espera ate que:
        Pi receba um broadcast, ou
        T * id(i) unidades de tempo desde o inicio
    nesse momento: difunde id(i)

o primeiro processo a enviar o broadcast e eleito
```

Passo a passo:

1. Os processos começam juntos e cada um espera o seu instante, proporcional ao identificador.
2. O processo de menor identificador tem o menor tempo de espera e dispara primeiro.
3. Ele difunde seu identificador. Como T é maior que o atraso máximo, a mensagem chega aos demais antes do instante de disparo deles.
4. Quem recebe a mensagem antes do próprio instante não precisa transmitir. O resultado é uma única mensagem para eleger.
5. Todos aprendem o identificador do eleito pela mensagem recebida ou pela regra do primeiro a transmitir.

Custo: 1 mensagem. A economia vem direto da suposição temporal. O slide 10 simplifica assumindo execução local sem custo; em um caso real, o custo de processamento entra na conta de T.

Detalhe de leitura do slide 10: o texto diz que cada processo espera até receber um broadcast ou até T * id(i), e que nesse momento difunde id(i). Lido ao pé da letra, quem recebe também difundiria. A anotação (1 mensagem) do próprio slide fixa a leitura correta: o primeiro que dispara transmite, os demais usam a recepção como o fim da espera. O custo de 1 mensagem é o que dá sentido ao exemplo.

### Comparação

| Item | Assíncrona (slide 9) | Síncrona (slide 10) |
| --- | --- | --- |
| Suposição de tempo | nenhuma | T maior que o atraso máximo |
| Mensagens | N, uma por processo | 1 |
| Critério | menor identificador | primeiro a transmitir |
| Ordem de chegada | irrelevante | determina o resultado |
| Terminação | todos recebem de todos | a mensagem do primeiro chega dentro de T |
| Depende de relógio | não | sim, para contar T * id(i) |
| Robustez a violação do limite | não se aplica | nenhuma: o resultado pode ser incorreto |

## Intuição e por quês

Por que a assincronia torna os protocolos mais complexos (slide 11). Sem limite de tempo, nenhum processo pode concluir que outro falhou ou que uma mensagem se perdeu. Toda decisão precisa ser tomada com informação incompleta, e é preciso esperar por mensagens que podem nunca chegar. A complexidade extra vem da necessidade de continuar funcionando sem saber se o silêncio significa lentidão ou falha.

Por que a sincronia é cara de construir (slide 12). Garantir limite de atraso exige controle sobre a rede e sobre o escalonamento dos processos. Isso significa hardware dedicado, rede sem congestionamento, prioridades de execução e engenharia de tempo real. O slide 12 resume: ambientes muito difíceis de construir e caros.

Por que a assincronia não é a resposta gratuita (slide 12). Ela transfere o custo para o protocolo: algoritmos mais elaborados (divisão de rodadas, quóruns, rounds), e um limite fundamental. O slide 11 aponta o resultado FLP: consenso em presença de falha não garante terminação no modelo assíncrono. Um sistema puramente assíncrono não pode prometer que uma decisão sai.

Por que existe a sincronia parcial (slide 13). Ambientes reais têm comportamento previsível na maior parte do tempo. Momentos de sobrecarga na rede ou nos nodos tornam o comportamento não previsível: uma pausa de coleta de lixo, uma fila de transmissão cheia, uma retransmissão em cascata. A sincronia parcial é o modelo que descreve esse comportamento: previsível por longos períodos, com janelas em que nada é previsível, e sem aviso de quando uma janela começa ou termina.

Por que o contrato é safety sempre e progresso depois (slide 15). Durante a janela ruim o algoritmo não pode decidir mal; ele simplesmente não decide. Quando a janela passa, o algoritmo retoma e termina. Essa é a forma de obter garantias fortes sem pagar o preço de uma rede com limites garantidos em todo instante.

Por que os modelos geram algoritmos diferentes (slide 16). O modelo é o conjunto de suposições que a prova pode usar. Uma suposição a mais permite encurtar o protocolo, como no exemplo da eleição: 1 mensagem contra N. Uma suposição a menos obriga a protocolos que não dependem de tempo, como os algoritmos de consenso assíncronos com detectores de defeitos. O mesmo problema tem soluções diferentes porque o que se pode assumir é diferente.

## Exemplos reais

- Datacenter contra WAN. Dentro de um datacenter, os atrasos entre máquinas são pequenos e relativamente estáveis, e um limite de tempo funciona na maior parte do tempo. Atravessando a Internet, o atraso depende de congestionamento, roteamento e retransmissão, e nenhum limite conhecido se sustenta. É a diferença entre operar no modelo quase síncrono e operar no modelo parcialmente síncrono.
- Raft. A eleição de líder usa timeouts aleatórios. A safety do Raft não depende de tempo; a liveness sim, porque o líder precisa ser eleito dentro de uma janela antes que outro processo dispare sua própria eleição. O sistema assume que os limites valem por tempo suficiente para uma eleição completar, que é exatamente a suposição de sincronia parcial.
- Paxos e outros protocolos de consenso. Não usam tempo para garantir safety, e usam timeouts para liveness e troca de líder. O padrão se repete em quase toda a família: safety assíncrona, liveness com suposição temporal.
- Detecção de falhas por timeout. Um detector que suspeita de um processo silencioso é uma suposição temporal disfarçada. O detector perfeito exige um limite de tempo válido, o que corresponde à sincronia; o detector eventualmente perfeito corresponde à sincronia parcial, porque só precisa acertar depois de um tempo. Esse é o conteúdo do módulo 08.
- TCP. O retransmission timeout é adaptativo: o TCP estima o tempo de ida e volta e ajusta o temporizador, sem supor um limite fixo. Em momentos de congestionamento, a estimativa fica ruim e o timeout dispara cedo ou tarde demais. O TCP é um exemplo de protocolo projetado para funcionar em ambiente assíncrono usando heurísticas de tempo.
- TrueTime do Spanner (ligação com o módulo 03). Em vez de supor que o relógio é exato, o sistema carrega uma incerteza limitada e espera essa incerteza passar antes de confirmar. É uma forma de tornar explícita a suposição temporal e de pagar latência para não depender do limite exato.
- Leases e locks com prazo. Um lease garante exclusividade durante um intervalo de tempo se o relógio do detentor e o do concedente não derivarem além de um limite. Se o limite de deriva for violado ou se o relógio saltar, dois processos podem se considerar donos do mesmo recurso. É o caso em que a suposição temporal entra na safety, e não só na liveness.
- Redes industriais e de tempo real. TSN e TTEthernet existem para fornecer limite de atraso e sincronização de relógio garantidos, com PTP. São a construção do modelo síncrono de verdade, com o custo de engenharia que o slide 12 aponta.
- Sobrecarga em produção. Uma pausa longa de garbage collection, um pico de tráfego ou um nodo com CPU saturada transformam um sistema que se comportava de forma síncrona em um sistema assíncrono por alguns segundos. É o slide 13 em operação.

## Conexões com outros módulos

- Módulo 03 (relógios físicos). A sincronia pode ser assumida como relógios com desvio máximo conhecido (slide 5). Os limites de atraso que o Cristian e o NTP usam são as mesmas suposições que definem o modelo síncrono aqui.
- Módulo 07 (FLP). O slide 11 já antecipa o resultado: no modelo assíncrono com uma falha, o consenso não garante terminação. O módulo 07 dá o enunciado preciso e a prova.
- Módulo 08 (detectores de defeitos). Cada classe de detector esconde uma suposição temporal. O detector perfeito supõe limites válidos; o eventualmente perfeito supõe que os limites passam a valer depois de um tempo.
- Módulo 09 (modelo de sistema). O eixo temporal, o eixo de falhas e o eixo de comunicação formam o modelo. Este módulo cobre o eixo temporal.
- Módulo 10 (broadcast). Algoritmos de difusão confiável e de ordem causal não usam tempo; algoritmos de difusão com prazo, sim.
- Módulo 11 e 12 (consenso, Paxos e Raft). A separação entre safety assíncrona e liveness temporal é a espinha dorsal desses algoritmos.
- Módulo 13 e 14 (variações de consenso, PBFT). Protocolos bizantinos costumam usar rodadas sem tempo para safety e timeouts para troca de líder.
- Lista de exercícios de tempo, detectores, defeitos e eleição. A pergunta 1 trata de por que a sincronização perfeita não existe; a pergunta 6 trata dos três modelos e da portabilidade; a pergunta 8 pede para argumentar por que a impossibilidade não se verifica com sincronia parcial.

## Pegadinhas e erros comuns

- Ler assíncrono como lento. Assíncrono significa sem limite, não lento. Um sistema pode ser rápido na média e ainda assim assíncrono, porque a média não limita o pior caso.
- Ler síncrono como rede rápida. O modelo pede limite conhecido, não velocidade. Uma rede lenta com atraso máximo garantido é síncrona; uma rede rápida com picos sem limite não é.
- Achar que sincronia parcial é sincronia depois de um tempo conhecido. Os slides 14 e 15 dizem explicitamente que o instante não é conhecido.
- Confundir sincronia parcial com relógios que se sincronizam eventualmente. A sincronia parcial é sobre limites de atraso e de processamento passarem a valer, não sobre o estado dos relógios.
- Achar que o algoritmo síncrono do slide 10 só perde desempenho quando T é violado. Ele perde corretude: mais de um processo pode transmitir e as decisões podem divergir.
- Achar que o algoritmo assíncrono do slide 9 precisa de relógio. Ele só precisa que todos recebam de todos e que os identificadores sejam conhecidos.
- Esquecer que o algoritmo assíncrono custa N mensagens e exige conhecer o conjunto de processos. O algoritmo síncrono custa 1 mensagem e não precisa esperar todos, mas exige o limite.
- Supor que safety pode depender de tempo sem risco. Se o limite não valer, a propriedade cai. Safety que depende de tempo é safety frágil.
- Confundir FLP com "consenso é impossível". O resultado é sobre terminação no modelo assíncrono com falha e algoritmo determinístico, com safety preservada. O módulo 07 detalha.
- Achar que timeout é um mecanismo sem suposição. Todo timeout embute um limite de tempo, mesmo quando é adaptativo.
- Usar T * id(i) com identificadores arbitrários. O esquema do slide 10 supõe identificadores que cabem em faixas de tempo distintas; com identificadores esparsos, é preciso derivar a posição a partir do conjunto ordenado.
- Ignorar o custo de execução local. O slide 10 assume execução sem custo por simplicidade; no caso real, o tempo de processamento entra no orçamento de T.
- Supor que um sistema parcialmente síncrono é síncrono porque está calmo agora. A janela assíncrona pode começar a qualquer momento e o algoritmo precisa continuar seguro nela.

## Resumo de bolso

- Dois aspectos do tempo: ordenar eventos e assumir limites de ocorrência (slides 2 e 3).
- Síncrono: limites temporais conhecidos para comunicação e processamento, ou relógios com desvio máximo conhecido (slide 5).
- Assíncrono: nenhuma suposição sobre tempos de comunicação e de processamento (slide 7).
- Parcialmente síncrono: as suposições temporais valem eventualmente, sem dizer quando (slide 14).
- Sincronia permite: detectar falhas com limite, medir atrasos, estimar pior caso, sincronizar relógios, coordenar por timestamp (slide 6).
- Eleição assíncrona: broadcast de (i, id(i)), espera todos, elege o menor id; N mensagens; sem tempo (slide 9).
- Eleição síncrona: espera T * id(i) ou a recepção, transmite, o primeiro é eleito; 1 mensagem; usa o limite T (slide 10).
- Assincronia: protocolos mais complexos, FLP sem terminação garantida (slide 11).
- Sincronia: ambiente caro e difícil de construir (slide 12).
- Reais: previsíveis na maior parte do tempo, com janelas imprevisíveis por sobrecarga (slide 13).
- Contrato da sincronia parcial: safety durante a assincronia, progresso durante a sincronia (slide 15).
- Modelos diferentes produzem algoritmos diferentes (slide 16). Algoritmo assíncrono vale em todos os modelos; algoritmo síncrono só vale com o limite.

## Perguntas de autoavaliação

1. Quais são os dois aspectos do tempo em sistemas distribuídos?
Resposta: a disponibilidade de uma noção temporal para ordenar eventos e a possibilidade de assumir limites temporais para a ocorrência de eventos (slides 2 e 3).

2. O que significa assumir um sistema síncrono?
Resposta: assumir limites temporais conhecidos para comunicação e processamento, ou assumir relógios com desvio máximo conhecido em relação ao tempo real (slide 5).

3. O que significa assumir um sistema assíncrono?
Resposta: não fazer nenhuma suposição sobre tempos de comunicação e de processamento (slide 7).

4. Quantos modelos temporais aparecem nos slides e quais são?
Resposta: três: síncrono, assíncrono e parcialmente síncrono, também chamado de eventually synchronous (slides 5, 7 e 14).

5. O que define parcialmente síncrono?
Resposta: as suposições temporais são satisfeitas eventualmente; existe um tempo depois do qual elas são verdade, mas não se sabe quando (slide 14).

6. Cite três coisas que a sincronia permite fazer.
Resposta: entre as do slide 6: detectar falhas com limites temporais conhecidos, medir atrasos de tráfego, estimar desempenho do pior caso, sincronizar relógios e coordenar protocolos por timestamp.

7. Descreva o protocolo de eleição assíncrono do slide 9.
Resposta: cada processo difunde (i, id(i)), espera a mensagem de cada outro processo e elege o de menor id.

8. Descreva o protocolo de eleição síncrono do slide 10 e diga quantas mensagens ele usa.
Resposta: cada processo espera até receber um broadcast ou T * id(i) unidades de tempo, com T maior que o atraso máximo; o primeiro a transmitir é eleito e o custo é 1 mensagem.

9. Por que a suposição T maior que o atraso máximo é indispensável no protocolo síncrono?
Resposta: sem ela a mensagem do primeiro processo pode chegar depois do disparo dos demais, mais de um processo transmite e as decisões podem divergir sobre quem foi o primeiro.

10. Qual é a diferença de custo entre os dois protocolos de eleição?
Resposta: N mensagens no assíncrono, uma por processo, contra 1 mensagem no síncrono.

11. O que o slide 11 aponta como consequência da assincronia?
Resposta: protocolos mais complexos e a impossibilidade de garantir terminação do consenso em presença de falha, o resultado FLP.

12. O que o slide 12 aponta de negativo em cada modelo?
Resposta: a sincronia exige ambientes muito difíceis de construir e caros; a assincronia traz complexidade de protocolos e impossibilidade de terminação do consenso.

13. Por que a sincronia parcial descreve bem os ambientes reais?
Resposta: o comportamento é previsível na maior parte do tempo, e momentos de sobrecarga na rede ou nos nodos o tornam não previsível por janelas (slide 13).

14. Qual é o contrato dos algoritmos no modelo parcialmente síncrono?
Resposta: manter safety durante a assincronia e fazer progresso durante a sincronia (slide 15).

15. Um algoritmo assíncrono pode ser usado em um sistema síncrono? Por quê?
Resposta: sim. Ele não usa suposições temporais, então mantém as garantias; perde apenas a oportunidade de explorar os limites, como no caso da eleição, que gastaria N mensagens em vez de 1.

16. Um algoritmo síncrono pode ser usado em um sistema assíncrono? Por quê?
Resposta: não com as mesmas garantias. A prova usa o limite de atraso; no modelo assíncrono o limite pode não valer e o algoritmo pode eleger mais de um processo ou gerar decisões divergentes.

17. Por que algoritmos para um modelo podem não funcionar em outro?
Resposta: porque o modelo é o conjunto de suposições que a prova usa. Trocando o modelo, muda o conjunto de fatos disponíveis e as garantias que o algoritmo pode oferecer (slide 16 e pergunta 6 da lista).

18. O que o slide 16 afirma sobre os três tipos de sistema?
Resposta: que sistemas assíncronos, parcialmente síncronos e síncronos dão origem a diferentes algoritmos distribuídos.
