# Módulo 05 - Computações distribuídas e estados globais

## O que este módulo cobre

Slides 3b (Computações Distribuídas: Estados Globais em Sistemas Distribuídos), páginas 1 a 58 do texto extraído. O material segue o artigo de Babaoglu e Marzullo, "Consistent Global States of Distributed Systems: Fundamental Concepts and Mechanisms" (capítulo 4), e reusa figuras de Coulouris (11.14 e 11.15) e a Figure 10 do artigo. As citações usam o marcador PAGE do texto; no PDF, o rodapé impresso costuma estar uma unidade à frente a partir da página do artigo, então guie-se pelo título.

Tópicos cobertos:

- modelo do sistema assíncrono com comunicação confiável (slide 4);
- histórias local e global, prefixos e relação causal (slide 5);
- estado local, estado global, corte, fronteira e corte consistente (slides 6 a 8);
- semântica de interleaving, execução (run) e reticulado de estados globais (slide 9);
- relógios vetoriais e as propriedades 1 a 7 (slides 11 a 14);
- monitoração contínua e construção do espaço de estados globais (slides 15 a 46);
- algoritmos de avaliação de possibly e definitely (slides 47 a 49);
- estado de canal, snapshot de Chandy-Lamport e o exemplo com m e m' (slides 50 a 58);
- consequências da topologia fortemente conexa e de canais FIFO (slides 51 e 58).

## Conceitos e definições

### Modelo do sistema (slide 4)

O módulo assume:

- um conjunto finito de processos Π = {p1, ..., pn};
- processos se comunicam apenas trocando mensagens;
- a comunicação é confiável;
- não existe limite temporal para uma mensagem ser recebida nem para um processo fazer progresso.

Ou seja, o sistema é assíncrono e as mensagens não se perdem. Todo o raciocínio deste módulo convive com atrasos arbitrariamente grandes.

### Histórias, prefixos e relação causal (slide 5)

A história local de um processo pi é a sequência dos seus eventos, `hi = <ei1, ei2, ei3, ...>`.
O prefixo de tamanho k da história local, escrito hik, é a sequência dos primeiros k eventos desse processo. O prefixo vazio é hi0. Não existe tempo global: cada processo só enxerga a própria sequência.

A história global da computação é o conjunto dos eventos de todos os processos, `H = h1 ∪ h2 ∪ ... ∪ hn`.
A relação causal → é a menor relação sobre H que satisfaz:

- ordem local: se eik e eil pertencem a hi e k < l, então eik → eil;
- envio e recebimento: se ei = send(m) e ej = receive(m), então ei → ej;
- transitividade: se e → e' e e' → e'', então e → e''.

Uma computação distribuída é o conjunto parcialmente ordenado (H, →). A relação é parcial: dois eventos de processos diferentes podem ser incomparáveis, e nesse caso são concorrentes ou independentes.

### Estado local, estado global e corte (slides 6 e 7)

Seja σik o estado local do processo pi imediatamente depois do evento eik. O estado σi0 é o estado inicial, antes de qualquer evento.

O estado global de uma computação distribuída é uma n-upla de estados locais, `Σ = (σ1, σ2, ..., σn)`.
Um corte de uma computação distribuída é um subconjunto C de H que contém um prefixo inicial de cada história local, `C = h1c1 ∪ h2c2 ∪ ... ∪ hncn`.
Os índices (c1, ..., cn) dizem quantos eventos de cada processo entram no corte. Cada corte tem um estado global correspondente, a n-upla (σ1c1, ..., σncn).

A fronteira do corte é o conjunto dos últimos eventos incluídos em cada processo: (e1c1, ..., encn). A fronteira é o que define o "instante" do corte.

Um corte C é consistente se:

```
∀ e, e' em H: (e ∈ C) ∧ (e' → e) ⇒ e' ∈ C
```

Ou seja, C é fechado para a esquerda na relação causal: se um evento está no corte, tudo que o causou também está. Um estado global consistente é o estado correspondente a um corte consistente.

A leitura gráfica: desenhe os processos como linhas paralelas e as mensagens como setas. O corte é consistente se toda seta que cruza o corte tem a base à esquerda e a ponta à direita. Se uma seta cruza ao contrário (recebimento dentro, envio fora), o corte é inconsistente (slide 8).

O slide 8 mostra dois cortes no sistema em que processos trocam req e resp. C é consistente. C' não é: o corte inclui um processo que já recebeu uma requisição de outro processo que não registra tê-la enviado.

### Semântica de interleaving e história causal (slides 9 e 10)

Uma execução (run) R é uma sequência de eventos, `R = <e1, e2, e3, ...>`. R é consistente se todos os eventos respeitam a relação causal, isto é, se a ordem total de R é uma extensão da ordem parcial (H, →). Cada execução resulta numa sequência de estados globais Σ0 Σ1 Σ2 ..., e cada estado é obtido do anterior pela execução de um único evento em um único processo. O termo execução denota tanto a sequência de eventos quanto a sequência de estados resultante.

Se a execução é consistente, os estados globais obtidos também são consistentes. A relação "leva a" (leads to) liga Σi-1 a Σi em R. O conjunto de todos os estados globais de uma computação, com a relação "leva a", forma um reticulado com n eixos ortogonais, um por processo. O reticulado aparece no material como a grade de estados Σij.

Um run precisa ser apenas compatível com cada história local. Ele não precisa corresponder a uma execução possível do sistema. Vários runs diferentes podem existir para a mesma computação.

A história causal do evento e na computação (H, →) é:

```
θ(e) = { e' ∈ H | e' → e } ∪ { e }
```

Propriedades:

- e → e' se e somente se θ(e) ⊂ θ(e');
- θ(e) é o menor corte consistente que inclui e.

Isso conecta os dois vocabulários: eventos e cortes. Incluir e num corte consistente obriga a incluir θ(e) inteiro.

### Relógios vetoriais (slides 11 e 12)

Cada processo carrega um vetor VC de n inteiros. A componente VC(ei)[j] é o número de eventos de pj que precedem causalmente o evento ei de pi. A componente do próprio processo conta os eventos executados até ei, inclusive.

Regras de atualização (slide 11):

```
se ei é evento interno ou envio de mensagem:
    VC(ei)[i] := VC[i] + 1
se ei = receive(m):
    VC(ei) := max(VC, TS(m))        // máximo componente a componente
    VC(ei)[i] := VC[i] + 1
```

O envio carrega o vetor no campo TS(m). O recebimento faz merge pelo máximo e depois incrementa a própria componente.

Uma leitura útil: VC(ei)[j] responde "quantos eventos de pj estão no passado causal de ei". O slide 11 enuncia a versão escalar: a história causal de um evento é um prefixo de cada história local, então cada processo contribui com um único número para esse retrato, e o vetor de n dimensões guarda a história causal inteira.

### Monitoração contínua e espaços de estados (slides 16 e 17)

Na monitoração contínua, cada processo carimba seus eventos com relógios vetoriais, em sequência, criando um prefixo da sua computação. A cada instante, cada processo tem um prefixo da história local. Analisando os prefixos, um monitor pode:

- detectar eventos dependentes;
- detectar eventos independentes;
- calcular cortes consistentes;
- construir o espaço de estados globais possíveis e as transições entre eles.

O slide 17 chama isso de "de observações locais a estados globais possíveis". O preço é combinatório: o número de estados globais cresce como O(k^n), com k eventos por processo.

## Especificações e propriedades

### Propriedades 1 a 3: causalidade e concorrência (slide 12)

Sejam V e V' vetores e V ≤ V' a comparação componente a componente.

- Propriedade 1 (Strong Clock Condition): e → e' se e somente se VC(e) < VC(e').
- Propriedade 2 (Simple Strong Clock Condition): seja ei evento em pi e ej evento em pj, com i ≠ j. Então ei → ej se e somente se VC(ei)[i] ≤ VC(ej)[i]. Em palavras: pj registra, em ej, pelo menos tantos eventos de pi quantos ei já tinha.
- Propriedade 3 (Concurrency): ei e ej são concorrentes se e somente se VC(ei)[i] > VC(ej)[i] e VC(ej)[j] > VC(ei)[j]. Cada um não tem registro do evento do outro.

### Propriedades 4 e 5: consistência de cortes (slide 13)

- Propriedade 4 (Inconsistência de pares): ei é inconsistente com ej, para i ≠ j, se e somente se VC(ei)[i] < VC(ej)[i] ou VC(ej)[j] < VC(ei)[j]. A leitura: um dos eventos depende de um evento posterior ao cut point do outro processo. Dois eventos assim não podem estar juntos na fronteira de um corte consistente. Dois eventos causalmente relacionados ainda podem ser consistentes entre si; a propriedade detecta exatamente o caso de um recebimento entrar no corte sem o envio correspondente.
- Propriedade 5 (Corte Consistente): um corte definido por (c1, ..., cn) é consistente se e somente se, para todo i e todo j com 1 ≤ i, j ≤ n, `VC(eici)[i] ≥ VC(ejcj)[i]`.
Em palavras: o evento de corte do processo pi deve conhecer, do próprio pi, pelo menos tantos eventos quanto qualquer outro evento de corte conhece de pi. Nenhum evento de corte pode ter visto mais do processo pi do que o próprio pi viu no corte.

Essa é a propriedade que permite testar consistência localmente, sem esperar por um "tempo global". Ela reaparece nos algoritmos de detecção e na construção dos níveis do reticulado.

### Propriedades 6 e 7 (slide 14)

- Propriedade 6 (Contagem): o número de eventos que precedem causalmente ei em toda a computação é `#(ei) = (Σj=1..n VC(ei)[j]) - 1`.
- Propriedade 7 (Detecção fraca de lacuna): sejam ei evento em pi e ej evento em pj. Se VC(ei)[k] < VC(ej)[k] para algum k ≠ j, então existe um evento ek tal que ¬(ek → ei) e ek → ej. O slide imprime a condição como k ≥ j; o artigo usa k ≠ j. A propriedade é fraca porque, em geral, não se conclui que os três eventos formam uma cadeia ei → ek → ej.

### Possibly e Definitely (slide 47)

Para um predicado Φ sobre estados globais, o artigo define dois predicados sobre a computação inteira:

- Possibly(Φ): existe uma observação consistente O da computação e um estado global de O em que Φ vale. Em termos de linearizações: alguma linearização passa por um estado em que Φ vale.
- Definitely(Φ): para toda observação consistente O, existe um estado global de O em que Φ vale. Toda linearização passa por um estado em que Φ vale.

Duas observações do artigo que evitam erros comuns: Possibly e Definitely não são duais, então pode valer ao mesmo tempo Possibly(¬Φ) e Definitely(Φ); e se Φ é estável, ou seja, uma vez verdadeiro permanece verdadeiro, então Possibly(Φ) é equivalente a Definitely(Φ). Deadlock e terminação são predicados estáveis.

### Propriedades do snapshot (slides 50 a 58, artigo seção 13.2)

Seja Σa o estado global em que o protocolo de snapshot é iniciado, Σf o estado em que ele termina e Σs o estado global gravado.

- Σs é consistente.
- O run real pode nunca passar por Σs.
- Existe um run que passa por Σa, depois por Σs e depois por Σf. O estado gravado fica "entre" o início e o fim da coleta.
- Um evento que ocorre antes de o processo gravar seu estado é pré-gravação; depois, é pós-gravação. A consistência significa que nenhum evento pós-gravação precede causalmente um evento pré-gravação.

## Algoritmos

### Avaliação de possibly (slide 48, artigo Figure 17)

Pseudocódigo do slide, para H com N processos:

```
L := 0
States := { (s1, ..., sN) }                 // estado global inicial
while (Φ(S) = False para todo S em States)
    L := L + 1
    Reachable := { S' : S' alcançável em H a partir de algum S em States
                       ∧ level(S') = L }
    States := Reachable
end while
output "possibly Φ"
```

O slide escreve level(S) = L; a condição correta é sobre S', o estado de destino, que tem exatamente L eventos executados.

Passo a passo:

1. O monitor começa no nível 0, com o estado inicial.
2. Em cada iteração, sobe um nível e monta todos os estados alcançáveis do novo nível a partir dos estados do nível anterior.
3. Para cada transição, um único processo executa um único evento. A propriedade 5 filtra os estados inconsistentes.
4. Se algum estado do nível atual satisfaz Φ, o laço termina e a resposta é "possibly Φ".
5. Se Φ nunca aparece e o espaço se esgota, a resposta é falsa. O artigo inclui essa verificação explicitamente (retorna false ao chegar ao estado final); o slide omite o caso.

Complexidade: o algoritmo é linear no número de estados globais, mas o número de estados é O(k^n), com k o número máximo de eventos de um processo.

### Avaliação de definitely (slide 49, artigo Figure 18)

Pseudocódigo do slide:

```
L := 0
if Φ(s10, ..., sN0) then
    States := {}
else
    States := { (s10, ..., sN0) }
end if

while (States ≠ {})
    L := L + 1
    Reachable := { S' : S' alcançável em H a partir de algum S em States
                       ∧ level(S') = L }
    States := { S em Reachable : Φ(S) = False }
end while
output "definitely Φ"
```

Passo a passo:

1. Se Φ já vale no estado inicial, a resposta é imediata.
2. Caso contrário, o monitor mantém apenas os estados do nível atual em que Φ ainda não valeu, ou seja, onde uma linha de execução ainda está "esperando" Φ.
3. Quando esse conjunto fica vazio, toda linearização já passou por um estado que satisfaz Φ, e a resposta é "definitely Φ".
4. Se o conjunto contém o estado final sem satisfazer Φ, a resposta é falsa. Vale a mesma observação do slide anterior: o artigo verifica esse caso; o slide não.

Detalhes de implementação do artigo: o monitor p0 mantém uma sequência de estados locais por processo, cada um carimbado com seu vetor. O nível mínimo de um estado global que contém o estado local σik é a soma das componentes de VC(eik). Com isso, p0 sabe quando pode montar um nível e quando pode descartar estados locais antigos. Para construir o nível L+1 a partir do nível L, basta gerar, para cada estado do nível L, os n estados obtidos incrementando um índice de processo, e filtrar pela propriedade 5.

### Exemplo: espaço de estados globais (slides 18 a 46, artigo Figure 16)

O exemplo dos slides é o mesmo da Figure 16 do artigo. Duas variáveis, x escrita por p1 e y escrita por p2, com x = 0 e y = 10 no início. Carimbos:

```
p1: (1,0) (2,1) (3,1) (4,1) (5,3) (6,3)
p2: (0,1) (0,2) (0,3) (4,4) (4,5)
```

As restrições de consistência saem direto dos carimbos: incluir o 2o evento de p1 exige j ≥ 1, incluir o 5o exige j ≥ 3, e incluir o 4o ou o 5o evento de p2 exige i ≥ 4. Aplicando a propriedade 5, sobram 25 estados globais consistentes, um por combinação válida de prefixos. Organizados por nível, que é a soma dos eventos executados:

```
nível  0: σ00
nível  1: σ10 σ01
nível  2: σ11 σ02
nível  3: σ21 σ12 σ03
nível  4: σ31 σ22 σ13
nível  5: σ41 σ32 σ23
nível  6: σ42 σ33
nível  7: σ43
nível  8: σ53 σ44
nível  9: σ63 σ54 σ45
nível 10: σ64 σ55
nível 11: σ65
```

Estados como σ20, σ30, σ40 e σ04 não existem no reticulado, porque violam a causalidade. Os slides avaliam predicados sobre esse espaço, como (y − x) = 2, x = y e x ≥ 3. O artigo mostra que σ31 e σ41 satisfazem (y − x) = 2, o que dá Possibly((y − x) = 2), e que σ43, único estado do nível 7, satisfaz x = y, o que dá Definitely(x = y), já que toda linearização passa por um estado de cada nível.

### Snapshot de Chandy-Lamport

#### Pressupostos e estado de canal (slide 51)

- canais FIFO entre processos;
- cada processo pi tem um conjunto de canais de entrada INi e um de saída OUTi;
- a topologia entre processos é fortemente conexa, ou seja, de cada processo existe um caminho para cada outro por canais direcionados.

O protocolo introduz o conceito de estado do canal. Para dois processos pi e pj, `xi,j` é o conjunto das mensagens enviadas por pi e ainda não recebidas por pj.
O estado de canal é o que fica "no ar" entre os dois processos no momento do corte.

#### Protocolo (slide 52)

1. O processo p0 envia uma mensagem "take snapshot" para si mesmo.
2. Seja pf o processo do qual pi recebe "take snapshot" pela primeira vez. Ao receber, pi grava seu estado local σi e envia "take snapshot" a todos os canais de saída em OUTi. O estado de xf,i é declarado vazio, e pi começa a gravar as mensagens recebidas de cada um dos outros canais de entrada em INi.
3. Seja ps o processo do qual pi recebe "take snapshot" depois da primeira vez. pi para de gravar mensagens de ps e declara o estado de xs,i como as mensagens gravadas até então. Quando pi tiver recebido "take snapshot" em todos os canais de entrada, sua contribuição para o snapshot acaba.

A contribuição acaba porque a mensagem "take snapshot" é enviada apenas uma vez em cada canal de saída. Com a topologia fortemente conexa, cada canal recebe exatamente uma mensagem marcadora, e o protocolo termina em tempo finito.

#### Pseudocódigo (slides 53 e 54)

O slide usa a notação C[i,j] para o canal do processo i para o processo j.

```
Estado: booleano emSnap = false
        int idSnap

ao receber mensagem [ Snap, id, origem ] por qualquer meio
    se not emSnap
        guarda estado do AlgoritmoFotografado em estrutura snap[id]
        guarda estado do canal C[origem, esteProcesso] = vazio
        emSnap = true
        idSnap = id
        para todo outro processo
            manda msg [ Snap, id, esteProcesso ]
    senão   // emSnap já é true
        finaliza estado do canal C[origem, esteProcesso] no snap[id]
        se todos canais finalizados, grava snap[i] em arquivo

ao receber qualquer msg do AlgoritmoFotografado, enviada por algum origem
    se emSnap: append msg como conteúdo no canal C[origem, esteProcesso]
    processa mensagem no algoritmo normalmente
```

Observações de leitura:

- A mensagem marcadora é tratada como mensagem de controle: ela nunca entra no canal C e nunca é processada pelo algoritmo fotografado.
- O iniciador executa o mesmo código, recebendo a mensagem que enviou para si mesmo. Isso o torna igual aos demais.
- A estrutura snap[id] guarda, por processo, o estado local e o estado de cada canal de entrada, e o snap final só é gravado quando todos os canais de entrada foram finalizados.

#### Exemplo com m e m' (slides 55 a 58)

O exemplo do slide tem três processos p0, p1 e p2. p0 inicia o snapshot. O estado global gravado é:

```
p0: σ0, x1,0 = {}, x2,0 = {}
p1: σ1, x2,1 = { m }, x0,1 = {}
p2: σ2, x1,2 = {}, x0,2 = {}
```

Leitura: a mensagem m foi enviada por p2 e ainda não recebida por p1, então ela aparece no estado do canal x2,1. Os demais canais estavam vazios na fronteira.

Depois, p1 envia m' para p2. O slide destaca que m' não faz parte do snapshot: m' foi enviada depois de p1 ter gravado seu estado. p2 recebe a mensagem marcadora pelo canal e grava esse canal como vazio. Como o canal é FIFO, a marcadora enviada por p1 no momento da gravação chega antes de m'. A mensagem m' pertence à computação depois do snapshot, e a recuperação a reexecuta.

### Obtenção de estado global em sistema assíncrono

O artigo constrói o protocolo em três passos, e a sequência mostra o que cada suposição remove. O Protocolo 1 grava tudo no mesmo instante de tempo real, o que exige relógio global, atrasos limitados e velocidade relativa limitada. O Protocolo 2 troca o relógio real por um relógio lógico com marcador carimbado; a conectividade forte garante que todos os relógios atinjam o valor estipulado, e o protocolo é live. O Protocolo 3 (Chandy-Lamport) transforma a mensagem carimbada na mensagem "take snapshot" com valor único, a primeira mensagem que cada processo envia depois do ponto de gravação. Com isso, nenhum relógio é necessário; sobram FIFO e conectividade forte.

Sem tempo global, ninguém pode congelar o sistema: o protocolo não interfere na computação, processos continuam enviando e processando mensagens, e o corte é montado pelos próprios marcadores.

## Intuição e por quês

### Por que o corte consistente é a abstração certa

Um estado global obtido por observação remota pode ser obsoleto, incompleto ou inconsistente. O artigo diz isso de forma direta: um estado global inconsistente é aquele que nunca poderia ter sido construído por um observador externo ideal. Se o monitor pergunta o estado local de cada processo, ele recebe respostas tomadas em instantes diferentes, e a combinação pode mostrar um recebimento sem o envio correspondente. Predicados avaliados nesse estado levam a conclusões falsas. O corte consistente é a menor correção possível: mantém a ideia de "fotografia" e garante que a foto corresponde a um estado que o sistema poderia ter tido.

### Por que relógios vetoriais e o reticulado importam

A propriedade 5 dá um teste puramente local. Cada evento de corte carrega um vetor que registra tudo o que ele já viu. Se um processo no corte viu mais eventos de outro processo do que o próprio outro processo viu no seu ponto de corte, então existe um recebimento dentro do corte cujo envio ficou fora. Basta comparar os vetores da fronteira. Sem relógios vetoriais, não há como decidir consistência sem inspecionar o grafo de mensagens.

O reticulado dá o conjunto completo de estados que o sistema poderia ter atravessado, não apenas os que atravessou de fato. É isso que torna Possibly e Definitely expressáveis. Se você só olha o run real, não consegue dizer se um estado errado era possível; o reticulado responde. O preço é o tamanho O(k^n).

### Por que canais FIFO são necessários

A consistência do snapshot depende de um argumento de troca de eventos, e o único caso difícil é o par envio e recebimento. Suponha que e é um evento pós-gravação em pi e e' é um evento pré-gravação em pj, com e → e'. Se e for o envio de uma mensagem e e' o recebimento correspondente, o protocolo garante que pi já tinha enviado a marcadora a pj antes de e. Num canal FIFO, a marcadora precede a mensagem, então pj teria recebido a marcadora antes de e', o que faria de e' um evento pós-gravação. Contradição. Com isso, nenhum evento pós-gravação precede um evento pré-gravação, e o estado gravado é consistente.

Quebre a FIFO e o argumento cai. Duas anomalias concretas:

- Mensagem enviada depois da gravação chega antes da marcadora. No exemplo do slide, m' poderia ultrapassar a marcadora de p1. Se p2 ainda não gravou, ele processa m' antes de gravar, e o estado gravado de p2 inclui o recebimento de uma mensagem cujo envio não está no estado gravado de p1. Se p2 já estava no modo de gravação de canal, ele acrescenta m' a x1,2, e o snapshot declara em trânsito uma mensagem que foi enviada depois do ponto de gravação do remetente. Nos dois casos, o resultado não corresponde a nenhum corte consistente.
- Mensagem enviada antes da gravação chega depois da marcadora. O canal é finalizado como vazio, e a mensagem não está no estado de p2 nem em x1,2. O snapshot mostra um envio sem mensagem em lugar nenhum, o que nenhum corte consistente permite.

O artigo cita que existem extensões que relaxam FIFO, com custo extra. Com FIFO, o protocolo é simples e termina.

### O que acontece sem topologia fortemente conexa

O protocolo depende de as marcadoras alcançarem todos os processos, e elas só viajam pelos canais direcionados. Use dois processos, p1 e p2, com um único canal na direção p1 → p2.

- Se p1 inicia: p1 grava seu estado e manda a marcadora a p2; p2 grava ao receber a primeira marcadora e finaliza x1,2 como vazio. O snapshot cobre os dois processos e funciona.
- Se p2 inicia: p2 grava seu estado e manda marcadoras nos canais de saída dele. Não existe caminho de p2 para p1, então p1 nunca recebe marcadora, nunca grava seu estado e continua executando e enviando mensagens. Do lado de p2, o canal p1 → p2 nunca é finalizado, porque a finalização exige uma marcadora vinda de p1. A condição "todos os canais finalizados" nunca vale, e a contribuição de p2 nunca termina.

Resumo da anomalia: o conjunto de processos que gravam estado é exatamente o conjunto alcançável a partir do iniciador. Fora dele, ninguém grava. Além disso, um processo com canal de entrada de um processo que não grava espera para sempre pela marcadora e nunca fecha sua participação. A conectividade forte garante que qualquer iniciador alcança todos os processos, que cada canal recebe exatamente uma marcadora e que o protocolo é live. O protocolo de Chandy-Lamport assume ainda que não há falhas, que as mensagens não são duplicadas nem corrompidas e que os canais têm buffer suficiente.

## Exemplos reais

### Checkpointing em stream processing: Flink

O Flink usa uma variante do Chandy-Lamport chamada asynchronous barrier snapshotting. O checkpoint coordinator manda as fontes inserirem barreiras numeradas no fluxo de dados. As barreiras fluem junto com os registros, em ordem, porque o fluxo é FIFO. Cada operador grava seu estado quando recebeu a barreira de todas as suas entradas (barrier alignment). O estado da entrada que já entregou a barreira é exatamente o x_i,j do protocolo: os registros que chegaram e ainda não foram processados. A recuperação volta ao checkpoint e reprocessa o fluxo a partir dali, o que dá semântica exactly once. O mecanismo concreto que liga ao módulo é a barreira no lugar da marcadora e o buffer de entrada no lugar do estado de canal.

### Outros sistemas: Spark Streaming e HDFS

O Spark Streaming (DStreams) grava checkpoints do grafo de computação e da configuração em armazenamento HDFS, e recupera recomputando dados a partir do lineage. Não há protocolo de snapshot distribuído com marcadoras nem registro de estado de canal: é recuperação por recomputação, não captura de um estado global consistente. O HDFS oferece snapshots como cópias somente leitura de um ponto no tempo, de uma subárvore ou do namespace inteiro, com criação O(1) e sem copiar blocos nos DataNodes. A consistência vem de o NameNode ser o ponto único de ordenação dos metadados, não de um protocolo distribuído. Os dois casos mostram que "snapshot" é um termo usado para mecanismos bem diferentes.

### Checkpointing em HPC

Jobs MPI de longa duração usam checkpointing coordenado: os ranks param numa barreira e gravam seus estados, com ferramentas como SCR ou DMTCP. Com o sistema quiescente, não há mensagens em trânsito, então o estado de canal é vazio e o snapshot consistente é trivial de capturar. É o caso degenerado do protocolo, e explica por que a barreira de sincronização é o mecanismo típico em HPC.

### Detecção de deadlock em sistemas distribuídos

O exemplo do slide 8 é o caso do artigo: servidores que atendem requisições via req e resp, clientes bloqueados esperando resposta. O estado local guarda as requisições recebidas e ainda não respondidas. O predicado é "o grafo de espera (wait-for graph) contém um ciclo", com uma aresta i → j quando pi espera por pj. Se o monitor monta o grafo com estados locais reportados em instantes diferentes, ele pode encontrar um ciclo que nunca existiu ao mesmo tempo: é o deadlock fantasma (ghost deadlock). A correção é construir o grafo sobre um corte consistente, via snapshot, ou usar algoritmos de sondagem (probe, edge chasing) com carimbos, que só aceitam ciclos montados de forma consistente. SGBDs distribuídos e gerenciadores de lock com múltiplas instâncias enfrentam exatamente esse problema ao combinar os grafos de espera locais num detector global.

### Depuração distribuída

Ferramentas de detecção de corrida em memória compartilhada, como o ThreadSanitizer com o algoritmo FastTrack, usam relógios vetoriais para decidir se dois acessos são concorrentes (propriedade 3). Depuradores com replay reconstroem uma execução para inspecionar estados passados. Model checkers e ferramentas de exploração de espaço de estados enumeram interleavings e respondem perguntas do tipo possibly e definitely: um erro que aparece em algum interleaving é um bug, mesmo que o run real não o tenha mostrado.

## Conexões com outros módulos

- Módulo 01 e 02 (modelos, módulos e especificações): o modelo assíncrono com comunicação confiável é o mesmo do slide 4. O snapshot tem safety (estado consistente) e liveness (terminação sob os pressupostos), a mesma separação usada nas especificações.
- Módulo 03 (relógios físicos): tempo físico não é necessário. O protocolo 1 do artigo usa tempo real só como degrau intermediário, e o protocolo 3 não usa relógio nenhum.
- Módulo 04 (relógios lógicos): relógios vetoriais são a ferramenta que torna cortes consistentes testáveis. As propriedades 1 a 7 vêm de lá e são usadas aqui em todas as decisões.
- Módulo 06 (sincronia e assincronia): o módulo 05 vive no modelo assíncrono. O snapshot funciona justamente porque não depende de limites temporais, e a exploração do reticulado é a resposta prática para raciocinar sob essa incerteza.
- Módulo 10 (broadcast): a entrega causal e a FIFO entre processos são hipóteses repetidas. O mesmo maquinário de relógios vetoriais aparece na entrega causal.
- Módulo 12 (Paxos e Raft): cuidado com o vocabulário. O snapshot do Raft é compactação local do log e um RPC para transferir o estado a seguidores atrasados, não um snapshot distribuído de Chandy-Lamport. O termo é o mesmo, o mecanismo não.
- Módulo 15 (exercícios): há exercício deste módulo na pasta 15-exercicios.

## Pegadinhas e erros comuns

- Tratar corte como uma linha no tempo. O corte é um prefixo por processo, e a fronteira pode não corresponder a nenhum instante real.
- Achar que toda combinação de prefixos é um estado possível. Combinações inconsistentes não aparecem no reticulado.
- Trocar a direção das desigualdades nas propriedades 3, 4 e 5. Na 3, concorrência exige > nas duas componentes próprias; na 5, o teste é VC(eici)[i] ≥ VC(ejcj)[i].
- Achar que o snapshot precisa de relógios vetoriais para executar. Ele não precisa. Relógios vetoriais servem para testar consistência de cortes e para construir o espaço de estados; o protocolo de Chandy-Lamport usa marcadoras e FIFO.
- Achar que o estado gravado é um estado que o sistema atravessou. O run real pode nunca passar por ele. O que se garante é que ele é consistente e que existe um run entre o início e o fim da coleta que passa por ele.
- Achar que canais não FIFO só pioram desempenho. Eles quebram a consistência, como mostram as duas anomalias.
- Achar que conectividade forte serve para as mensagens conseguirem chegar. Ela serve para as marcadoras alcançarem todos os processos, para que todos gravem e para o protocolo ser live com qualquer iniciador.
- Confundir x_i,j com x_j,i. x_i,j contém mensagens que pi enviou e pj ainda não recebeu. O pseudocódigo indexa C[origem, esteProcesso].
- Achar que Possibly(Φ) e Definitely(Φ) são negações uma da outra. Não são; e para predicados estáveis elas coincidem.
- Detectar deadlock sobre uma visão montada em tempos diferentes e confiar no resultado. É a receita do deadlock fantasma.

## Resumo de bolso

- Computação distribuída = conjunto parcialmente ordenado (H, →), com ordem local, envio/recebimento e transitividade.
- Corte consistente = fechado para a esquerda em →. Estado global consistente = estado de um corte consistente.
- Semântica de interleaving: cada passo executa um evento de um processo; a sequência de estados forma um reticulado com n eixos.
- História causal θ(e) = passado causal de e mais e; é o menor corte consistente que contém e.
- Relógio vetorial: VC(ei)[j] = eventos de pj no passado causal de ei. Local incrementa; recebimento faz max e incrementa.
- Propriedade 1: e → e' sse VC(e) < VC(e'). Propriedade 3: concorrência quando cada um ignora o evento do outro.
- Propriedade 4: par inconsistente quando um evento conhece um evento do outro processo posterior ao cut point dele.
- Propriedade 5: corte (c1, ..., cn) consistente sse VC(eici)[i] ≥ VC(ejcj)[i] para todo i, j.
- Possibly(Φ): alguma linearização passa por estado com Φ. Definitely(Φ): toda linearização passa. Se Φ é estável, os dois coincidem. Custo O(k^n).
- Snapshot de Chandy-Lamport: marcadoras, canais FIFO, topologia fortemente conexa, sem falhas. Grava estado local no primeiro marcador; finaliza cada canal de entrada no marcador seguinte; o canal finalizado contém o que ficou em trânsito.
- O estado gravado é consistente, pode não ter sido atravessado pelo run real, e fica entre o início e o fim da coleta.
- Sem FIFO, mensagens ultrapassam marcadoras e quebram a consistência. Sem conectividade forte, processos ficam de fora e o protocolo não termina para quem tem canal de entrada de quem não grava.

## Perguntas de autoavaliação

**1. O que é a história local de um processo e o que é um prefixo dela?**
A sequência dos eventos do processo. O prefixo de tamanho k é a sequência dos k primeiros eventos.

**2. Quais são as três regras que definem a relação causal?**
Ordem local (k < l na mesma história implica ordem), envio antes do recebimento correspondente, e transitividade.

**3. O que é um corte e o que é a fronteira de um corte?**
Corte é a união de um prefixo inicial de cada história local. Fronteira é o conjunto dos últimos eventos incluídos em cada processo.

**4. Qual é a condição formal de corte consistente?**
Para todo e, e': se e ∈ C e e' → e, então e' ∈ C.

**5. O que é a história causal de um evento e qual sua relação com cortes?**
θ(e) = { e' | e' → e } ∪ { e }. É o menor corte consistente que inclui e, e e → e' sse θ(e) ⊂ θ(e').

**6. Como um relógio vetorial é atualizado em evento interno, envio e recebimento?**
Interno e envio: incrementa a componente própria. Recebimento: max componente a componente com o carimbo da mensagem, depois incrementa a componente própria.

**7. Enuncie a propriedade 5 dos relógios vetoriais e diga para que ela serve.**
O corte (c1, ..., cn) é consistente sse VC(eici)[i] ≥ VC(ejcj)[i] para todo i, j. Serve para testar localmente se um corte é consistente, e é usada nos algoritmos de detecção para filtrar estados consistentes.

**8. O que significa um par de eventos ser inconsistente (propriedade 4)?**
Que os dois não podem estar juntos na fronteira de um corte consistente, porque um conhece um evento do processo do outro posterior ao cut point dele.

**9. Defina Possibly(Φ) e Definitely(Φ).**
Possibly: existe linearização que passa por um estado em que Φ vale. Definitely: toda linearização passa por um estado em que Φ vale.

**10. Quais são os pressupostos do protocolo de snapshot de Chandy-Lamport?**
Canais FIFO, topologia fortemente conexa, comunicação confiável, sem falhas de processo, sem duplicação de mensagens e buffer suficiente.

**11. Descreva o que um processo faz ao receber a primeira marcadora e ao receber marcadoras seguintes.**
Na primeira, grava o estado local, envia marcadoras nos canais de saída, marca o canal de origem como vazio e começa a gravar os outros canais de entrada. Nas seguintes, finaliza o canal de origem com as mensagens gravadas, e quando todos os canais estiverem finalizados sua participação acaba.

**12. No exemplo do slide, por que m' não faz parte do snapshot?**
Porque p1 enviou m' depois de gravar seu estado. Como o canal é FIFO, a marcadora de p1 chega antes, e p2 grava o canal como vazio. m' pertence à execução posterior ao snapshot.

**13. O que quebra sem canais FIFO?**
O argumento de consistência. Uma mensagem pós-gravação pode ultrapassar a marcadora e entrar indevidamente no snapshot, e uma mensagem pré-gravação pode chegar depois da marcadora e desaparecer do snapshot. Nos dois casos, o resultado não é um corte consistente.

**14. O que acontece se a topologia não for fortemente conexa?**
Processos fora do alcance do iniciador nunca recebem marcadora e nunca gravam estado. Processos com canal de entrada vindo de quem não grava nunca finalizam esse canal e não terminam sua participação. O snapshot fica incompleto ou não termina.

Existe exercício deste módulo na pasta 15-exercicios (3b-EstadosGlobaisSDExercício): diagrama com relógios vetoriais, montagem do espaço de estados globais, aplicação do algoritmo de snapshot e duas questões sobre topologia fortemente conexa e canais FIFO.
