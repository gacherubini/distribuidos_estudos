# Módulo 16 - Modelos de consistência para dados replicados

Slides: `7-ModelosDeConsistenciaDadosReplicadoss.pdf` (está na pasta de slides do Módulo 4 no Moodle). Os exemplos de linearizabilidade vêm de Herlihy e Shavit, *The Art of Multiprocessor Programming*.

Este deck é a base teórica do T2: lá você mede na prática a diferença entre um sistema linearizável (etcd/Raft) e um eventual (Redis, Cassandra).

## O que é um modelo de consistência

Um contrato entre o armazenamento replicado e os processos que o usam: diz quais valores uma leitura pode retornar, dado o histórico de escritas.

Exemplo da vida real: um saldo bancário replicado em três datacenters. O modelo decide se, logo depois de um depósito confirmado, uma consulta em outro datacenter pode mostrar o saldo antigo.

## Os modelos, do mais forte ao mais fraco

| Modelo | Definição | Exemplo |
| --- | --- | --- |
| **Strict** | leitura retorna a escrita mais recente em tempo real, em qualquer ponto. Precisa de relógio global e escrita visível instantaneamente. **Inalcançável** em SD. | um quadro-negro que todos veem no mesmo instante |
| **Linearizabilidade** | existe uma ordem total única das operações (como na sequencial) **e** ela respeita o tempo real: se A termina antes de B começar, B vê o efeito de A. Cada operação "acontece" num ponto entre a chamada e o retorno. | etcd: depois do `PUT` retornar, qualquer `GET` em qualquer nó vê o valor |
| **Sequencial** | existe um entrelaçamento das operações de todos os processos que é coerente com os dados e respeita a **ordem do programa de cada processo**. Não precisa respeitar o tempo real entre processos diferentes. | todos veem as mesmas postagens na mesma ordem, mas talvez atrasadas |
| **Causal** | escritas relacionadas causalmente são vistas na mesma ordem por todos; escritas concorrentes podem aparecer em ordens diferentes. | comentário nunca aparece antes do post que ele responde |
| **FIFO** | escritas de **um** processo são vistas na ordem dele; escritas de processos diferentes, em qualquer ordem. | as mensagens de cada pessoa chegam em ordem, mas a conversa intercalada pode variar |
| **Fraca** | consistência garantida só em pontos de sincronização: uma operação numa variável de sincronização força todas as escritas pendentes a serem aplicadas. Vale para grupos de operações. | um `fsync`/barreira: antes dele, nada garantido |
| **Eventual** | se nenhuma nova escrita acontecer, as réplicas **eventualmente convergem** para o mesmo valor. | DNS: muda o registro e em algum momento todo mundo vê |

### Tabela da eventual (slide do deck)

| Garantia | Eventual dá? |
| --- | --- |
| convergência para o mesmo valor | sim |
| quando converge | não especificado |
| todos veem a mesma ordem de escritas | não |
| leitura reflete a escrita mais recente | não |
| P1 e P2 leem o mesmo no mesmo instante | não |
| você lê sua própria escrita | não (por padrão) |

## Linearizabilidade vs sequencial (o que mais confunde)

As duas pedem uma ordem total única. A diferença é o **tempo real**:

- Sequencial: só a ordem de programa de cada processo precisa ser respeitada. Se P1 termina `write(x=1)` e só depois P2 começa `read(x)`, P2 ainda pode ler 0, desde que exista algum entrelaçamento coerente.
- Linearizável: nesse mesmo cenário P2 **tem** que ler 1, porque a escrita terminou antes da leitura começar.

Toda execução linearizável é sequencial, mas o contrário não vale.

### Como decidir se uma história é linearizável (exemplos dos slides)

Procure um **ponto de linearização** dentro do intervalo de cada operação (entre chamada e retorno) tal que a sequência resultante seja válida para o objeto.

1. Fila: `A: enq(x)` e `B: enq(y)` sobrepostos, depois `A: deq(y)` e `B: deq(x)`. Linearizável: escolha os pontos com `enq(y)` antes de `enq(x)`.
2. Fila: `A: enq(x)` termina, **depois** `B: enq(y)` começa, e `A: deq(y)` retorna y. **Não** linearizável: x entrou primeiro (tempo real), então o primeiro `deq` teria que dar x.
3. Registrador: `write(1)` já terminou antes de um `read` começar e o `read` retorna 0. **Não** linearizável: a leitura começou depois que o 1 já tinha sido escrito.
4. Registrador: mesma situação, mas `read` retorna 1. Linearizável.

## Ligação com consenso e CAP

- Linearizabilidade em dados replicados exige que as réplicas concordem na ordem das escritas: na prática, **consenso** (Raft no etcd, ZAB no ZooKeeper). Cada escrita custa um round até a maioria. Por isso o T2 mostra latência maior e vazão menor na classe forte.
- Consistência eventual dispensa a coordenação. A escrita é aceita localmente (Cassandra CL=ONE, Redis primário com réplica assíncrona), e por isso a latência é baixa e aparecem **stale reads**.
- Teorema CAP: durante uma **partição**, escolha entre Consistência (linearizável, recusa operações no lado minoritário) e Disponibilidade (responde sempre, aceita divergência).

## Pegadinhas

- "Strict" e "linearizável" não são sinônimos: strict pressupõe relógio global e visibilidade instantânea; linearizável só exige que a ordem respeite intervalos não sobrepostos.
- Operações **sobrepostas** podem ser linearizadas em qualquer ordem. Só intervalos disjuntos fixam a ordem.
- Eventual não promete ler a própria escrita. Isso é outro modelo (read-your-writes).

## Perguntas de autoavaliação

1. Um cliente faz `PUT(k,5)`, recebe OK, e outro cliente faz `GET(k)` em outro nó e lê o valor antigo. Que modelo isso viola e qual ainda pode estar sendo cumprido?
   Resposta: viola linearizabilidade. Pode ainda ser sequencial (se a ordem total existir) e é compatível com eventual.
2. Por que strict é inalcançável?
   Resposta: precisa de relógio global perfeito e propagação instantânea; em SD há atraso de mensagem e deriva de relógio.
3. Qual a diferença entre causal e FIFO?
   Resposta: FIFO só ordena escritas do mesmo processo; causal também ordena escritas de processos diferentes quando uma depende da outra (happened-before).
