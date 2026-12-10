import { ceuGgFacts as f, milestonesFor, statsFor } from './ceu-gg.shared';
import type { CaseStudy } from './types';

const milestones = milestonesFor(['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']);
const s = statsFor('pt-BR');

export const ceuGgPtBr: CaseStudy = {
  ...f.identity,
  tagline:
    'Hospedagem de servidores de Minecraft em bare metal self-hosted, com uma engine de orquestração escrita do zero.',
  role: 'Desenvolvedor - painel, API, engine de provisionamento, imagens de container, infraestrutura',
  period: 'Desde dez 2025',
  status: 'Em produção',
  sourceNote: 'Código-fonte privado',

  seo: {
    title: 'ceu.gg - infraestrutura de hospedagem de Minecraft',
    description:
      'Como o ceu.gg roda servidores de Minecraft multi-tenant em bare metal self-hosted: uma engine de provisionamento sobre ' +
      'Kubernetes feita em casa, cold storage escrito de forma atômica, um scheduler que se recusa a vender capacidade ' +
      'reservada duas vezes, um roteador em Rust que dá aos servidores Java um endereço sem porta e o IP real do ' +
      'jogador, sidecars em Rust que cortam a memória de cada pod, e a Sky, uma assistente que chama ferramentas com ' +
      'as permissões do próprio usuário e investiga servidores quebrados sem nenhuma ferramenta de escrita.',
    keywords: f.seoKeywords,
  },

  sections: {
    overview: 'O que é',
    architecture: 'As camadas',
    provisioning: 'De um botão a um mundo no ar',
    sky: 'A assistente',
    engineering: 'Problemas que valeu a pena anotar',
    operations: 'Operando',
    incidents: 'O que quebrou e o que ainda está aberto',
    timeline: 'Histórico de entregas',
    stack: 'Stack completa',
  },

  summary: [
    'O ceu.gg dá às pessoas um servidor de Minecraft para jogar com os amigos sem exigir que entendam nada disso. Escolhe ' +
      'a versão, aperta um botão, compartilha o endereço. O plano gratuito continua gratuito, e há planos pagos para quem ' +
      'cresce além dele.',
    'O painel, a API, a engine de provisionamento, as imagens de container e os sidecars em Rust são todos feitos ' +
      'aqui. Não há painel de prateleira por baixo. Os servidores rodam em Kubernetes sobre bare metal self-hosted no ' +
      'Brasil, atrás de um roteamento que eu mesmo configuro. Eu escrevo o código; um parceiro divide comigo o ' +
      'brainstorm, os testes e o suporte.',
  ],

  highlights: [
    'Da tabela de roteamento ao painel, tudo é feito em casa',
    'Criar um servidor não aloca nada além de uma linha no banco',
    'A capacidade reservada se sustenta porque o scheduler se recusa a colocar outra coisa nela',
    'Jogador Java entra sem porta, e todo servidor Java vê o IP real de quem conectou',
    'Sidecars reescritos em Rust: o watchdog foi de ~90 MiB parado para ~1 MiB',
    'O agente de diagnóstico lê texto escrito por jogadores e não tem nenhuma ferramenta de escrita',
    'O chat age na sua conta com as suas permissões, nunca com as próprias',
  ],

  statsAsOf: `Números lidos da API de métricas do ceu.gg em ${s.asOf}.`,

  stats: [
    { ...s.accounts, label: 'contas', detail: `que criaram ${s.figures.communities} comunidades` },
    {
      ...s.servers,
      label: 'servidores criados',
      detail: `${s.figures.bedrockServers} deles Bedrock, com picos acima de ${s.figures.peakServers} no ar ao mesmo tempo`,
    },
    {
      ...s.machines,
      label: 'máquinas dedicadas',
      detail: `Rio de Janeiro e Bahia, ${s.figures.machinesActive} ativas e ${s.figures.machinesSpare} de reserva`,
    },
    { ...s.loc, label: 'linhas de TypeScript', detail: 'Painel e API, os dois feitos em casa' },
  ],

  architecture: {
    intro: 'Quatro camadas, cada uma para impedir que uma falha dentro dela vire uma falha em todo o resto.',
    diagram: {
      src: f.images.architecture,
      alt:
        'Diagrama do ceu.gg em dezembro de 2026: usuários do site passam pela Cloudflare e jogadores conectam direto num ' +
        'roteador de borda, que encaminha ao roteador do datacenter. O tráfego Java vai para o ceu-router e o web ' +
        'para o Traefik. Cada pod de servidor tem o Minecraft e os sidecars em Rust watchdog, realip e nethernet-proxy, ' +
        'ao lado de um fs-agent e do armazenamento quente local. Jobs de seed e arquivamento levam os mundos para o cold ' +
        'storage no MinIO, a VM do banco guarda o PostgreSQL e o SigNoz, e GitHub Actions, Docker Hub e Argo CD fazem o ' +
        'deploy.',
      caption:
        'A plataforma em dezembro de 2026, das três máquinas que rodam o cluster até os dois caminhos de entrada: um ' +
        'para o jogo, outro para a web.',
    },
    layers: [
      {
        ...f.layers.physical,
        title: 'Bare metal',
        items: [
          'Servidores dedicados AMD Ryzen e Intel Xeon',
          `${s.figures.machinesRio} máquinas no Rio de Janeiro, ${s.figures.machinesBahia} na Bahia, uma delas ainda de reserva`,
          'Três delas rodam Proxmox por baixo do cluster: um Ryzen, um Xeon duplo e um Xeon',
          'Um disco de cold storage com passthrough para a VM',
          'Rede segmentada',
        ],
      },
      {
        ...f.layers.virtualization,
        title: 'Virtualização com Proxmox',
        items: [
          'Três control-planes do k3s com etcd, espalhados entre os hosts, então perder uma VM de controle mantém o quórum',
          'Workers comuns, e um worker de alta performance que só recebe planos de alta performance',
          'PostgreSQL, SigNoz e o cold storage no MinIO em VMs fora do cluster, então um upgrade do k3s nunca move dados',
          'Uma pane derruba a VM e mais nada',
        ],
      },
      {
        ...f.layers.orchestration,
        title: 'Cluster k3s',
        items: [
          '`painel` - o site, o painel, a API e a fila de inicialização',
          '`servers` - um pod por servidor de jogo: Minecraft e sidecars em Rust (watchdog, realip, nethernet-proxy), um ' +
            'fs-agent ao lado de cada volume, e jobs de seed e arquivamento',
          'Armazenamento quente em volumes LVM locais do nó, via OpenEBS',
          '`monitoring` - um coletor OpenTelemetry para métricas de nós e pods',
          'Imagens geradas no GitHub Actions e publicadas por digest pelo Argo CD, que roda num cluster separado',
          'Um ambiente beta com as mesmas imagens, banco próprio e feature flags',
        ],
      },
      {
        ...f.layers.edge,
        title: 'Borda e entrada de tráfego',
        items: [
          'Cloudflare para DNS e TLS do site e do painel',
          'VPN site-to-site de uma borda MikroTik CHR até uma VM MikroTik CHR no datacenter, que substituiu uma RB3011',
          'O tráfego do jogo não passa pela Cloudflare: Java vai para o ceu-router na porta padrão, Bedrock e portas ' +
            'extras vão direto ao pod',
          'Traefik com certificados ACME via DNS-01 para HTTPS',
        ],
      },
    ],
  },

  flow: {
    intro: 'O que acontece entre apertar o botão e o mundo ficar acessível.',
    steps: [
      {
        id: f.flowSteps.wizard,
        actor: 'painel',
        title: 'O wizard pergunta em linguagem de jogador',
        detail:
          'Onde seus amigos jogam, plugins ou mods. Software, versão e template saem das respostas, então ninguém precisa ' +
          'saber o que é Paper, Purpur ou Fabric.',
      },
      {
        id: f.flowSteps.admission,
        actor: 'backend',
        title: 'As regras são checadas, e quase nada é alocado',
        detail:
          'Limites do plano, cota da comunidade e permissões ABAC são resolvidos primeiro, e tudo o que se escreve é uma ' +
          'linha no banco, uma porta reservada e credenciais SFTP cifradas. Nada existe no cluster ainda.',
      },
      {
        id: f.flowSteps.queue,
        actor: 'engine',
        title: 'Todo start passa por uma fila',
        detail:
          'Cada pedido recebe um nível (gratuito, pago ou alta performance), e pago vem antes de gratuito. A cada minuto ' +
          'a fila soma o que já está reservado de CPU, memória e disco em cada nó, e só libera o start se couber. Sem ' +
          'espaço, o painel mostra "Aguardando recursos".',
      },
      {
        id: f.flowSteps.seed,
        actor: 'cluster',
        title: 'O mundo volta para o nó e então o pod sobe',
        detail:
          'Se o volume ainda está no nó, a restauração é pulada e o servidor sobe em segundos. Se não, um job de seed ' +
          'descompacta o zip do mundo do MinIO num volume local do nó. O pod sobe com os sidecars em Rust.',
      },
      {
        id: f.flowSteps.watch,
        actor: 'watchdog',
        title: 'A contagem de jogadores vem do protocolo do Minecraft',
        detail:
          'Um sidecar em Rust de cerca de 1 MiB em cada pod pergunta ao próprio servidor de jogo e devolve o número para a ' +
          'API.',
      },
      {
        id: f.flowSteps.idle,
        actor: 'engine',
        title: 'Um servidor vazio é desligado',
        detail:
          'Depois de dez minutos sem ninguém, o servidor do plano gratuito para, e o volume ainda fica trinta minutos no nó ' +
          'antes de o cron de arquivamento levá-lo. Planos pagos mantêm o volume, por isso voltam mais rápido. O plano ' +
          'gratuito funciona porque a maioria dos servidores passa a maior parte do tempo desligada.',
      },
      {
        id: f.flowSteps.archive,
        actor: 'storage',
        title: 'O mundo é zipado no object storage e o volume é apagado',
        detail:
          'Ligar de novo recria o mundo a partir desse zip. Nada se perde, e um servidor ocioso não ocupa nada do cluster.',
      },
    ],
  },

  sky: {
    intro:
      'A Sky é a assistente da plataforma. Ela responde no painel e no Discord, e consegue agir na conta de quem está ' +
      'perguntando, sempre com as permissões dessa pessoa e nunca com as próprias.',
    blocks: [
      {
        id: f.skyBlocks.chat,
        label: '# o chat de ajuda',
        intro:
          'O widget do painel e o bot do Discord rodam o mesmo serviço, e a rota do Next na frente do widget é um proxy ' +
          'que repassa a resposta conforme ela chega.',
        points: [
          'As respostas chegam em stream por Server-Sent Events, e o mesmo canal carrega a linha de status que o widget ' +
            'mostra enquanto uma ferramenta roda.',
          'As respostas saem de um conjunto curado de arquivos markdown sobre a plataforma, buscados por palavra-chave ' +
            'com peso maior para o que casa no título da seção. Não há embeddings nem banco vetorial; o corpus é pequeno ' +
            'o bastante para carregar inteiro, então a pergunta comum nem chega a uma busca.',
          'A busca aceita palavra sem acento e mensagem de erro colada, e a resposta traz o link do artigo de onde saiu. ' +
            'As notas de versão fazem parte do corpus, então a Sky sabe dizer quando um recurso chegou ou se um problema ' +
            'já foi corrigido, com o link da versão.',
          'A Sky sabe qual servidor, comunidade ou artigo da ajuda está aberto, então não pergunta de novo, e confere o ' +
            'servidor com a pessoa antes de agir nele.',
          'A conversa continua depois de recarregar a página. Se uma resposta falha, aparece "Tentar de novo", e "Falar ' +
            'com uma pessoa" está sempre a um clique.',
          'Cada canal do Discord tem um modo: responder tudo, responder só quando mencionada, ou ficar de fora. Canais ' +
            'de ticket ganham uma saudação, e a Sky se cala quando quem está falando é a equipe.',
          'O bot roda em exatamente uma réplica por vez, eleita por um advisory lock do Postgres. Perder o lock ' +
            'desconecta o gateway e outra réplica assume.',
          'Quando não consegue resolver, a tool `escalate_to_human` chama a equipe naquele canal em vez de deixar o modelo ' +
            'improvisar uma resposta.',
        ],
      },
      {
        id: f.skyBlocks.tools,
        label: '# chamada de ferramentas',
        intro:
          `O modelo pode chamar ${s.figures.skyTools} ferramentas. Nenhuma delas encosta no banco: cada uma é uma ` +
          'chamada HTTP para a API da própria plataforma levando o JWT de quem está na conversa, então uma chamada de ' +
          'ferramenta é autorizada do mesmo jeito que um clique no painel.',
        points: [
          'As permissões vêm do ABAC, a mesma matriz que o painel lê. A Sky nunca tem credencial própria.',
          'Leitura é liberada para qualquer um logado: comunidades, servidores, status ao vivo, console, arquivos, ' +
            'backups, plano e saldo.',
          'Escrita (editar um arquivo de configuração, ligar ou desligar um servidor, rodar um comando no console, ' +
            'criar backup) exige plano pago ativo. Na dúvida, a checagem nega.',
          'Nada destrutivo roda na primeira chamada. A ferramenta devolve `needsConfirmation`, a Sky precisa perguntar, ' +
            'e só uma segunda chamada com `confirmed: true` passa.',
          'Cada resposta tem no máximo seis rodadas de ferramenta, e a última rodada vai sem ferramenta nenhuma, para ' +
            'obrigar a parar de investigar e responder.',
        ],
      },
      {
        id: f.skyBlocks.investigation,
        label: '# diagnóstico',
        intro:
          'Quando um servidor não sobe, o console é uma parede de stack trace em inglês. O diagnóstico é um loop ' +
          'separado que lê o servidor e escreve um relatório: o que está errado, a evidência disso, e as correções como ' +
          'botões.',
        points: [
          'O modelo recebe ferramentas de leitura e oito rodadas. O prompt empurra o modelo a pedir vários arquivos na mesma ' +
            'rodada, porque rodada é o que falta.',
          'Ele termina chamando a tool `submit_diagnosis`: um resumo em português, achados marcados como `INFO`, `WARNING` ou ' +
            '`CRITICAL`, e ações propostas. Se ele não chamar, a execução devolve texto e nenhuma ação.',
          'Todo achado precisa citar algo que ele leu de fato: uma linha de log, um valor de config, um nome de ' +
            'arquivo. Sem isso é chute, e chute faz o dono do servidor mexer no lugar errado.',
          'A cota é do servidor, não da conta que clicou. Ela sai do plano de hospedagem daquele servidor, e uma ' +
            'comunidade com vários administradores teria limites diferentes dependendo de quem pedisse.',
          'Limite zero também quer dizer indisponível, e é assim que a feature liga e desliga para o gratuito pelo admin ' +
            'sem precisar de deploy.',
          'Uma investigação que passa do teto de custo para e entrega o que já encontrou. Melhor um relatório ' +
            'incompleto do que uma conta sem limite.',
          'Os nomes das ferramentas são trocados por linguagem comum antes de o relatório ser salvo.',
        ],
      },
    ],
  },

  engineering: {
    intro: 'Seis que deram trabalho de verdade, e alguns menores que ficaram anotados.',
    deepDives: [
      {
        ...f.deepDives.coldStorage,
        title: 'Um servidor que não está rodando não custa nada',
        problem:
          'Todo servidor ocioso prendendo um volume a um nó é capacidade que ninguém está usando. Num plano gratuito, onde ' +
          'a maioria dos servidores fica vazia a maior parte do tempo, isso é quase toda a capacidade do cluster.',
        approach: [
          'Criar um servidor não aloca nada no cluster: uma linha, uma porta reservada, credenciais SFTP cifradas. O ' +
            'primeiro start faz todo o trabalho de verdade, e um CronJob o leva pelos estados ' +
            '`WAITING → PROCESSING → SEEDING → STARTING → COMPLETED | FAILED`.',
          'Em repouso, um mundo é um objeto só: `sv-{id}/.ceugg-world.zip`. Um cron encontra volumes ociosos além de um TTL ' +
            'de 30 minutos, manda o conteúdo para o object storage e apaga o volume.',
          'A escrita vai direto em stream para uma chave `.tmp`, e o `rclone moveto` promove essa chave. Esse move é uma ' +
            'cópia feita dentro do próprio storage, então é atômico: um upload que quebra deixa um `.tmp` órfão e nunca ' +
            'encosta no zip atual.',
          'A leitura procura o zip primeiro, e isso resolveu a migração sem trabalho extra: objeto solto sob o prefixo é ' +
            'só resto de antes.',
          'Um mundo ligado fica em LVM local do nó, via OpenEBS, porque Minecraft depende muito de I/O. O custo é que o ' +
            'volume prende o servidor ao nó, então restauração, gerenciador de arquivos e SFTP precisam rodar lá.',
        ],
        outcome:
          `É isso que permite manter ${s.figures.createdServers} servidores criados num cluster de três máquinas. ` +
          'Os que ninguém está jogando não ocupam nada do cluster, e voltam de um único zip quando alguém joga.',
      },
      {
        ...f.deepDives.scheduling,
        title: 'Capacidade que não dá para vender duas vezes',
        problem:
          'Planos pagos prometem CPU e RAM reservadas. Num cluster que também roda um plano gratuito, "reservada" só quer ' +
          'dizer alguma coisa se o scheduler se recusar a entregar essa capacidade a mais alguém.',
        approach: [
          'Os nós carregam as labels `ceu.gg/tier=high-performance` e `ceu.gg/storage-gb`. O controle de disco fica numa ' +
            'label porque o Kubernetes não expõe o tamanho do volume group, e a ServiceAccount, restrita ao namespace, não ' +
            'pode listar `persistentvolumes`.',
          'Nós de alta performance são exclusivos. Um servidor gratuito ou comum nunca cai em um deles, mesmo vazio.',
          'Não existe downgrade silencioso. Um pedido de alta performance que não pode ser alocado fica em ' +
            '`WAITING_RESOURCES` e dispara um alerta de operação.',
          'Os nós comuns guardam uma reserva fixa de 20% para servidores pagos, e os gratuitos nunca pegam emprestado. ' +
            'Memória é reservada em 100% porque é incompressível; CPU tem um fator de request ajustável porque não é.',
          'As regras da fila são funções puras, testadas isoladamente. Cada correção na fila entra com um teste que ' +
            'reproduz o caso.',
        ],
        outcome:
          'Um servidor pago acha os recursos livres porque o scheduler não deixou nada ocupá-los. A garantia não depende ' +
          'de alguém olhando o dashboard.',
      },
      {
        ...f.deepDives.skyTools,
        title: 'Deixar um modelo agir numa conta de verdade',
        problem:
          'No chat, diferente do diagnóstico, a Sky consegue ligar um servidor, reescrever um arquivo de configuração e ' +
          'rodar comandos no console. Quem decide quando usar isso é o modelo.',
        approach: [
          'As ferramentas nunca encostam num repositório. Cada uma é uma chamada HTTP para a API da própria plataforma ' +
            'levando o JWT do usuário, então quem responde se a ação é permitida é o mesmo ABAC, as mesmas ' +
            'specifications e os mesmos eventos de domínio que respondem isso para um clique no painel.',
          'A validade do token é checada antes da chamada. Sessão expirada devolve um `session_expired` que também serve de ' +
            'instrução: peça para a pessoa entrar de novo, não tente de novo sozinha.',
          'A checagem de plano pago bloqueia na dúvida: se a própria consulta do plano der erro, a escrita não acontece.',
          'Qualquer coisa destrutiva devolve `needsConfirmation` em vez de rodar. A Sky precisa perguntar, esperar o sim, ' +
            'e chamar de novo com `confirmed: true`.',
        ],
        outcome:
          'O modelo escolhe o que tentar, mas quem decide o que ele pode fazer é a API, como em qualquer clique. No ' +
          'diagnóstico a saída foi mais drástica: as ferramentas de escrita nem existem, porque lá a entrada é texto que ' +
          'qualquer jogador pode ter escrito.',
      },
      {
        ...f.deepDives.skyDiagnostics,
        title: 'Um agente sem ferramentas de escrita',
        problem:
          'A Sky lê o console, os arquivos de configuração e a lista de plugins de um servidor para explicar por que ele não ' +
          'sobe. Qualquer jogador daquele servidor consegue escrever nos três.',
        approach: [
          'No modo diagnóstico o modelo não recebe nenhuma ferramenta de escrita. Assim, um arquivo com nome feito para ' +
            'parecer uma instrução continua sendo o que é: texto num relatório.',
          'A autorização nunca vem do modelo. O cliente manda só o id de uma ação proposta, e o backend relê essa ação a ' +
            'partir do que foi persistido naquela execução e revalida do zero.',
          'As ações são uma allow-list fechada. Cada uma passa por ABAC, plano, cota e cooldown antes de rodar.',
        ],
        outcome:
          'Um nome de arquivo malicioso pode mudar o que o modelo diz, mas não o que o sistema faz, porque a autorização ' +
          'fica fora da saída do modelo.',
      },
      {
        ...f.deepDives.router,
        title: 'Endereço sem porta e o IP real do jogador',
        problem:
          'Cada servidor Java tinha uma porta própria, achada por um registro SRV no DNS. Launcher que ignora SRV obrigava ' +
          'o jogador a digitar a porta, e o servidor via o endereço de um nó do cluster no lugar do jogador, então ban por ' +
          'IP e plugins de proteção ficavam cegos.',
        approach: [
          'O ceu-router, escrito em Rust, escuta na porta padrão do Minecraft na rede do host. O primeiro pacote de uma ' +
            'conexão Java traz o endereço que o cliente digitou, e esse endereço diz qual é o servidor.',
          'Depois desse pacote ele só repassa bytes. Ele abre a conexão com o pod do servidor mandando um cabeçalho PROXY ' +
            'protocol v2 com o IP do jogador, e um sidecar `realip` entrega a conexão ao Minecraft com esse IP como origem.',
          'O backend mantém a tabela de rotas, e a autenticação fica com cada servidor. A porta antiga de cada servidor ' +
            'continua aceita, então endereço salvo não quebra.',
          'O Bedrock vai por outro caminho. Desde a 1.26.50 ele usa NetherNet, uma conexão WebRTC por jogador, e um ' +
            'sidecar `nethernet-proxy` em Rust troca os endereços que o servidor anuncia pelo endereço público.',
        ],
        outcome:
          'Qualquer launcher entra em `nome.minecraft.ceu.gg` sem porta, e ban, log de conexão e plugins de proteção ' +
          'enxergam o jogador de verdade. O preço está nas questões abertas: o roteador roda numa instância única.',
      },
      {
        ...f.deepDives.rust,
        title: 'Memória que se repete em todo pod',
        problem:
          'Sidecar roda uma vez por servidor, então cada megabyte dele se multiplica por todos os pods do nó e sai do que ' +
          'sobra para os servidores de jogo. O watchdog em Node.js ficava em 80 a 95 MiB parado, sem ninguém conectado.',
        approach: [
          'O watchdog foi reescrito em Rust e roda com cerca de 1 MiB, mais de 80× menos. Com 70 servidores ligados, são ' +
            'mais de 5 GiB devolvidos aos nós. A mesma imagem carrega o `realip`, o `nethernet-proxy` e o ceu-router.',
          'O container de SFTP deu lugar ao fs-agent, um binário Rust ao lado do volume de cada servidor. Uma operação de ' +
            'arquivo abria uma sessão SSH e mexia arquivo por arquivo pela rede. Agora o backend faz uma chamada HTTP e o ' +
            'fs-agent trabalha direto no disco.',
          'Medido contra o caminho antigo: listar uma pasta foi de 976 ms para 3 ms, ler 100 KB de 1.028 ms para 3 ms, ' +
            'gravar 100 KB de 934 ms para 4 ms, e apagar uma pasta com 4.000 arquivos de 26 s para 0,12 s.',
          'Extração de upload, zip de download e backup em tar.gz rodam ao lado do volume, então um mundo nunca atravessa ' +
            'a rede duas vezes. O dono continua com SFTP e FTP pelo fs-agent, preso à pasta do próprio servidor.',
          'O backend continua em NestJS. Os caminhos pesados dele (extrair mundo, instalar addon Bedrock, backup com gzip ' +
            'paralelo para o Google Drive com retomada) ganharam uma versão em Rust carregada via napi, que fica como ' +
            'reserva quando o fs-agent de um servidor não responde.',
        ],
        outcome:
          'A memória voltou para os servidores de jogo, e o gerenciador de arquivos saiu de cerca de um segundo por operação ' +
          'para responder na hora: entre 215× e 340× mais rápido nas operações medidas.',
      },
    ],
    smallerFixes: [
      {
        id: f.smallerFixes.heapCeiling,
        title: 'Teto de heap abaixo do limite do container',
        detail:
          '`--max-old-space-size=768` sob um limite de 1Gi. Sem isso, o V8 mira num teto que o cgroup não vai dar, e o ' +
          'kernel mata o processo por OOM antes de um GC completo rodar.',
      },
      {
        id: f.smallerFixes.threadpool,
        title: 'Threads da libuv dimensionadas pelo host errado',
        detail:
          '`UV_THREADPOOL_SIZE` reduzido de 16 para 8. O Node dimensionava o pool pelos 38 cores do host, e não pelos 4 que ' +
          'tinha de fato, então as threads disputavam 4× mais CPU do que existia e travavam nos picos de arquivamento e SFTP.',
      },
      {
        id: f.smallerFixes.agentLeak,
        title: 'Um vazamento de sockets no cliente Kubernetes',
        detail:
          'Cada construção do cliente criava um `https.Agent` novo, então as conexões se acumulavam em ESTABLISHED e nunca ' +
          'eram reaproveitadas. Memoizar o agent resolveu.',
      },
      {
        id: f.smallerFixes.worldLocks,
        title: 'Uma trava em tudo que move um mundo',
        detail:
          'Migração entre nós, arquivamento, restauração e exclusão de volume conferem se o volume está em uso antes de ' +
          'agir. Cada trava nasceu de um problema real, e cada uma tem um teste.',
      },
    ],
  },

  observability: {
    intro:
      'O backend e os sidecars em Rust mandam logs, traces e métricas por OpenTelemetry para o SigNoz, que roda na VM ' +
      'do banco. Dentro do cluster, um coletor junta as métricas de nós e pods. Os sidecars escrevem só no ' +
      'OpenTelemetry, porque a saída do pod é o que aparece no console do painel, e ali o dono quer ver o log do ' +
      'Minecraft.',
    covers: [
      'CPU do cluster e por workload',
      'Memória de nós e pods',
      'Contagem de pods ativos e estado do cluster',
      'Latência, taxa de erro e throughput do API gateway',
      'Uso de recursos e disponibilidade por servidor',
      'Snapshots de capacidade dos nós, alimentando o scheduler',
      'Saúde do banco, do cluster e da rede na página de status pública',
    ],
  },

  security: {
    intro:
      'Um plano gratuito é um convite aberto. Criação em massa de servidores, execução de código arbitrário e upload de ' +
      'arquivos hostis precisam ser barrados.',
    measures: [
      'Nada de upload de executável. Plugins, mods e datapacks chegam pelo catálogo integrado do CurseForge e do Modrinth.',
      'Tudo passa pelo painel e pela API. Não há shell, e não há caminho de um servidor de jogo até o filesystem do host.',
      'Os containers rodam como não-root, com limites de CPU e memória por pod.',
      'SFTP e FTP são servidos pelo fs-agent de cada servidor e ficam presos à pasta daquele servidor.',
      'As permissões são ABAC de ponta a ponta: uma matriz que o frontend lê da API, nunca uma checagem de cargo no código.',
    ],
  },

  incidents: {
    intro: 'Três mudaram o jeito de operar a plataforma.',
    items: [
      {
        id: f.incidents.coldStorageDetach,
        title: 'O disco de cold storage se desconectou',
        impact: 'O disco por trás do cold storage caiu sem aviso.',
        lesson: 'Redundância saiu da lista de "depois a gente resolve", e a recuperação ganhou procedimento escrito.',
      },
      {
        id: f.incidents.ipv4Outage,
        title: 'Um dia sem IPv4',
        impact: 'O acesso IPv4 ficou fora por quase um dia inteiro.',
        lesson: 'O acesso passou a ter rotas independentes, então perder uma delas não derruba mais a plataforma.',
      },
      {
        id: f.incidents.diskFull,
        title: 'Os discos lotaram, mais de uma vez',
        impact: 'O disco local dos nós e o cold storage ficaram sem espaço algumas vezes este ano.',
        lesson:
          'Disco é o primeiro recurso a acabar. A fila agora confere o disco antes de liberar um start, e o job de ' +
          'arquivamento para depois de algumas falhas seguidas.',
      },
    ],
    openQuestions: [
      'O roteador de borda encaminha para um endereço só, então o ceu-router roda numa instância única, presa a um ' +
        'control-plane. O Kubernetes reinicia o processo em segundos, mas se o nó cair, a entrada do jogo cai junto.',
      'Ainda não há estratégia regional. Neste tamanho tudo bem, mas não vai continuar assim.',
    ],
  },

  timeline: [
    {
      ...milestones.alpha,
      title: 'Primeiros servidores em hardware próprio',
      description: 'Um painel, um cluster e engine suficiente para criar um mundo e conectar nele.',
    },
    {
      ...milestones.v018,
      title: 'Endereçamento e controle',
      description:
        'Subdomínios personalizados, portas TCP e UDP extras com registros SRV para plugins que precisam de conexão ' +
        'própria, parada forçada e logs de console que sobrevivem a um restart.',
    },
    {
      ...milestones.v100,
      title: 'Beta pública',
      description:
        'A fila de inicialização com progresso ao vivo, o gerenciador de arquivos, permissões ABAC com hierarquia de ' +
        'cargos, backups no Google Drive e logs de auditoria derivados de domain events.',
    },
    {
      ...milestones.v15,
      title: 'A fila passa a olhar a capacidade',
      description:
        'Snapshots de capacidade dos nós, admissão na fila pela capacidade disponível, e o estado `WAITING_RESOURCES`. A ' +
        'correção do `https.Agent` memoizado entrou aqui, e a Sky chegou ao Discord.',
    },
    {
      ...milestones.v200,
      title: 'Capacidade reservada e um agente de diagnóstico',
      description:
        'A maior mudança desde a beta. Planos por servidor com CPU, RAM e disco de fato reservados; pools de nós de alta ' +
        'performance exclusivos e limitados pelo hardware real; um fluxo de criação guiado; e o modo de diagnóstico ' +
        'somente-leitura da Sky.',
    },
    {
      ...milestones.v22,
      title: 'Bedrock com NetherNet',
      description:
        'O Minecraft Bedrock passou a usar NetherNet, e um sidecar em Rust manteve o mesmo endereço e porta funcionando. ' +
        'Servidores Java com Geyser ganharam uma porta Bedrock própria para crossplay.',
    },
    {
      ...milestones.v219,
      title: 'Um roteador e um agente de arquivos, os dois em Rust',
      description:
        'Endereço Java sem porta e o IP real do jogador pelo ceu-router, e depois o fs-agent no lugar do container de ' +
        'SFTP: acesso FTP e um gerenciador de arquivos que responde na hora.',
    },
  ],

  stack: [
    { label: 'Frontend', items: f.stack.frontend },
    { label: 'Backend', items: f.stack.backend },
    { label: 'Dados', items: f.stack.data },
    { label: 'IA', items: f.stack.ai },
    { label: 'Infraestrutura', items: f.stack.infrastructure },
    { label: 'Observabilidade', items: f.stack.observability },
    { label: 'Integrações', items: f.stack.integrations },
  ],
};
