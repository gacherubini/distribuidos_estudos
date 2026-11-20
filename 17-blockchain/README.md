# Módulo 17 - Blockchains, introdução

Slides: `Blockchains_intro.pdf` (Dotti, com slides de Ricardo Guimarães). No plano de ensino é o item 4.3.4.2, "relação com blockchains", logo depois de PBFT. O deck é curto e quase só diagramas; abaixo está o fio do argumento.

## Estrutura

Um blockchain é um log replicado de blocos encadeados por hash. Cada nó precisa concordar sobre qual bloco entra em cada altura. É o mesmo problema da máquina de estados replicada: **um consenso por posição do log**, agora com participantes que podem ser bizantinos.

Exemplo da vida real: um livro-caixa copiado em milhares de computadores; cada página nova só vale quando a rede concorda sobre ela.

## Membership

Quem pode votar? Em vez de uma lista fixa de processos, o direito de participar vem de:

- proof-of-work (Bitcoin): poder computacional;
- proof-of-authority: identidade conhecida;
- proof-of-space, proof-of-location, entre outros.

## Consenso e CAP

Com partição, o deck separa duas famílias:

| Orientação | Acordo e terminação | Exemplos |
| --- | --- | --- |
| Availability oriented | **probabilísticos** (um bloco fica "mais certo" quanto mais blocos vêm depois) | PoW, Bitcoin |
| Consistency oriented | **determinísticos** (decidido é final) | baseados em PBFT, soluções DAG |

## Família BFT (a maioria dos algoritmos atuais)

Abertura e identidade são resolvidas pelo membership; o acordo em si é PBFT ou derivado:

- **PBFT**: 3f+1 réplicas, fases pre-prepare, prepare e commit, custo O(N²) mensagens por decisão (ver [14-pbft](../14-pbft/README.md)).
- **HotStuff**: comunicação **linear** (o líder agrega votos com assinatura de limiar) e view change mais simples.
- **Kauri**: linear, view change, e disseminação em árvore para escalar.
- **Tendermint**: view change e disseminação por **gossip**.
- **Multi-leader**: em cada altura, todo nó propõe um bloco; decide O(N) blocos por altura e fixa uma ordem determinística entre eles.
- **DAG**: os nós constroem um grafo acíclico dirigido durante a disseminação e cada um deduz localmente a mesma ordem total (ref.: https://arxiv.org/html/2411.10026v1).

## Pergunta provável

Por que PBFT puro não serve para Bitcoin?
Resposta: PBFT exige conjunto de participantes conhecido (para contar 2f+1) e O(N²) mensagens; Bitcoin é aberto e tem milhares de nós. PoW troca o acordo determinístico por um probabilístico e resolve o membership pelo custo computacional.
