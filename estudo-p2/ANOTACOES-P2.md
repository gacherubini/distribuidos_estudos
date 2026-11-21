# Sistemas Distribuídos – Anotações da sessão de estudo (P2)

Resumo do que foi conversado nas sessões de estudo para a P2 (prof. Dotti, PUCRS). A P2 cobre as unidades 4 e 5: consenso, Paxos, Raft, PBFT, blockchain e variações (difusão atômica, gerência de grupo, view synchrony, NBAC).

Versão online (doc): https://claude.ai/artifact/GSbu1FKKyaKg5bvVBpjJyK

## Roteiro da P2

1. Base: modelos de tempo, falhas, detectores, FLP ✅
2. Replicação e quórum ✅
3. Consenso: propriedades, regular x uniforme ✅
4. Máquina de estados replicada ✅
5. Paxos: fase 1 e fase 2, Paxos básico x Multi-Paxos ✅
6. Raft: eleição, log, termos, leituras ✅
7. Paxos x Raft x épocas (Q12) ✅
8. PBFT (3f+1, fases, view change) ✅ (rever a conta do 3f+1)
9. Blockchain 🔁 visto, mas REVISAR
10. Unidade 5: difusão atômica 🔁 (começou, não ficou claro, REVISAR); group membership, view synchrony, NBAC ⏳
11. As 16 questões da lista ⏳

## 1. Base

**Modelos de tempo**

- Síncrono: existe limite conhecido de atraso. Passou do limite, o processo caiu.
- Assíncrono: nenhum limite. Lento e morto são indistinguíveis.
- Parcialmente síncrono: assíncrono até um instante desconhecido, o **GST** (Global Stabilization Time). Depois dele, as mensagens chegam dentro de um limite. Ninguém sabe quando o GST acontece.

**Falhas**

- Crash: para e nunca volta.
- Crash-recovery: para e pode voltar, lembrando só do que está em disco.
- Bizantina: faz qualquer coisa, inclusive mentir.

**Detectores de defeito** (na prática: heartbeat + timeout)

- **P (perfeito)**: nunca suspeita de quem está vivo e sempre acaba suspeitando de quem caiu. Só existe no modelo síncrono.
- **◇P (eventualmente perfeito)**: pode errar antes do GST, depois para de errar. É o detector do modelo parcialmente síncrono.
- **Ω**: em algum momento todos confiam no mesmo líder correto. É o que Paxos e Raft usam.

**Por que P não funciona no parcialmente síncrono?** Antes do GST uma mensagem pode atrasar o quanto quiser. Qualquer timeout pode estourar com um processo vivo e lento, e o P suspeitaria errado, quebrando sua promessa.

**FLP**: num sistema **assíncrono**, se ao menos um processo **pode** cair (basta a possibilidade), nenhum algoritmo **determinístico** garante que o consenso **sempre termina**.

- É um teorema, um limite, não algo que se "usa".
- Quebra a **terminação (liveness)**, não a segurança: os algoritmos nunca decidem errado, mas podem ficar travados.
- Paxos, Raft e PBFT são determinísticos, então o FLP vale para eles. Escapam assumindo sincronia parcial (terminam depois do GST).
- Algoritmos aleatorizados (ex.: Ben-Or) escapam terminando com probabilidade 1.
- Raft: segurança nunca depende de tempo; para terminar, usa timeouts de eleição aleatórios (150 a 300 ms) para evitar empates eternos.

## 2. Replicação e quórum

- Replicar = guardar o mesmo dado em várias máquinas para tolerar quedas.
- **Quórum** = maioria (mais da metade).
- Duas maiorias sempre se cruzam: o nó em comum garante que o dado confirmado não se perde.
- Tolera f falhas se **f < N/2** (questão 13). 5 nós aguentam 2 quedas; 4 nós aguentam só 1 (maioria = 3). Por isso clusters usam número ímpar.

## 3. Consenso

Cada processo propõe um valor; todos devem decidir um só. Está por trás de Paxos, Raft, PBFT, blockchain e da máquina de estados replicada (broadcast simples e relógios lógicos não precisam de consenso). **Consenso é o problema; Paxos, Raft e PBFT são algoritmos que o resolvem.**

**Propriedades (consenso regular)**

1. **Terminação**: todo processo correto uma hora decide.
2. **Validade**: o valor decidido foi proposto por alguém (ninguém inventa). A definição não fala de líder; líder é detalhe de implementação.
3. **Integridade**: cada processo decide uma única vez, não muda de ideia.
4. **Acordo**: dois processos corretos nunca decidem valores diferentes.

**Regular x uniforme**

- Regular: acordo só entre os corretos. Um processo pode decidir "saldo 100", cair, e os outros decidirem "200" sem violar nada.
- Uniforme: ninguém decide diferente, nem quem caiu. Importa em banco de dados porque a réplica pode ter avisado um cliente antes de cair.
- **Raft e Paxos garantem acordo uniforme**: só confirmam após a maioria gravar, e o próximo líder obrigatoriamente tem o valor.

## 4. Máquina de estados replicada (SMR)

Mesmo estado inicial + mesmos comandos + mesma ordem + execução determinística = réplicas iguais. O problema vira concordar na ordem do **log**: um consenso por posição do log. É o que o Raft faz.

## 5. Paxos – fase 1 (questão 7)

- O novo líder manda **prepare** com número de rodada maior; uma maioria responde com o último valor que aceitou (se aceitou).
- Regra: se alguma resposta traz valor, o líder **é obrigado** a propor o valor da rodada mais alta, mesmo que só um nó conheça. Só propõe valor novo se ninguém da maioria aceitou nada.
- Se o único nó que conhecia o valor caiu: tudo bem propor outro, porque o valor nunca foi escolhido (escolher exige maioria), então ninguém foi avisado.
- Se o valor foi escolhido, uma maioria aceitou; como maiorias se cruzam, algum nó da maioria do prepare o conhece. É o coração do Paxos.

## 6. Raft

- Um **líder** recebe comandos e replica para os **followers**; comando confirmado quando a maioria grava.
- Followers ouvem heartbeats; sem ouvir por um **election timeout**, viram candidatos e pedem voto. Maioria = novo líder.
- Uso real: etcd (Kubernetes), testado no T2.

**Exemplo do Pix (5 servidores, cada um com log + estado em disco)**

1. O app manda o pedido para um servidor; se não é líder, redireciona.
2. Líder adiciona ao log: "posição 42, termo 3: Pix de 50 do Gabriel pro João".
3. Envia aos followers via **AppendEntries**.
4. Cada follower grava em disco e responde ok.
5. Com 3 cópias (contando a dele), a entrada está **commitada**: o líder aplica no estado e responde ao app.
6. No próximo heartbeat, avisa que a 42 foi commitada e os followers aplicam.

Nenhum saldo muda antes da maioria gravar. Quem concorda são os servidores, não o cliente.

**Leitura obsoleta (stale read, experimento 3 do T2)**

- Ler de um follower que ainda não aplicou a entrada mostra valor antigo.
- Solução: leitura passa pelo líder, que confirma com a maioria que ainda é líder → leitura **linearizável** (mais lenta).
- Formas: o follower redireciona ao líder, ou **ReadIndex** (etcd): follower pede ao líder o último índice commitado, o líder confirma liderança com a maioria, o follower espera aplicar até ali e responde.
- Por que confirmar liderança: numa partição, o líder antigo pode estar isolado enquanto o outro lado elege um novo líder; sem confirmar, ele responderia dados velhos.
- Ler direto dos followers sem isso = **consistência eventual** (mais rápido).

**Visualização**: thesecretlivesofdata.com/raft (parte de partição de rede).

## 7. Paxos – fase 2, papéis e Multi-Paxos

**Fase 2 (accept / accepted)**

- O líder manda **accept** com o número da rodada e o valor (o que a fase 1 obrigou, ou um novo se ninguém tinha aceitado nada).
- Cada nó aceita se **não prometeu** nada para uma rodada maior. Basta ter prometido, mesmo sem ter recebido valor.
- Quando a maioria aceita, o valor está **escolhido**.
- Exemplo: o nó prometeu para a rodada 5; chega atrasado um accept da rodada 3 → recusa. É isso que tira o líder antigo do jogo.

**Resumo das duas fases**

1. **Prepare / promise**: o proposer manda só o número da rodada. A maioria promete ignorar rodadas menores e devolve o último valor aceito (com a rodada dele), se houver.
2. **Accept / accepted**: o proposer manda o valor; maioria aceitou = valor escolhido.

**Quem vira líder no Paxos**

- Não há eleição embutida. Qualquer **proposer** que suspeite do líder (detector) escolhe uma rodada maior que todas que já viu e manda prepare.
- Vira líder quando a **maioria promete**, tendo informação ou não. A informação nas respostas só decide **qual valor** ele propõe.
- "Rodada mais alta": se chegam "aceitei Pix 50 na rodada 2", "aceitei Pix 80 na rodada 4" e "nada", ele é obrigado a propor Pix 80.
- Números de rodada únicos: contador + ID do nó (nó 2: 1.2, 2.2…; nó 3: 1.3, 2.3…).
- Risco: dois proposers se atropelando (5, 6, 7…) sem terminar. Na prática usa-se Ω para escolher um líder só, ou espera aleatória.

**Paxos básico x Multi-Paxos**

- Paxos básico decide **um valor só**; cada valor novo é uma instância nova, com as duas fases (até o mesmo líder refaz a fase 1).
- Multi-Paxos decide o **log inteiro**: roda a fase 1 uma vez para ter um líder estável e depois só a fase 2 por posição, até o líder cair. Resultado: **menos mensagens** (não mensagens maiores).
- É o Multi-Paxos que se compara com o Raft.

## 8. Paxos x Raft x épocas (Q12)

- Os três usam um número que só cresce: **ballot/rodada** (Paxos), **termo** (Raft), **época** (livro do Cachin/Guerraoui/Rodrigues, o *leader-driven consensus* do módulo 11). Mensagem com número velho é ignorada.
- **Eleição**: no Raft qualquer um se candidata, mas só ganha quem tem o log atualizado (o eleitor compara a última entrada: primeiro o termo, depois o tamanho). No Paxos qualquer um vira líder e a fase 1 traz os valores. No Raft a "fase 1" fica embutida na eleição.
- **Eleição no Raft**: quem estoura o timeout aumenta o termo, vota em si e manda **RequestVote** (termo + última entrada do log). Cada nó vota em um só candidato por termo. Candidato desatualizado não fecha maioria; os relógios seguem e outro nó tenta com termo maior.
- **Log**: o Raft tem log contínuo, sem buracos, tudo commitado em ordem. No Multi-Paxos a posição 7 pode ser decidida antes da 5.
- **Líder no Raft manda em tudo**: nunca apaga o próprio log; followers que divergem copiam o do líder.
- **Clareza**: o Raft foi feito para ser fácil de entender e implementar (etcd, Consul). O Paxos é mais geral e deixa muita coisa em aberto.
- Em comum, e o que importa para a prova: maioria + número que só cresce.

## 9. Tipos de falha (do mais leve ao mais grave)

1. **Crash**: para e nunca volta.
2. **Omissão**: está vivo, mas às vezes deixa de enviar ou receber mensagens (sem querer). De fora parece lento ou morto.
3. **Crash-recovery**: cai e pode voltar, lembrando só do que está em disco.
4. **Bizantina**: faz qualquer coisa, inclusive mentir ou mandar mensagens diferentes para cada nó (servidor hackeado, nó de blockchain tentando gasto duplo). Nome vem dos generais bizantinos com traidores.

Crash ⊂ omissão ⊂ bizantina. **Paxos e Raft aguentam crash, crash-recovery e mensagens perdidas, mas não aguentam mentira.** Por isso existe o PBFT.

## 10. PBFT (Practical Byzantine Fault Tolerance)

- **Consenso é o problema; PBFT é um algoritmo** (um protocolo, não uma biblioteca; o BFT-SMaRt é uma biblioteca que implementa) que resolve consenso quando nós podem mentir.

**Por que 3f + 1**

- N = total de nós, f = traidores. Você só pode esperar **N − f** respostas (o traidor pode ficar calado e você travaria).
- Entre essas respostas, até f podem ser mentira. Os honestos que sobram (N − 2f) precisam ser mais que f → **N ≥ 3f + 1**.
- Com 3 nós (C traidor): espera 2 respostas, A diz 50, C diz 80 → 1 a 1, travou.
- Com 4 nós (D traidor): espera 3, A e B dizem 50, D diz 80 → 2 a 1, a verdade ganha.
- Tabela: f = 1 → 4 nós; f = 2 → 7 nós; f = 3 → 10 nós. Ou seja, **dois honestos por traidor, mais um**. f = (N − 1) ÷ 3, arredondado para baixo.
- Compare com crash: só **2f + 1** (maioria), porque quem cai fica calado mas não mente.

**Funcionamento (4 nós, primário = 0, Pix de 50)**

1. **Request**: cliente manda o pedido ao primário.
2. **Pre-prepare**: primário dá número de sequência ("posição 42: Pix de 50") e manda aos outros.
3. **Prepare**: cada réplica repassa a todas "recebi do primário que a 42 é Pix de 50". Detecta primário que manda coisas diferentes a cada um. Com 2f + 1 mensagens iguais (3), está **preparada**.
4. **Commit**: cada réplica avisa todas "estou preparada". Com 2f + 1 commits, executa.
5. **Reply**: cada réplica responde ao cliente; o cliente espera **f + 1 respostas iguais** (2), garantindo ao menos uma honesta.

- Não se descobre quem é o traidor: só se esperam respostas iguais suficientes. Mensagens são **assinadas** (o traidor mente no próprio nome, não finge ser outro).
- Primário traidor (calado ou contraditório) → timeout → troca de líder = **view change**.
- Todo mundo fala com todo mundo duas vezes → **O(N²)** mensagens por pedido (N³ no view change); não escala para muitos nós.

**Lado do cliente**

- N, f e as chaves públicas das réplicas são **configuração fixa** do cliente; não podem vir do back-end na hora (um traidor diria "basta 1 resposta").
- Na prática: front-end → (load balancer) → um servidor seu que roda a biblioteca cliente PBFT: manda ao primário, confere assinaturas, espera f + 1 iguais e devolve. Diferente de um load balancer comum, ele coleta respostas de **todas** as réplicas.
- Esse servidor vira ponto de confiança: se for invadido, o PBFT não protege. Em blockchain cada usuário costuma rodar o próprio cliente/nó.
- Mudar o número de réplicas com o sistema rodando exige que todos concordem na nova configuração → gerência de grupo (unidade 5).

## 11. Blockchain 🔁 REVISAR

Marcado como "ainda quero estudar mais".

- Blockchain = **consenso bizantino com grupo aberto**: não se sabe o N, qualquer um entra e sai.
- Não dá para contar votos por identidade: um atacante cria mil identidades falsas = **ataque Sybil**.
- **Proof of Work** (Bitcoin): o voto vale por poder computacional, não por identidade. Analogia: PBFT = reunião de condomínio (todo mundo se conhece, 1 voto cada); blockchain pública = votação aberta na internet.
- Exemplo de uso: **gasto duplo** (mandar o mesmo bitcoin para duas pessoas). O consenso decide qual transação entra primeiro, como o log do Raft.
- Como se "mede" o poder: ninguém mede; o minerador chuta um **nonce** até o hash do bloco começar com vários zeros. Mais máquinas = mais chutes por segundo (**hashrate**) = mais blocos. Conferir é barato.
- Forks: dois blocos ao mesmo tempo → segue a **cadeia mais longa**; o outro é descartado.
- **PoW = consenso probabilístico** (nunca 100% final; espera-se ~6 confirmações). **PBFT = consenso determinístico** (commitou, é final).
- Validadores conhecidos (**PoA**, permissionada) → família PBFT: **Tendermint**, **HotStuff**, finalidade imediata.

**Os 4 pontos para a prova**: (1) consenso bizantino aberto; (2) Sybil → PoW troca voto por poder computacional; (3) PoW probabilístico x PBFT determinístico; (4) PoA usa família PBFT. O hash/nonce dificilmente cai em detalhe.

## 12. Unidade 5 🔁 REVISAR

**Difusão atômica (broadcast de ordem total)** – começou, não ficou claro:

- Todos entregam **as mesmas mensagens, na mesma ordem**. É o log do Raft / máquina de estados replicada.
- **Difusão atômica e consenso são equivalentes**:
  - consenso → difusão atômica: um consenso por posição ("qual é a próxima mensagem?");
  - difusão atômica → consenso: cada um difunde sua proposta e todos decidem a **primeira** entregue (ordem igual para todos → mesma decisão).
- Consequência: o FLP também vale para a difusão atômica.

Ainda não vistos: gerência de grupo (group membership), view synchrony, NBAC.

## 13. Sessão de 21/11: roteiro em 31 tópicos

Nesta sessão passamos do tópico 1 ao 18, um por um. Legenda: ✅ visto, 🔁 rever, ⏳ não visto.

| # | Tópico | Questão | Status |
| --- | --- | --- | --- |
| 1 | Modelos de tempo: síncrono, assíncrono, parcialmente síncrono | | ✅ |
| 2 | Tipos de falha: crash, omissão, crash-recovery, bizantina | | ✅ |
| 3 | Detectores P, ◇P, Ω; fail-stop x fail-noisy | Q3 | ✅ |
| 4 | FLP | Q2 | ✅ |
| 5 | Quórum: f < N/2 | Q13 ★ | ✅ |
| 6 | Modelos de consistência | | ✅ |
| 7 | Checar linearizabilidade; CAP; stale read | | ✅ |
| 8 | Problema do consenso: 4 propriedades | Q1 | ✅ |
| 9 | Regular x uniforme | | ✅ |
| 10 | Consenso fail-stop x fail-noisy | Q3 | ✅ |
| 11 | Consenso com épocas: lock-in e terminação | Q4, Q5 | ✅ |
| 12 | Máquina de estados replicada | | ✅ |
| 13 | Difusão atômica | | ✅ |
| 14 | Paxos fase 1 | Q7 ★ | ✅ |
| 15 | Paxos fase 2 e duelo de proposers | | ✅ |
| 16 | Multi-Paxos | | ✅ |
| 17 | Paxos Made Moderately Complex | Q6 ★, Q8 | ✅ |
| 18 | Raft: eleição | | 🔁 |
| 19 | Raft: replicação do log | | ⏳ |
| 20 | Raft: troca de líder; por que é mais claro | Q9, Q10 | ⏳ |
| 21 | Raft: 4 passos e N+f+1 mensagens | Q11 | ⏳ |
| 22 | Época x ballot x termo | Q12 | ✅ |
| 23 | Por que 3f+1 | Q14 | 🔁 |
| 24 | Fases do PBFT | Q15 | ✅ |
| 25 | View change e O(N³) | Q16 | ⏳ |
| 26 | Blockchain | | 🔁 |
| 27 | TRB | | ⏳ |
| 28 | Fast consensus | | ⏳ |
| 29 | NBAC x 2PC | | ⏳ |
| 30 | Group membership | | ⏳ |
| 31 | View synchrony | | ⏳ |

**O que ficou claro hoje**

- Síncrono = limite **conhecido** de atraso, não request-resposta.
- Parcialmente síncrono é o modelo (o GST). Quem se regula é o detector ◇P: a cada suspeita errada, o timeout cresce ∆.
- No assíncrono puro não existe detector nenhum.
- P nunca acusa vivo. ◇P acusa no começo, pede desculpa (Restore) e para de errar.
- Fail-stop = crash + P, aguenta f < N. Fail-noisy = crash + ◇P ou Ω, precisa de maioria (f < N/2).
- Linearizável: depois que a escrita terminou, ou que alguém já leu o valor novo, ninguém lê o velho.
- Stale read do E3 do T2: o banco eventual responde OK antes de copiar para os outros nós.
- Não uniforme: o DB responde OK sozinho e morre, e o Pix some. Uniforme: só responde OK depois que a maioria gravou.
- O Pix só se perde se a maioria morrer. Nesse caso o sistema trava, mas não decide errado.
- Difusão atômica: cada DB propõe o que tem, o consenso escolhe o grupo, todos ordenam pela mesma regra e entregam. Quem decide a ordem é o consenso, não a chegada.
- Épocas = Paxos com outros nomes: ler = prepare, escrever = accept.
- Paxos fase 1: herda o **valor** da rodada mais alta, mas propõe na **própria** rodada.
- MMC: réplica (garçom), líder (gerente, com scouts para a fase 1 e commanders para a fase 2), acceptor (caderno). São 6 passos.
- Raft: timeout aleatório, um voto por termo, só vota em quem tem log pelo menos tão atualizado. O heartbeat é o AppendEntries: avisa que o líder está vivo e leva as entradas novas.
- Visualizador do Raft: [raft.github.io](https://raft.github.io/) (RaftScope).

## Para revisar / próximos passos

1. Rever Raft e Paxos com calma antes de seguir (eleição, log, heartbeat, as duas fases).
2. Continuar do tópico 19 (replicação do log no Raft) até o 31.
3. Blockchain (seção 11) e a conta do 3f + 1.
4. Unidade 5 inteira: TRB, fast consensus, NBAC, group membership, view synchrony.
5. As 16 questões da lista (destaque: 6, 7 e 13).

*Atualizado em 21/11/2026.*
