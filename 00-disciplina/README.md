# Disciplina - plano, avaliação, avisos e vídeos

4647B-04 Sistemas Distribuídos, turma 310, 2026/2, prof. Fernando Luís Dotti. Tudo aqui foi copiado do Moodle em 20/11/2026.

## Avaliação (Plano de Ensino)

```
G1 = P1*0.3 + P2*0.3 + T1*0.2 + T2*0.2
```

| Item | Conteúdo |
| --- | --- |
| P1 | unidades 1 a 4 |
| **P2** | **unidades 4 e 5** |
| T1 | DiMEx + Snapshot (entregue em 30/09/2026), ver [18-trabalho-1](../18-trabalho-1/README.md) |
| T2 | laboratório de consistência e latência em armazenamento replicado, ver [19-trabalho-2](../19-trabalho-2/README.md) |

### O que é a unidade 4 e 5 no repo

| Unidade do plano | Tópico | Pasta |
| --- | --- | --- |
| 4.1 a 4.3.3 | problema do consenso, regular, uniforme, fail-noisy | [11-consenso](../11-consenso/README.md) |
| 4.2.1, 4.2.2 | consenso e difusão atômica, máquina de estados replicada | [13-variacoes-de-consenso](../13-variacoes-de-consenso/README.md) |
| 4.3.3.1, 4.3.3.2 | Paxos e Raft | [12-paxos-e-raft](../12-paxos-e-raft/README.md) |
| 4.3.4.1 | PBFT | [14-pbft](../14-pbft/README.md) |
| 4.3.4.2 | relação com blockchains | [17-blockchain](../17-blockchain/README.md) |
| 5.1 | gerência de grupos, sincronia de visão | [13-variacoes-de-consenso](../13-variacoes-de-consenso/README.md) |
| 5.2 | atomic commit não bloqueante (NBAC) | [13-variacoes-de-consenso](../13-variacoes-de-consenso/README.md) |
| (extra, no Módulo 4 do Moodle) | modelos de consistência, linearizabilidade | [16-consistencia-dados-replicados](../16-consistencia-dados-replicados/README.md) |

Bibliografia básica: Cachin, Guerraoui e Rodrigues (CGR), *Introduction to Reliable and Secure Distributed Programming*; van Steen e Tanenbaum, *Distributed Systems* 3ª ed.; Coulouris et al., 5ª ed.

## Avisos do fórum

| Data | Aviso |
| --- | --- |
| 18/11/2026 | Publicado o enunciado do T2 revisado conforme o escopo definido em aula (é o `enunciado_T2-v2.pdf`). |
| 16/11/2026 | Aula com complemento sobre **consenso bizantino**, depois tempo para acompanhar o T2. |
| 11/11/2026 | Escopo do T2 reduzido aos **experimentos 1, 2 e 3**. |
| 30/09/2026 | Apresentação do T1 na mesa do professor; presença pela apresentação. |

## Slides auxiliares

Em [slides-auxiliares](slides-auxiliares/):

- `101-SuposicoesBasicasCanaisPtP.pptx.pdf`: suposições sobre canais ponto a ponto (complementa o módulo 02).
- `AUX-AlgunsAspectosDeGolang.pdf`: resumo do tour de Go, usado no T1.
- `Aux-MecanismosComRemota-RPC.pdf`: mecanismos de comunicação remota e RPC.

A pasta "Slides utilizados em aula" do Moodle também tem versões antigas (`.pptx.pdf`) dos decks 1 a 11. São os mesmos assuntos das versões que já estão nas pastas de módulo, então não foram duplicadas.

Dica de Go do Moodle: https://go.dev/doc/, https://go.dev/tour/ e visualização de concorrência em https://divan.dev/posts/go_concurrency_visualize/.

## Vídeos

| Módulo | Vídeo | Link |
| --- | --- | --- |
| 1 | Necessidade de fair-loss links | https://youtu.be/Ujb38Blih8k |
| 1 | Modelo composicional | https://youtu.be/3ujRzh02e5o |
| 1 | Módulos em Go | https://youtu.be/7gkQgN0Jt5k |
| 2 | Relógios físicos | https://youtu.be/BZC4uQpQalE |
| 2 | Relógios lógicos | https://youtu.be/HeuVBCrZqeQ |
| 2 | Computações distribuídas, conceitos e observação | https://youtu.be/ctl4KLpQ9IU |
| 2 | Sincronia e assincronia | https://youtu.be/V340q4Bo7ZU |
| 2 | Resultado da impossibilidade (aula 2020-2) | https://youtu.be/07mdhEzuvn4 |
| 2 | Detectores de defeitos (aula 2020-2) | https://youtu.be/XkUjtlpxC2M |
| 2 | FLP, UIUC (Coursera) | https://www.coursera.org/lecture/cloud-computing/3-4-the-flp-proof-optional-1DJ7Y |
| 2 | FLP, Papers We Love | https://www.youtube.com/watch?v=Vmlj-67aymw |
| 2 | Detector de defeitos (externo) | https://www.youtube.com/watch?v=XfTmMlqerWk |
| 3 | Difusões, níveis de confiabilidade (21.1) | https://youtu.be/GcRpTUibVx0 |
| 3 | Difusões, URB (21.1) | https://youtu.be/1t4gCUVkKQk |
| 3 | Difusões, crash/recovery (20.2) | https://youtu.be/soRHUfJbU0Y |
| 3 | Difusões, ordem (20.2) | https://youtu.be/gKQaRFWa168 |
| 4 | Consenso, problema, algoritmo regular fail-stop | https://youtu.be/1UEmmqTLMCE |
| 4 | Consenso fail-stop uniforme e fail-noisy | https://youtu.be/LF1V8nZbmFc |
| 4 | Consenso fail-noisy | https://youtu.be/ZxAdTYYAhcI |
| 4 | Paxos, Heidi Howard | https://www.youtube.com/watch?v=s8JqcZtvnsM |
| 4 | Paxos, Rachid Guerraoui | https://www.youtube.com/watch?v=WX4gjowx45E |

O cronograma fica no SARC da PUCRS (link do Moodle "Cronograma"); ele não foi copiado.
