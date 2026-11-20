# Sistemas Distribuídos - material de estudo

Curso da PUCRS (prof. Fernando Dotti), baseado no livro "Introduction to Reliable and Secure Distributed Programming" (Cachin, Guerraoui, Rodrigues). Os slides originais estão em cada pasta de módulo, e cada módulo tem um README com teoria, especificações, algoritmos, intuição, exemplos reais, pegadinhas e perguntas de autoavaliação.

## Mapa dos módulos

| Pasta | Slides | Conteúdo |
| --- | --- | --- |
| [00-disciplina](00-disciplina/README.md) | plano, auxiliares | Plano de ensino, composição da nota, **o que cai na P2 (unidades 4 e 5)**, avisos do fórum, links das vídeo-aulas, slides auxiliares (canais PtP, Go, RPC) |
| [01-fundamentos](01-fundamentos/README.md) | 1.a, 1.b, 1._ | Motivação, abstrações, modelo de sistema e pressupostos, tipos de falha, experimentos mentais de eleição |
| [02-modulos-e-especificacoes](02-modulos-e-especificacoes/README.md) | 1.c | Modelo composicional de módulos, eventos, especificação de propriedades, links fair-loss, stubborn, perfect, difusão e exclusão mútua |
| [03-relogios-fisicos](03-relogios-fisicos/README.md) | 2 | Deriva, skew, sincronização interna e externa, Cristian, Berkeley, NTP, PTP, TrueTime |
| [04-relogios-logicos](04-relogios-logicos/README.md) | 3 | Ordem causal, relógios de Lamport, relógios vetoriais, cone causal, exclusão mútua, relógios matriciais |
| [05-estados-globais](05-estados-globais/README.md) | 3b | Histórias, cortes consistentes, espaço de estados globais, possibly e definitely, snapshot de Chandy-Lamport |
| [06-sincronia-e-assincronia](06-sincronia-e-assincronia/README.md) | 4 | Sistemas síncronos, assíncronos e parcialmente síncronos, portabilidade de algoritmos entre modelos |
| [07-flp](07-flp/README.md) | 5 | Consenso, resultado FLP e a prova com bivalência e escalonador adversarial |
| [08-detectores-de-defeitos](08-detectores-de-defeitos/README.md) | 6 | Taxonomia de Chandra e Toueg, P e ◇P, heartbeat, increasing timeout, eleição de líder, Ω |
| [09-modelo-de-sistema](09-modelo-de-sistema/README.md) | 7 | Combinação de processos, canais e detectores, modelos fail-stop, fail-noisy, fail-recovery, bizantino, quóruns |
| [10-broadcast](10-broadcast/README.md) | 8 (4 partes) | BEB, reliable e uniform reliable broadcast, FIFO, causal, total order, gossip, difusão bizantina, multicast |
| [11-consenso](11-consenso/README.md) | 9 | Especificação do consenso, algoritmos fail-stop e fail-noisy, leader-driven consensus com épocas |
| [12-paxos-e-raft](12-paxos-e-raft/README.md) | 10 (3 decks) | Família Paxos, Paxos Made Moderately Complex, Raft, termos, ballots, líderes e contagem de mensagens |
| [13-variacoes-de-consenso](13-variacoes-de-consenso/README.md) | 11 | Variações de consenso, fast consensus, máquina de estados replicada, ordenação total |
| [14-pbft](14-pbft/README.md) | 12 | PBFT, resiliência 3f+1, fases, view change e custo O(N^3) |
| [15-exercicios](15-exercicios/) | listas | Resoluções das quatro listas, com provas em passos |
| [16-consistencia-dados-replicados](16-consistencia-dados-replicados/README.md) | 7 (Módulo 4) | Strict, linearizável, sequencial, causal, FIFO, fraca, eventual; como checar linearizabilidade; ligação com CAP e com o T2 |
| [17-blockchain](17-blockchain/README.md) | Blockchains_intro | Membership (PoW, PoA), consenso probabilístico vs determinístico, PBFT, HotStuff, Kauri, Tendermint, DAG |
| [18-trabalho-1](18-trabalho-1/README.md) | T1 | Template DiMEx em Go (PP2PLink + exclusão mútua) |
| [19-trabalho-2](19-trabalho-2/README.md) | T2 | Enunciado do laboratório etcd/Raft vs eventual: E1 saturação, E2 baseline, E3 stale reads, anexos Docker |
| [artigos](artigos/README.md) | papers | FLP, Chandra-Toueg, Part-Time Parliament, Paxos Made Live, Spanner, Raynal, Babaoğlu-Marzullo |

## Estudo para a P2

- [estudo-p2/index.html](estudo-p2/index.html): página interativa (conceitos, simuladores de Paxos, Raft, PBFT e quórum, as 16 questões, quiz e flashcards).
- [estudo-p2/ANOTACOES-P2.md](estudo-p2/ANOTACOES-P2.md): anotações das sessões de estudo, com roteiro, o que já foi visto e o que falta revisar. Cópia do doc online.

## Ordem de estudo sugerida

O curso foi montado em camadas, cada uma usando a anterior.

1. Base conceitual: 01, 02. Aqui nascem as definições de processo, canal, falha e a forma de escrever especificações.
2. Tempo e ordem: 03, 04, 05, 06. Relógios físicos, relógios lógicos, estados globais e os três modelos temporais.
3. Limites da assincronia: 07, 08, 09. FLP, detectores de defeitos e modelos de sistema.
4. Comunicação e acordo: 10, 11, 12, 13, 14. Broadcast, consenso, Paxos, Raft e PBFT.
5. Exercícios: 15, depois de cada bloco temático.

Trilha curta para véspera de prova. Leia o resumo de bolso e as perguntas de autoavaliação de cada módulo, depois as resoluções em 15. As definições formais (propriedades com nome e número) são o que mais cai.

## Como cada README está organizado

Todos seguem a mesma estrutura:

1. O que este módulo cobre
2. Conceitos e definições
3. Especificações e propriedades
4. Algoritmos com pseudocódigo dos slides e explicação passo a passo
5. Intuição e por quês
6. Exemplos reais com o mecanismo concreto de cada sistema
7. Conexões com outros módulos
8. Pegadinhas e erros comuns
9. Resumo de bolso
10. Perguntas de autoavaliação com respostas

## Exercícios

Em [15-exercicios](15-exercicios/):

- [README-tempo-detectores-eleicao.md](15-exercicios/README-tempo-detectores-eleicao.md): lista de tempo, detectores e eleição (14 questões), exercício de estados globais com diagramas, dedução das mensagens pelos relógios vetoriais, reticulado de estados e as anomalias sem FIFO e sem conectividade forte.
- [README-broadcasts.md](15-exercicios/README-broadcasts.md): lista de difusão (12 questões), com provas do acordo e do acordo uniforme.
- [README-consenso.md](15-exercicios/README-consenso.md): lista de consenso (16 questões), incluindo Paxos, Paxos MMC, Raft, épocas/ballot/termo, quóruns e PBFT.

Os PDFs originais das listas estão na mesma pasta.

## Slides originais e texto extraído

- Os PDFs originais estão na pasta de cada módulo.
- A pasta [texto](texto/) tem o texto extraído dos PDFs, com marcadores `===== PAGE n =====`. Trechos de páginas que eram imagem vêm marcados com `--- textos extraidos de imagens (OCR) ---` e podem conter ruído de reconhecimento. Serve para procurar a redação exata de um slide quando alguma passagem do README precisar ser conferida.

## Como usar este material nas sessões de perguntas

A ideia combinada é que eu passe por cada módulo respondendo às suas perguntas. Regras que ajudam:

- Pergunte com o número do módulo e da página do slide quando possível. Exemplo: "módulo 10, slide 23" ou "a prova do acordo uniforme no URB".
- Para questões de prova, responda primeiro com a definição formal e depois com a intuição.
- As resoluções de exercícios ficam em 15. Se você quiser treinar, tente primeiro e confira depois; pedir a prova passo a passo rende mais que só ler a resposta.

Perguntas que valem a pena treinar em cada bloco:

- Base: por que a especificação separa interface, propriedade e algoritmo? O que cada tipo de falha permite assumir?
- Tempo: por que relógio vetorial detecta concorrência e o de Lamport não? O que é um corte consistente e por que a FIFO importa no snapshot?
- Limites: qual é o enunciado exato do FLP e o que a prova realmente mostra? Quais suposições temporais estão escondidas em cada detector?
- Acordo: qual a diferença entre RB regular e uniforme? Por que Paxos precisa da fase 1? O que garantem o lock-in das épocas e o termo do Raft? Por que PBFT precisa de 3f+1?
