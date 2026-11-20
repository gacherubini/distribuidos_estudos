# Trabalho 1 - DiMEx + Snapshot

Entrega no Moodle em 30/09/2026 ("Entrega do T1 - DiMex + Snapshot"), com apresentação na mesa do professor.

## Template

`template-DiMEx-SD.zip`, extraído em [template/SD](template/SD):

| Arquivo | Papel |
| --- | --- |
| `PP2PLink/PP2PLink.go` | perfect point-to-point link sobre TCP (módulo 02) |
| `DIMEX/DIMEX-Template.go` | esqueleto do módulo de exclusão mútua distribuída; o aluno implementa `handleUponReqEntry`, `handleUponReqExit`, `handleUponDeliverRespOk` e `handleUponDeliverReqEntry` |
| `useDIMEX.go`, `useDIMEX-f.go` | aplicações de teste que usam o DiMEx |
| `chatComPPLink.go` | exemplo de chat sobre o PP2PLink |

O algoritmo é exclusão mútua distribuída com relógio lógico (Ricart-Agrawala, estados `noMX`, `wantMX`, `inMX`), e o snapshot é Chandy-Lamport (módulo 05). Ver [04-relogios-logicos](../04-relogios-logicos/README.md) e [05-estados-globais](../05-estados-globais/README.md).

O código entregue pelo seu grupo não está no Moodle de forma acessível (o link de envio retornou página de erro). Se quiser ele aqui, copie a pasta do seu T1 para `18-trabalho-1/entrega/`.
