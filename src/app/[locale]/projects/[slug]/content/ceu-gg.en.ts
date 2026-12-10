import { ceuGgFacts as f, milestonesFor, statsFor } from './ceu-gg.shared';
import type { CaseStudy } from './types';

const milestones = milestonesFor(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
const s = statsFor('en');

export const ceuGgEn: CaseStudy = {
  ...f.identity,
  tagline: 'Minecraft server hosting on self-hosted bare metal, with an orchestration engine built from scratch.',
  role: 'Developer - panel, API, provisioning engine, container images, infrastructure',
  period: 'Dec 2025 - present',
  status: 'In production',
  sourceNote: 'Source is private',

  seo: {
    title: 'ceu.gg - Minecraft hosting infrastructure',
    description:
      'How ceu.gg runs multi-tenant Minecraft servers on self-hosted bare metal: a custom Kubernetes provisioning engine, ' +
      'atomically-written cold storage, a scheduler that will not oversell reserved capacity, a Rust router that gives Java ' +
      "servers a port-less address and the player's real IP, Rust sidecars that cut per-pod memory, and Sky, an assistant " +
      "that calls tools under the user's own permissions and investigates broken servers with no write tools.",
    keywords: f.seoKeywords,
  },

  // Section headings are this project's editorial voice, so they live with the
  // content rather than in the page's chrome messages.
  sections: {
    overview: 'What it is',
    architecture: 'How it is layered',
    provisioning: 'From a button to a running world',
    sky: 'The assistant',
    engineering: 'Problems worth writing down',
    operations: 'Running it',
    incidents: 'What broke, and what is still open',
    timeline: 'Shipping history',
    stack: 'Full stack',
  },

  summary: [
    'ceu.gg gives people a Minecraft server for their friends without asking them to understand any of it. Pick a version, ' +
      'press a button, share an address. The free tier stays free, and paid plans exist for anyone who outgrows it.',
    'The panel, the API, the provisioning engine, the container images and the Rust sidecars are all built here. There ' +
      'is no off-the-shelf control panel underneath. Servers run in Kubernetes on self-hosted bare metal in Brazil, ' +
      'behind routing I configure. I write the code; a partner works alongside on brainstorming, testing and support.',
  ],

  highlights: [
    'Everything from the routing table to the panel is first-party',
    'Creating a server allocates nothing but a database row',
    'Reserved capacity holds because the scheduler refuses to place anything else on it',
    'Java players connect with no port, and every Java server sees the real player IP',
    'Sidecars rewritten in Rust: the watchdog went from ~90 MiB idle to ~1 MiB',
    'The diagnostic agent reads player-authored text and holds no write tools',
    'The chat acts on your account with your permissions, never with any of its own',
  ],

  statsAsOf: `Platform figures read from the ceu.gg metrics API in ${s.asOf}.`,

  stats: [
    { ...s.accounts, label: 'accounts', detail: `who between them created ${s.figures.communities} communities` },
    {
      ...s.servers,
      label: 'servers created',
      detail: `${s.figures.bedrockServers} of them Bedrock, with peaks above ${s.figures.peakServers} running at once`,
    },
    {
      ...s.machines,
      label: 'dedicated machines',
      detail: `Rio de Janeiro and Bahia, ${s.figures.machinesActive} in use and ${s.figures.machinesSpare} spare`,
    },
    { ...s.loc, label: 'lines of TypeScript', detail: 'Panel and API, both first-party' },
  ],

  architecture: {
    intro: 'Four layers, each one there to stop a failure inside it from becoming a failure everywhere else.',
    diagram: {
      src: f.images.architecture,
      alt:
        'System diagram of ceu.gg in December 2026: web users come through Cloudflare and players connect directly to an ' +
        'edge router, which forwards to the datacenter router. Java traffic goes to ceu-router and web traffic ' +
        'to Traefik. Each server pod holds Minecraft plus Rust watchdog, realip and nethernet-proxy sidecars, next to an ' +
        'fs-agent and node-local hot storage. Seed and archive jobs move worlds to MinIO cold storage, the database VM ' +
        'holds PostgreSQL and SigNoz, and GitHub Actions, Docker Hub and Argo CD deploy it all.',
      caption:
        'The platform in December 2026, from the three machines that run the cluster up to two request paths: one for the ' +
        'game, one for the web.',
    },
    layers: [
      {
        ...f.layers.physical,
        title: 'Bare metal',
        items: [
          'Dedicated AMD Ryzen and Intel Xeon servers',
          `${s.figures.machinesRio} machines in Rio de Janeiro, ${s.figures.machinesBahia} in Bahia, one of them still a spare`,
          'Three of them run Proxmox under the cluster: a Ryzen, a dual Xeon and a Xeon',
          'A cold-storage disk passed through to its VM',
          'Segmented network',
        ],
      },
      {
        ...f.layers.virtualization,
        title: 'Proxmox virtualization',
        items: [
          'Three k3s control-planes with etcd, spread across the hosts, so losing a control VM keeps quorum',
          'Standard workers, plus a high-performance worker that takes only high-performance plans',
          'PostgreSQL, SigNoz and MinIO cold storage on VMs outside the cluster, so a k3s upgrade never moves data',
          'A crash takes down its VM and nothing else',
        ],
      },
      {
        ...f.layers.orchestration,
        title: 'k3s cluster',
        items: [
          '`painel` - the site, the panel, the API and the startup queue',
          '`servers` - one pod per game server: Minecraft plus Rust sidecars (watchdog, realip, nethernet-proxy), an ' +
            'fs-agent beside each volume, and seed and archive jobs',
          'Hot storage on node-local LVM volumes through OpenEBS',
          '`monitoring` - an OpenTelemetry collector for node and pod metrics',
          'Images built by GitHub Actions, deployed by digest through Argo CD from a separate cluster',
          'A beta environment on the same images, with its own database and feature flags',
        ],
      },
      {
        ...f.layers.edge,
        title: 'Edge and ingress',
        items: [
          'Cloudflare for DNS and TLS on the site and the panel',
          'A site-to-site VPN from a MikroTik CHR edge to a MikroTik CHR VM in the datacenter, which replaced an RB3011',
          'Game traffic skips Cloudflare: Java goes to ceu-router on the default port, Bedrock and extra ports go straight ' +
            'to the pod',
          'Traefik with ACME DNS-01 certificates for HTTPS',
        ],
      },
    ],
  },

  flow: {
    intro: 'What actually happens between pressing the button and a world being reachable.',
    steps: [
      {
        id: f.flowSteps.wizard,
        actor: 'panel',
        title: 'The wizard asks in player language',
        detail:
          'Where do your friends play, plugins or mods. Software, version and template come from the answers, so nobody has to ' +
          'know what Paper, Purpur or Fabric are.',
      },
      {
        id: f.flowSteps.admission,
        actor: 'backend',
        title: 'Rules are checked, and almost nothing is allocated',
        detail:
          'Plan limits, community quota and ABAC permissions resolve first, and all that gets written is a database row, a ' +
          'reserved port and encrypted SFTP credentials. Nothing exists in the cluster yet.',
      },
      {
        id: f.flowSteps.queue,
        actor: 'engine',
        title: 'Every start goes through a queue',
        detail:
          'Each request gets a tier - free, paid or high-performance - and paid goes before free. Every minute the queue ' +
          'sums the CPU, memory and disk already reserved on each node and releases a start only if it fits. Otherwise ' +
          'the panel shows "Waiting for resources".',
      },
      {
        id: f.flowSteps.seed,
        actor: 'cluster',
        title: 'The world is restored to the node, then the pod comes up',
        detail:
          'If the volume is still on the node, the restore is skipped and the server boots in seconds. Otherwise a seed ' +
          'job unpacks the world zip from MinIO onto a node-local volume. The pod starts with its Rust sidecars.',
      },
      {
        id: f.flowSteps.watch,
        actor: 'watchdog',
        title: 'Player count is polled over the Minecraft protocol',
        detail:
          'A Rust sidecar of about 1 MiB in every pod asks the game server itself, then reports the number back to the API.',
      },
      {
        id: f.flowSteps.idle,
        actor: 'engine',
        title: 'An empty server gets stopped',
        detail:
          'After ten idle minutes on the free tier the server stops, and its volume sits on the node for another thirty ' +
          'before the archive cron comes for it. Paid plans keep their volume, so they come back faster. The free tier ' +
          'works because most servers spend most of their time stopped.',
      },
      {
        id: f.flowSteps.archive,
        actor: 'storage',
        title: 'The world is zipped into object storage and the volume is deleted',
        detail: 'Restarting re-seeds from that zip. Nothing is lost, and an idle server holds no cluster capacity.',
      },
    ],
  },

  sky: {
    intro:
      'Sky is the assistant on the platform. It answers in the panel and in Discord, and it can act on the account of ' +
      "whoever is asking - with that person's permissions, never with any of its own.",
    blocks: [
      {
        id: f.skyBlocks.chat,
        label: '# the help chat',
        intro:
          'One engine answers in both places. The widget in the panel and the bot in Discord run the same service, and ' +
          'the Next.js route in front of the widget is a proxy that pipes the reply through as it arrives.',
        points: [
          'Replies stream over Server-Sent Events, and the same channel carries the status line the widget shows while a ' +
            'tool is running.',
          'Answers come from a curated set of markdown files about the platform, searched by keyword with heading matches ' +
            'weighted higher. There are no embeddings and no vector database; the corpus is small enough to load whole, ' +
            'so the common question never reaches a search at all.',
          'The search tolerates missing accents and pasted error messages, and the answer links the article it came ' +
            'from. The release notes are part of the corpus, so Sky can say when a feature shipped or whether a bug is ' +
            'already fixed, with a link to that version.',
          'Sky knows which server, community or help article is open, so it does not ask again, and it confirms the ' +
            'server with the person before acting on it.',
          'The conversation survives a page reload, a failed reply offers to try again, and talking to a person is one ' +
            'button away.',
          'Every Discord channel has a mode - answer everything, answer only when mentioned, or stay out. Ticket channels ' +
            'get a greeting, and Sky keeps quiet when the person talking is staff.',
          'The bot runs on exactly one replica at a time, elected through a Postgres advisory lock. Losing the lock ' +
            'disconnects the gateway and another replica takes over.',
          'When it cannot solve something, the `escalate_to_human` tool pings the team in that channel instead of letting the model ' +
            'improvise an answer.',
        ],
      },
      {
        id: f.skyBlocks.tools,
        label: '# tool calling',
        intro:
          `The model can call ${s.figures.skyTools} tools. None of them touch the database: each one is an HTTP call to ` +
          "the platform's own API carrying the JWT of the person in the conversation, so a tool call is authorised the " +
          'same way a click in the panel is.',
        points: [
          'Permissions come from ABAC, the same matrix the panel reads. Sky never holds a credential of its own.',
          'Reading is open to anyone signed in: communities, servers, live status, console output, files, backups, plan ' +
            'and balance.',
          'Writing - editing a config file, starting or stopping a server, running a console command, creating a backup - ' +
            'needs an active paid plan, and that check fails closed.',
          'Nothing destructive runs on the first call. The tool returns `needsConfirmation`, Sky has to ask, and only a ' +
            'second call with `confirmed: true` goes through.',
          'A reply gets at most six tool rounds, and the last round is served without tools, so it has to stop ' +
            'investigating and answer.',
        ],
      },
      {
        id: f.skyBlocks.investigation,
        label: '# diagnostics',
        intro:
          'When a server will not boot, the console is a wall of English stack traces. Diagnostics is a separate loop ' +
          'that reads the server and writes a report: what is wrong, the evidence for it, and the fixes as buttons.',
        points: [
          'The model gets read-only tools and eight rounds. The prompt pushes it to ask for several files in one round, ' +
            'because rounds are the scarce thing.',
          'It finishes by calling the `submit_diagnosis` tool: a summary in plain Portuguese, findings marked `INFO`, `WARNING` or ' +
            '`CRITICAL`, and proposed actions. If it never calls it, the run returns text and no actions.',
          'Every finding has to cite something it actually read - a log line, a config value, a filename. Without that it ' +
            'is a guess, and a guess sends the owner to change the wrong thing.',
          "The quota belongs to the server, not to the account clicking. It comes from that server's hosting plan, and a " +
            'community with several admins would otherwise get a different limit depending on who asked.',
          'A limit of zero also means unavailable, which is how the feature gets switched on and off for the free tier ' +
            'from the admin panel without a deploy.',
          'A run that passes its cost ceiling stops and returns what it has. A partial report beats an open invoice.',
          'Tool names are rewritten into plain language before the report is stored.',
        ],
      },
    ],
  },

  engineering: {
    intro: 'Six that took real work, plus a few smaller ones I keep coming back to.',
    deepDives: [
      {
        ...f.deepDives.coldStorage,
        title: 'A server that is not running costs nothing',
        problem:
          'Every idle server pinning a volume to a node is capacity nobody is using. On a free tier, where most servers sit ' +
          'empty most of the time, that is the entire capacity budget.',
        approach: [
          'Creating a server allocates nothing in the cluster: a row, a reserved port, encrypted SFTP credentials. The first ' +
            'start does all the real work, and a CronJob drains it through ' +
            '`WAITING → PROCESSING → SEEDING → STARTING → COMPLETED | FAILED`.',
          'At rest a world is one object, `sv-{id}/.ceugg-world.zip`. A cron finds volumes idle past a 30-minute TTL, ' +
            'streams them out and deletes the volume.',
          'The write streams straight into a `.tmp` key, then `rclone moveto` promotes it. That move is a server-side copy, ' +
            'so it is atomic: a crashed upload leaves a stray `.tmp` and never touches the live zip.',
          'Reads resolve zip-first, which doubles as the migration story: loose objects under the prefix only exist as ' +
            'pre-migration leftovers.',
          'A running world lives on node-local LVM through OpenEBS, because Minecraft is I/O-bound. The cost is that the ' +
            'volume pins the server to its node, so restore, the file manager and SFTP all have to run there.',
        ],
        outcome:
          `This is what lets ${s.figures.createdServers} created servers sit on a three-machine cluster. The ` +
          'ones nobody is playing on hold no cluster capacity at all, and come back from a single zip when someone does.',
      },
      {
        ...f.deepDives.scheduling,
        title: 'Capacity you cannot oversell',
        problem:
          'Paid plans promise reserved CPU and RAM. On a cluster that also runs a free tier, "reserved" only means something ' +
          'if the scheduler refuses to hand that capacity to anyone else.',
        approach: [
          'Nodes carry `ceu.gg/tier=high-performance` and `ceu.gg/storage-gb` labels. Disk gating rides on a label because ' +
            'Kubernetes does not expose volume-group size, and the namespaced ServiceAccount cannot list `persistentvolumes`.',
          'High-performance nodes are exclusive. A free or standard server never lands on one, even when it is empty.',
          'There is no silent downgrade. A high-performance request that cannot be placed parks in `WAITING_RESOURCES` and ' +
            'raises an ops alert.',
          'Standard nodes hold a hard 20% reserve for paid servers, and free servers never borrow it. Memory is reserved at ' +
            '100% because it is incompressible; CPU has a tunable request ratio because it is not.',
          'The queue rules are pure functions, tested on their own. Each queue bug fix ships with a test that reproduces it.',
        ],
        outcome:
          'The guarantee holds by refusal, not by observation. A paid server finds its resources free because nothing else ' +
          'was allowed to take them.',
      },
      {
        ...f.deepDives.skyTools,
        title: 'Letting a model act on a real account',
        problem:
          'In the chat, unlike in diagnostics, Sky can start a server, rewrite a config file and run console commands. ' +
          'The model is the one deciding when to reach for those.',
        approach: [
          "Tools never touch a repository. Each one is an HTTP call to the platform's own API carrying the user's JWT, so " +
            'whether an action is allowed gets answered by the same ABAC, specifications and domain events that answer it ' +
            'for a click in the panel.',
          'The token is checked for expiry before the call. A dead session returns a `session_expired` payload that ' +
            'doubles as an instruction: ask the person to sign in again, do not retry.',
          'The paid-plan gate fails closed. If the plan lookup itself errors, the write does not happen.',
          'Anything destructive returns `needsConfirmation` instead of running. Sky has to ask, wait for a yes, and call ' +
            'again with `confirmed: true`.',
        ],
        outcome:
          'The model picks what to attempt. It never picks what it is allowed to do. The diagnostic mode answers the ' +
          'same question by deleting the write tools altogether, because there the input is text any player can author.',
      },
      {
        ...f.deepDives.skyDiagnostics,
        title: 'An agent with no write tools',
        problem:
          "Sky reads a server's console, config files and plugin list to explain why it will not boot. Any player on that " +
          'server can write to all three.',
        approach: [
          'In diagnostic mode the model gets no write tools at all. So a file named to look like an instruction stays what ' +
            'it is: text in a report.',
          'Authorization never comes from the model. The client sends only the id of a proposed action, and the backend ' +
            're-reads that action from what was persisted on the run and revalidates it from scratch.',
          'Actions are a closed allow-list. Each one passes ABAC, plan, quota and cooldown before it runs.',
        ],
        outcome:
          'A hostile filename can change what the model says. It cannot change what the system does - that is the whole ' +
          "point of keeping the authority outside the model's output.",
      },
      {
        ...f.deepDives.router,
        title: "A port-less address and the player's real IP",
        problem:
          'Every Java server had its own port, found through a DNS SRV record. Launchers that ignore SRV made players type ' +
          "the port, and the server saw a cluster node's address instead of the player's, so IP bans and protection " +
          'plugins were blind.',
        approach: [
          'ceu-router, written in Rust, listens on the default Minecraft port on the host network. The first packet of a ' +
            'Java connection carries the address the client typed, and that address names the server.',
          "After that packet it only copies bytes. It dials the server's pod with a PROXY protocol v2 header carrying the " +
            "player's IP, and a `realip` sidecar hands the connection to Minecraft with that IP as the source.",
          'The backend owns the route table, and authentication stays with each server. The old per-server port still ' +
            'works, so saved addresses do not break.',
          'Bedrock takes another path. Since 1.26.50 it speaks NetherNet, one WebRTC connection per player, and a Rust ' +
            '`nethernet-proxy` sidecar rewrites the addresses the server announces to the public one.',
        ],
        outcome:
          'Any launcher reaches `name.minecraft.ceu.gg` with no port, and bans, connection logs and protection plugins see ' +
          'the actual player. The price is under open questions: the router runs as a single instance.',
      },
      {
        ...f.deepDives.rust,
        title: 'Memory that repeats on every pod',
        problem:
          'Sidecars run once per server, so every megabyte one holds is multiplied by every pod on the node and comes out of ' +
          'what the game servers get. The Node.js watchdog sat at 80 to 95 MiB idle, with nobody connected.',
        approach: [
          'The watchdog was rewritten in Rust and runs at about 1 MiB, over 80× less. With 70 servers up, that returns more ' +
            'than 5 GiB to the nodes. The same image carries `realip`, `nethernet-proxy` and ceu-router.',
          "The SFTP container gave way to fs-agent, a Rust binary beside each server's volume. A file operation used to " +
            'open an SSH session and move files one at a time over the network. Now the backend makes one HTTP call and ' +
            'fs-agent works on the disk.',
          'Measured against the old path: listing a folder went from 976 ms to 3 ms, reading 100 KB from 1,028 ms to 3 ms, ' +
            'writing 100 KB from 934 ms to 4 ms, and deleting a folder of 4,000 files from 26 s to 0.12 s.',
          'Upload extraction, zip downloads and tar.gz backups run next to the volume, so a world never crosses the network ' +
            "twice. Owners still get SFTP and FTP from fs-agent, confined to their server's folder.",
          'The backend stays NestJS. Its heavy paths - world extraction, Bedrock addons, parallel-gzip backups to Google ' +
            "Drive with resume - got a Rust version loaded through napi, kept as the fallback when a server's fs-agent " +
            'does not answer.',
        ],
        outcome:
          'The memory went back to the game servers, and the file manager went from about a second per operation to ' +
          'answering at once: between 215× and 340× faster across the operations measured.',
      },
    ],
    smallerFixes: [
      {
        id: f.smallerFixes.heapCeiling,
        title: 'Heap ceiling against the container limit',
        detail:
          '`--max-old-space-size=768` under a 1Gi limit. Left alone, V8 aims at a ceiling the cgroup will not give it, and ' +
          'the kernel OOM-kills the process before a full GC runs.',
      },
      {
        id: f.smallerFixes.threadpool,
        title: 'libuv threads against cgroup cores',
        detail:
          "`UV_THREADPOOL_SIZE` cut from 16 to 8. Node sized its pool from the host's 38 cores, not the 4 it actually had, " +
          'so the threads oversubscribed by 4× and stalled under archive and SFTP bursts.',
      },
      {
        id: f.smallerFixes.agentLeak,
        title: 'A socket leak in the Kubernetes client',
        detail:
          'Every client construction built a fresh `https.Agent`, so connections piled up in ESTABLISHED and were never ' +
          'reused. Memoising the agent fixed it.',
      },
      {
        id: f.smallerFixes.worldLocks,
        title: 'A lock on everything that moves a world',
        detail:
          'Node migration, archiving, restore and volume deletion check whether the volume is in use before they act. ' +
          'Each lock came out of a real failure, and each one has a test.',
      },
    ],
  },

  observability: {
    intro:
      'The backend and the Rust sidecars send logs, traces and metrics over OpenTelemetry to SigNoz, which runs on the ' +
      'database VM. A collector inside the cluster gathers node and pod metrics. The sidecars write only to ' +
      'OpenTelemetry, because pod output is what the panel console shows, and owners want the Minecraft log there.',
    covers: [
      'Cluster and per-workload CPU',
      'Node and pod memory',
      'Active pod count and cluster state',
      'API gateway latency, error rate and throughput',
      'Per-server resource use and availability',
      'Node capacity snapshots, feeding the scheduler',
      'Database, cluster and network health on the public status page',
    ],
  },

  security: {
    intro:
      'A free tier is an open invitation. Mass server creation, arbitrary code execution and hostile file uploads all have ' +
      'to be barred.',
    measures: [
      'No executable uploads. Plugins, mods and datapacks arrive through the integrated CurseForge and Modrinth catalogue.',
      'Everything goes through the panel and the API. There is no shell, and no path from a game server to the host filesystem.',
      'Containers run non-root, with CPU and memory limits per pod.',
      "SFTP and FTP are served by each server's fs-agent and confined to that server's folder.",
      'Permissions are ABAC throughout: a matrix the frontend reads from the API, never a hardcoded role check.',
    ],
  },

  incidents: {
    intro: 'Three changed how the platform is run.',
    items: [
      {
        id: f.incidents.coldStorageDetach,
        title: 'The cold-storage disk detached',
        impact: 'The disk backing cold storage dropped out with no warning.',
        lesson: 'Redundancy stopped being a later problem, and recovery got a written procedure.',
      },
      {
        id: f.incidents.ipv4Outage,
        title: 'A day without IPv4',
        impact: 'IPv4 access was lost for close to a full day.',
        lesson: 'Access now runs over independent routes, so losing one no longer takes the platform down.',
      },
      {
        id: f.incidents.diskFull,
        title: 'The disks filled up, more than once',
        impact: "Both the nodes' local disks and cold storage ran out of space several times this year.",
        lesson:
          'Disk is the first resource to run out. The queue now checks disk before releasing a start, and the archive job ' +
          'pauses after several failures in a row.',
      },
    ],
    openQuestions: [
      'The edge router forwards to one address, so ceu-router runs as a single instance pinned to a control-plane. ' +
        'Kubernetes restarts a crashed process in seconds, but if that node goes down, game traffic goes with it.',
      'There is no regional strategy yet - fine at this size, and it will not stay fine.',
    ],
  },

  timeline: [
    {
      ...milestones.alpha,
      title: 'First servers on own hardware',
      description: 'A panel, a cluster, and enough of an engine to create a world and connect to it.',
    },
    {
      ...milestones.v018,
      title: 'Addressing and control',
      description:
        'Custom subdomains, extra TCP and UDP ports with SRV records for plugins that need their own connections, force ' +
        'stop, and console logs that survive a restart.',
    },
    {
      ...milestones.v100,
      title: 'Public beta',
      description:
        'The startup queue with live progress, the file manager, ABAC permissions with a role hierarchy, Google Drive ' +
        'backups, and audit logs derived from domain events.',
    },
    {
      ...milestones.v15,
      title: 'Capacity awareness',
      description:
        'Node capacity snapshots, queue admission by available capacity, and the `WAITING_RESOURCES` state. The memoised ' +
        '`https.Agent` fix landed here, and Sky reached Discord.',
    },
    {
      ...milestones.v200,
      title: 'Reserved capacity and a diagnostic agent',
      description:
        'The largest change since beta. Per-server plans with genuinely reserved CPU, RAM and disk; exclusive ' +
        "high-performance node pools bounded by real hardware; a guided creation flow; and Sky's read-only diagnostic mode.",
    },
    {
      ...milestones.v22,
      title: 'Bedrock on NetherNet',
      description:
        'Minecraft Bedrock moved to NetherNet, and a Rust sidecar kept the same address and port working. Java servers ' +
        'with Geyser got their own Bedrock port for crossplay.',
    },
    {
      ...milestones.v219,
      title: 'A router and a file agent, both in Rust',
      description:
        "Java addresses with no port and the player's real IP through ceu-router, then fs-agent in place of the SFTP " +
        'container: FTP access and a file manager that answers at once.',
    },
  ],

  stack: [
    { label: 'Frontend', items: f.stack.frontend },
    { label: 'Backend', items: f.stack.backend },
    { label: 'Data', items: f.stack.data },
    { label: 'AI', items: f.stack.ai },
    { label: 'Infrastructure', items: f.stack.infrastructure },
    { label: 'Observability', items: f.stack.observability },
    { label: 'Integrations', items: f.stack.integrations },
  ],
};
