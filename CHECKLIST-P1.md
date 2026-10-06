# Checklist P1 - Sistemas Distribuídos (Dotti)

## 1. Fundamentos
- [ ] Π estático, passo atômico indivisível
- [ ] crash ⊂ omissão ⊂ bizantina, recovery amnésia+disco
- [ ] stubborn < fair-loss < perfect
- [ ] SMR: mesmo estado + mesma ordem + determinístico, 0.9->0.99
- [ ] Eleição async N msgs, sync 1 msg com T>atraso

## 2. Contratos
- [ ] Safety nada ruim, liveness algo bom eventual
- [ ] PL1 entrega, PL2 sem dupl, PL3 sem criação
- [ ] FLL1 infinito->infinito, SL1 1->infinito
- [ ] BEB1 remetente correto, RB4 correto->todos, URB4 qualquer->todos
- [ ] FIFO por remetente, causal ->, total mesma ordem

## 3. Físicos
- [ ] 1 relógio por processo C(t), rho, abre 2*rho*dt, ressinc delta/(2*rho)
- [ ] Cristian T+RTT/2, com I T+(RTT-I)/2, erro RTT/2-min, menor RTT
- [ ] Berkeley: mestre pergunta N, descarta outlier, manda diferença
- [ ] RTT=T1-T0

## 4. Lógicos
- [ ] -> local+envio+transitiva, || concorrente
- [ ] Lamport a->b => C(a)<C(b), recíproca falsa, max+1, (C,id)
- [ ] Vetorial e->e' sse VC<VC', incrementa próprio, max+incrementa, incomparável=concorrente

## 5. Cortes
- [ ] Corte válido se recebe=>enviou, P5
- [ ] Possibly existe foto, Definitely todo filme passa
- [ ] Snapshot FIFO+conexa, 1a marker grava, próximas fecham, sem FIFO mente/some

## 6. Sincronia
- [ ] Sync limite conhecido, async nenhum, parcial eventual+GST

## 7. FLP
- [ ] Sem tempo+1 crash não termina, existe execução sem decidir, L1 comuta L2 bivalente inicial L3 mantém

## 8. Detectores
- [ ] P forte+forte só Crash ∆ fixo sync 2n², ◇P eventual Suspect+Restore delay+=∆ parcial
- [ ] LE de P, Ω de ◇P, líder=maxrank(Π\suspeitos)

## 9. Modelos
- [ ] fail-stop P, fail-noisy ◇P/Ω, fail-silent nada=FLP, fail-recovery disco+stubborn, quorum crash >N/2
