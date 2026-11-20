# Trabalho 2 - Consistência, latência e vazão em armazenamento replicado

Enunciado: [enunciado_T2-v2.pdf](enunciado_T2-v2.pdf) (revisado em 18/11/2026). Texto em [../texto/enunciado_T2-v2.txt](../texto/enunciado_T2-v2.txt).

**Escopo (aviso de 11/11/2026): só os experimentos E1, E2 e E3 são obrigatórios.** E4 a E6 são opcionais.

## Objetivo

Medir o custo da consistência forte (consenso) contra a consistência eventual, relacionando os resultados com rounds de consenso, quorum e CAP (CGR cap. 5 e 7, indicar seções).

## Montagem

- 3 nós por sistema, em Docker Compose. O armazenamento não é implementado: o trabalho é configurar, instrumentar e medir.
- Um sistema de cada classe, ambos chave-valor:
  - **Forte (linearizável):** etcd (Raft), Consul KV (Raft), ZooKeeper (ZAB, `sync()` antes de `getData`), TiKV.
  - **Eventual:** Riak KV, Redis com réplicas assíncronas (ler nas réplicas), Cassandra/ScyllaDB com RF=3 e CL=ONE.
- Conferir na documentação que a configuração escolhida tem a semântica da classe (vale nota). Registrar hardware, versões, fsync e parâmetros de replicação.

## Gerador de carga (loop fechado)

N threads cliente (Go, Python ou k6). Cada thread, sem pausa:

1. sorteia 80% GET / 20% PUT, chave uniforme entre 10.000, valor de 256 B (semente fixa);
2. `t0`, envia, espera resposta ou timeout (ex.: 2 s);
3. `t1`, registra amostra com timestamp absoluto (início, latência, operação, sucesso/erro). Timeout conta como erro, sem latência;
4. repete.

Monitorar a CPU do gerador: se ele saturar antes do cluster, o platô medido é do gerador.

## Experimentos obrigatórios

| Exp. | O que fazer | O que entregar |
| --- | --- | --- |
| **E1 Saturação** | N = 1, 2, 4, ..., 512; 2 min por ponto, descartar 30 s iniciais | curva p99 × vazão efetiva, os dois sistemas no mesmo gráfico; N ótimo (maior vazão/p99), razão nesse ponto e vazão máxima sustentada (platô com ≥ 2 pontos) |
| **E2 Baseline** | N ótimo do E1, 3 min, sem falhas | p50, p95, p99 de GET e PUT e vazão efetiva |
| **E3 Stale reads** | coordenador faz `PUT(k, v)` com v crescente no nó 1; quando o PUT retorna OK, faz `GET(k)` em outro nó (no Redis, numa réplica). Stale = valor lido menor que o último v confirmado. ≥ 10.000 pares por condição | taxa de stale reads, com o nível de consistência de escrita e leitura configurado. Na classe forte, qualquer stale read é erro de configuração |

O enunciado pede E3 também com a latência elevada do E4. Como o E4 virou opcional, confirme com o professor se essa segunda condição ainda vale.

## Perguntas do relatório (obrigatórias)

1. O que limitou a vazão de cada sistema no E1?
2. Por que o consenso restringe o scale-out de escritas?
3. Que características da implementação (não só do protocolo) contribuíram?
4. Quais stale reads foram observados e em que condições?

### Como a teoria responde (rascunho para estudo)

- **Q2.** No Raft toda escrita passa pelo líder, que precisa replicar a entrada do log numa maioria (2 de 3) antes de responder: pelo menos um round trip líder→seguidores por escrita, mais fsync. Adicionar nós não divide o trabalho de escrita; aumenta o número de réplicas que o líder precisa alimentar e o tamanho do quorum. O líder é gargalo e ponto de serialização.
- **Q1.** Forte: CPU/rede do líder e fsync do log (o batching do etcd ajuda). Eventual: a escrita é local no coordenador (CL=ONE) e qualquer nó atende, então o limite costuma ser a CPU do cluster ou do gerador.
- **Q4.** No eventual, o GET no nó 3 pode chegar antes da replicação assíncrona do PUT: stale read. No etcd com leitura linearizável (ReadIndex: o líder confirma a liderança com a maioria antes de responder) não deve haver nenhum. Com leitura `serializable` no etcd, o seguidor responde do estado local e pode haver stale.
- **Linearizabilidade e modelos:** ver [16-consistencia-dados-replicados](../16-consistencia-dados-replicados/README.md). **Raft:** ver [12-paxos-e-raft](../12-paxos-e-raft/README.md).

## Entrega e apresentação

Código e scripts reprodutíveis (compose, adaptadores, scripts) e relatório. Na apresentação, reproduzir o E2 ao vivo e responder perguntas sobre resultados e interpretação.

## Anexos (só informativos)

[anexos-ApenasInformativo](anexos-ApenasInformativo/): `apendice_ambiente_docker.pdf` e `lab/` (compose de etcd, Redis e Cassandra; scripts `latencia_on.sh`/`latencia_off.sh` com `tc netem`, `particao.sh`, `cura.sh`, `rtt.sh`). O professor avisa que foram gerados com IA, não foram testados por ele e podem precisar de ajustes.
