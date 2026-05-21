/**
 * ==============================================================================
 *                     CSF | Classic Soccer Federation
 *                     Discord Bot - Sistema Completo
 * ==============================================================================
 * 
 * Este é um bot completo, altamente escalável e pronto para produção projetado
 * especificamente para a CSF | Classic Soccer Federation.
 * 
 * Todos os sistemas estão unificados e organizados de forma modular dentro deste único arquivo.
 * Configure IDs, cargos e canais no bloco BOT_CONFIG no topo do arquivo.
 * 
 * Sistemas inclusos:
 * 1. Banco de Dados JSON Portátil (Seguro e rápido contra corrupções)
 * 2. Motor Visual Premium (Estética moderna de futebol em HSL)
 * 3. Escudo de Segurança (Anti-Spam, Anti-Raid e Limitador de Frequência)
 * 4. Sistema de Configurações Dinâmicas (Cargos e Canais personalizáveis)
 * 5. Sistema de Contratos (Managers propõem, jogadores aceitam por botões, cargos/nicks atualizam)
 * 6. Sistema de Free Agents (Mural interativo, registro e contatos diretos)
 * 7. Sistema de Scrims (Agendamento, registro de times por botões/modais e resultados)
 * 8. Sistema de Scouting (Testes agendados por botões, avaliações numéricas e boletins)
 * 9. Recomendações & Reccos (Sistema reputacional com notas de 1 a 5 estrelas)
 * 10. Moderação & Administração Completa (Warns, Ban, Kick, Mute, Purge, Lockdown, Slowmode)
 * 11. Sistema de Tickets (Suporte com categorias, staff assume, avaliação após fechamento)
 * 12. Sistema de Logs de Eventos do Servidor (Mensagens, cargos, membros, auditoria)
 * 
 * Desenvolvido por Antigravity. Todos os direitos reservados.
 * ==============================================================================
 */

require('dotenv').config();
const { 
  Client, 
  GatewayIntentBits, 
  Partials, 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  ModalBuilder, 
  TextInputBuilder, 
  TextInputStyle, 
  StringSelectMenuBuilder,
  ChannelType, 
  PermissionFlagsBits, 
  REST, 
  Routes,
  Collection,
  ApplicationCommandPermissionType,
  MessageFlags
} = require('discord.js');
const fs = require('fs');
const path = require('path');

// ==============================================================================
// CONFIGURAÇÃO — COLOQUE TODOS OS SEUS IDs E AJUSTES AQUI
// ==============================================================================
const BOT_CONFIG = {
  // Token do bot (deixe vazio '' para usar o .env → DISCORD_TOKEN)
  DISCORD_TOKEN: '',

  // ID do servidor principal da CSF (clique direito no servidor → Copiar ID)
  GUILD_ID: '1506795028901531711',

  // ─── CARGOS (Role IDs) ─────────────────────────────────────────────────────
  ROLES: {
    MANAGER: '',              // Cargo de manager (contratos, scouting...)
    SCRIM_ADMIN: '',          // Cargo de organizador de scrims
    AUTHORIZED: [
      // Cargos que veem e usam /config, /security e /moderacao
      // '1234567890123456789',
    ],
    TEAMS: [
      // Cargos de times permitidos em /contract (campo team)
      // '1234567890123456789',
    ],
    // ─── TICKETS ────────────────────────────────────────────────────────────
    SUPPORT_ROLES: [
      // IDs dos cargos que podem atender tickets (staff de suporte)
      // '1234567890123456789',
    ]
  },

  // ─── CANAIS (Channel IDs) ──────────────────────────────────────────────────
  CHANNELS: {
    LOGS: '1506795029845381232',
    LOGS_BAN: '',             // Canal de logs de ban
    LOGS_WARN: '',            // Canal de logs de warn
    LOGS_KICK: '',            // Canal de logs de kick
    LOGS_MUTE: '',            // Canal de logs de mute
    CONTRACTS: '',            // Canal de propostas de contrato
    TRANSFERS: '',            // Canal de anúncios de transferências
    SCRIMS: '',
    FREE_AGENTS: '1506814367465996338',
    SCOUTING: '',
    // ─── TICKETS ────────────────────────────────────────────────────────────
    TICKETS_CATEGORY: '1507024042056749116',     // ID da categoria onde os tickets serão criados
    TICKETS_LOGS: '1507021231415758869'          // Canal para logs de avaliações de tickets
  },

  // ─── MARCA / VISUAL ────────────────────────────────────────────────────────
  LEAGUE_LABEL: '[CSF] Classic Soccer Federation',
  LEAGUE_NAME: 'CSF | Classic Soccer Federation',
  // Ícone dos embeds: usa automaticamente a foto do servidor (não precisa de URL)
  BOT_ACTIVITY: 'CSF - Classic Soccer Federation',

  // ─── SEGURANÇA ─────────────────────────────────────────────────────────────
  ANTI_SPAM: {
    ENABLED: true,
    LIMIT: 5,                 // mensagens máximas
    WINDOW_MS: 5000,          // janela em ms
    ANTI_RAID: false          // lockdown de entrada
  },

  // Comandos visíveis só para ROLES.AUTHORIZED
  RESTRICTED_COMMANDS: ['config', 'security', 'moderacao'],

  // Intervalo mínimo entre comandos slash (ms)
  COMMAND_COOLDOWN_MS: 1500
};

/** Mescla IDs do topo do código com o que está no database.json */
function mergeWithBotConfig(guildId, config) {
  if (guildId !== BOT_CONFIG.GUILD_ID) return config;

  const r = BOT_CONFIG.ROLES;
  const c = BOT_CONFIG.CHANNELS;
  const s = BOT_CONFIG.ANTI_SPAM;

  return {
    ...config,
    managerRoleId: r.MANAGER || config.managerRoleId,
    scrimAdminRoleId: r.SCRIM_ADMIN || config.scrimAdminRoleId,
    logsChannelId: c.LOGS || config.logsChannelId,
    logsBanChannelId: c.LOGS_BAN || config.logsBanChannelId,
    logsWarnChannelId: c.LOGS_WARN || config.logsWarnChannelId,
    logsKickChannelId: c.LOGS_KICK || config.logsKickChannelId,
    logsMuteChannelId: c.LOGS_MUTE || config.logsMuteChannelId,
    contractsChannelId: c.CONTRACTS || config.contractsChannelId,
    transfersChannelId: c.TRANSFERS || config.transfersChannelId,
    scrimsChannelId: c.SCRIMS || config.scrimsChannelId,
    freeagentsChannelId: c.FREE_AGENTS || config.freeagentsChannelId,
    scoutingChannelId: c.SCOUTING || config.scoutingChannelId,
    ticketsCategoryId: c.TICKETS_CATEGORY || config.ticketsCategoryId,
    ticketsLogsChannelId: c.TICKETS_LOGS || config.ticketsLogsChannelId,
    supportRoleIds: r.SUPPORT_ROLES.length > 0 ? r.SUPPORT_ROLES : (config.supportRoleIds || []),
    authorizedRoleIds: r.AUTHORIZED.length > 0 ? r.AUTHORIZED : (config.authorizedRoleIds || []),
    authorizedTeamRoleIds: r.TEAMS.length > 0 ? r.TEAMS : (config.authorizedTeamRoleIds || []),
    antiSpam: s.ENABLED ?? config.antiSpam,
    antiRaid: s.ANTI_RAID ?? config.antiRaid,
    spamLimit: s.LIMIT ?? config.spamLimit,
    spamWindowMs: s.WINDOW_MS ?? config.spamWindowMs
  };
}

function getDiscordToken() {
  return BOT_CONFIG.DISCORD_TOKEN || process.env.DISCORD_TOKEN;
}

// ==========================================
// 1. INICIALIZAÇÃO E CLIENTE DISCORD
// ==========================================

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildPresences
  ],
  partials: [
    Partials.Message,
    Partials.Channel,
    Partials.GuildMember,
    Partials.User
  ]
});

// Cooldowns de comandos globais (segurança contra abusos)
client.cooldowns = new Collection();
// Limpeza periódica de cooldowns antigos (a cada hora)
setInterval(() => {
  const now = Date.now();
  for (const [userId, timestamp] of client.cooldowns.entries()) {
    if (now - timestamp > BOT_CONFIG.COMMAND_COOLDOWN_MS * 2) {
      client.cooldowns.delete(userId);
    }
  }
}, 3600000);

// ==========================================
// 2. BANCO DE DADOS INTEGRADO (JSON DATABASE)
// ==========================================
/**
 * Uma classe de banco de dados robusta e sem dependências binárias nativas.
 * Utiliza gravações atômicas (grava em .tmp e renomeia) para evitar perda de dados.
 */
class JSONDatabase {
  constructor(filePath) {
    this.filePath = filePath || path.join(__dirname, 'database.json');
    this.backupPath = this.filePath + '.bak';
    this.data = {
      config: {},        // guildId -> config
      users: {},         // userId -> { warns: [], scoutingGrades: [] }
      contracts: {},     // contractId -> contractData
      free_agents: {},   // userId -> freeAgentData
      scrims: {},        // scrimId -> scrimData
      scouting: {},      // scoutingId -> scoutingData
      reccos: {},        // userId -> [ { authorId, rating, feedback, date } ]
      friendlies: {},    // friendlyId -> friendlyData
      moderation: {},    // logId -> modLogData
    };
    this.init();
  }

  init() {
    if (fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        this.data = JSON.parse(raw);
        // Garante que todas as tabelas existam
        this.data.config = this.data.config || {};
        this.data.users = this.data.users || {};
        this.data.contracts = this.data.contracts || {};
        this.data.free_agents = this.data.free_agents || {};
        this.data.scrims = this.data.scrims || {};
        this.data.scouting = this.data.scouting || {};
        this.data.reccos = this.data.reccos || {};
        this.data.friendlies = this.data.friendlies || {};
        this.data.moderation = this.data.moderation || {};
      } catch (err) {
        console.error("Erro ao carregar banco de dados principal. Tentando restaurar backup...", err);
        this.restoreBackup();
      }
    } else {
      this.save();
    }
  }

  save() {
    try {
      const tempPath = this.filePath + '.tmp';
      const content = JSON.stringify(this.data, null, 2);
      fs.writeFileSync(tempPath, content, 'utf8');
      
      // Cria backup do arquivo atual válido antes de sobrescrever
      if (fs.existsSync(this.filePath)) {
        fs.copyFileSync(this.filePath, this.backupPath);
      }
      
      fs.renameSync(tempPath, this.filePath);
    } catch (err) {
      console.error("Erro ao salvar banco de dados:", err);
    }
  }

  restoreBackup() {
    if (fs.existsSync(this.backupPath)) {
      try {
        const raw = fs.readFileSync(this.backupPath, 'utf8');
        this.data = JSON.parse(raw);
        fs.writeFileSync(this.filePath, raw, 'utf8');
        console.log("Banco de dados restaurado com sucesso através do backup.");
      } catch (err) {
        console.error("Erro ao restaurar backup:", err);
      }
    } else {
      console.error("Nenhum arquivo de backup encontrado para restauração!");
    }
  }

  // Getters e setters genéricos rápidos
  getGuildConfig(guildId) {
    if (!this.data.config[guildId]) {
      this.data.config[guildId] = {
        managerRoleId: null,
        scrimAdminRoleId: null,
        logsChannelId: null,
        logsBanChannelId: null,
        logsWarnChannelId: null,
        logsKickChannelId: null,
        logsMuteChannelId: null,
        contractsChannelId: null,
        transfersChannelId: null,
        scrimsChannelId: null,
        freeagentsChannelId: null,
        scoutingChannelId: null,
        ticketsCategoryId: null,
        ticketsLogsChannelId: null,
        supportRoleIds: [],
        authorizedRoleIds: [],
        authorizedTeamRoleIds: [],
        antiSpam: true,
        antiRaid: false,
        spamLimit: 5,
        spamWindowMs: 5000
      };
      this.save();
    }
    return mergeWithBotConfig(guildId, this.data.config[guildId]);
  }

  saveGuildConfig(guildId, config) {
    this.data.config[guildId] = { ...this.getGuildConfig(guildId), ...config };
    this.save();
  }

  getUser(userId) {
    if (!this.data.users[userId]) {
      this.data.users[userId] = {
        warns: [],
        scoutingGrades: []
      };
      this.save();
    }
    return this.data.users[userId];
  }

  saveUser(userId, userData) {
    this.data.users[userId] = { ...this.getUser(userId), ...userData };
    this.save();
  }
}

const db = new JSONDatabase();

// ==========================================
// 3. MOTOR VISUAL PREMIUM (ESTÉTICA CSF)
// ==========================================
/**
 * Construtores de embeds e cores padronizados de altíssimo nível.
 * O tema oficial da CSF utiliza verde vibrante (#00a859) e detalhes premium.
 */
const CSFColors = {
  PRIMARY: '#00a859',  // Verde CSF
  SECONDARY: '#ffffff',// Branco Limpo
  GOLD: '#d4af37',     // Ouro (Títulos/Destaques)
  DANGER: '#ed4245',   // Vermelho Erro/Punição
  SUCCESS: '#57f287',  // Verde Sucesso
  INFO: '#5865f2',     // Azul Informativo
  DARK: '#121212'      // Cinza Escuro Premium
};

function formatCSFFooter(date = new Date()) {
  const dateStr = date.toLocaleDateString('pt-BR');
  return `${BOT_CONFIG.LEAGUE_LABEL} - ${dateStr}`;
}

function formatUserMention(user) {
  return `<@${user.id}> (@${user.username})`;
}

function getGuildIconURL(guild, size = 256) {
  return guild?.iconURL({ size, extension: 'png' }) || null;
}

function buildFreeAgentEmbed(guild, user, data) {
  const embed = new EmbedBuilder()
    .setColor('#2b2d31')
    .setTitle('Free Agent')
    .addFields(
      { name: 'Posição', value: data.position || '—', inline: true },
      { name: 'Plataforma', value: data.platform || data.availability || '—', inline: true },
      { name: 'Experiência', value: data.experience || data.bio || '—', inline: false }
    )
    .setThumbnail(user.displayAvatarURL({ size: 256 }))
    .setFooter({ text: formatCSFFooter() })
    .setTimestamp();

  const guildIcon = getGuildIconURL(guild, 64);
  if (guildIcon) embed.setAuthor({ name: 'Free Agent', iconURL: guildIcon });

  return embed;
}

function buildScoutingEmbed(guild, user, teamRole, posicao, sobre) {
  const embed = new EmbedBuilder()
    .setColor('#2b2d31')
    .setDescription(`**${user.username} está recrutando!**`)
    .addFields(
      { name: 'Time', value: `${teamRole}`, inline: true },
      { name: 'Posição', value: posicao, inline: true },
      { name: 'Sobre', value: sobre, inline: false }
    )
    .setFooter({ text: formatCSFFooter() })
    .setTimestamp();

  const guildIcon = getGuildIconURL(guild, 256);
  if (guildIcon) {
    embed.setAuthor({ name: 'Scouting', iconURL: getGuildIconURL(guild, 64) });
    embed.setThumbnail(guildIcon);
  } else {
    embed.setAuthor({ name: 'Scouting' });
  }

  return embed;
}

function buildContractProposalEmbed({ guild, signeeUser, signeeMember, contractorUser, contract }) {
  const authorName = `${signeeMember?.displayName || signeeUser.username}, um contrato foi proposto por ${contractorUser.username}.`;

  return new EmbedBuilder()
    .setColor('#2b2d31')
    .setAuthor({
      name: authorName,
      iconURL: getGuildIconURL(guild, 64) || undefined
    })
    .setTitle('Agreement Contract')
    .setDescription(
      'Ao assinar este contrato, você se compromete a representar o Contratante e seu time com dedicação durante o campeonato.'
    )
    .addFields(
      { name: 'Signee', value: formatUserMention(signeeUser), inline: true },
      { name: 'Contractor', value: `<@${contractorUser.id}>`, inline: true },
      { name: 'Team', value: contract.team, inline: true },
      { name: 'Position', value: contract.position || '—', inline: true },
      { name: 'Role', value: contract.playerRoleName || '—', inline: true }
    )
    .setFooter({ text: formatCSFFooter() })
    .setTimestamp();
}

function buildContractAcceptedEmbed({ signeeUser, contractorUser, contract, signedAt }) {
  const signedLabel = signedAt.toLocaleString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return new EmbedBuilder()
    .setColor(CSFColors.SUCCESS)
    .setTitle('Contract Accepted')
    .setDescription(`${signeeUser} assinou com ${contract.team}`)
    .addFields(
      { name: 'Signee', value: `<@${signeeUser.id}>`, inline: true },
      { name: 'Contractor', value: `<@${contractorUser.id}>`, inline: true },
      { name: 'Team', value: contract.team, inline: true },
      { name: 'Position', value: contract.position || '—', inline: true },
      { name: 'Role', value: contract.playerRoleName || '—', inline: true },
      { name: 'Signed on', value: signedLabel, inline: false }
    )
    .setFooter({ text: formatCSFFooter(signedAt) })
    .setTimestamp(signedAt);
}

function buildContractDeclinedEmbed({ signeeUser, contract }) {
  return new EmbedBuilder()
    .setColor(CSFColors.DANGER)
    .setTitle('Contract Rejected')
    .setDescription(`${signeeUser} recusou o contrato com ${contract.team}`)
    .addFields(
      { name: 'Signee', value: formatUserMention(signeeUser), inline: true },
      { name: 'Team', value: contract.team, inline: true }
    )
    .setFooter({ text: formatCSFFooter() })
    .setTimestamp();
}

function buildCSFEmbed(title, description, color = CSFColors.PRIMARY, iconEmoji = '⚽', guild = null) {
  const embed = new EmbedBuilder()
    .setTitle(`${iconEmoji} ${title}`)
    .setDescription(description)
    .setColor(color)
    .setTimestamp();

  const guildIcon = getGuildIconURL(guild, 64);
  if (guildIcon) {
    embed.setAuthor({ name: BOT_CONFIG.LEAGUE_NAME, iconURL: guildIcon });
  } else {
    embed.setAuthor({ name: BOT_CONFIG.LEAGUE_NAME });
  }

  return embed;
}

// ==========================================
// 4. SISTEMA DE SEGURANÇA AVANÇADO (ANTI-ABUSO)
// ==========================================
/**
 * Escudo contra spam, raids e abusos de comandos com punições automáticas.
 */
class SecurityShield {
  constructor() {
    this.userMessageHistory = new Map(); // userId -> timestamps[]
  }

  /**
   * Verifica se o usuário está enviando mensagens muito rápido.
   * Se ultrapassar, retorna true e aplica punição ou alerta.
   */
  handleMessage(message) {
    if (!message.guild || !message.author || message.author.bot) return false;
    const guildConfig = db.getGuildConfig(message.guild.id);
    if (!guildConfig.antiSpam) return false;

    const userId = message.author.id;
    const now = Date.now();
    const limit = guildConfig.spamLimit || 5;
    const windowMs = guildConfig.spamWindowMs || 5000;

    if (!this.userMessageHistory.has(userId)) {
      this.userMessageHistory.set(userId, []);
    }

    const timestamps = this.userMessageHistory.get(userId);
    const recentTimestamps = timestamps.filter(ts => now - ts < windowMs);
    recentTimestamps.push(now);
    this.userMessageHistory.set(userId, recentTimestamps);

    if (recentTimestamps.length > limit) {
      // Punição automática por Spam
      this.applySpamPenalty(message);
      return true;
    }
    return false;
  }

  async applySpamPenalty(message) {
    const { guild, member, channel } = message;
    if (!member || !member.moderatable) return;

    try {
      // Apaga as últimas mensagens do usuário se possível
      await channel.bulkDelete(5, true).catch(() => {});

      // Timeout automático de 10 minutos
      await member.timeout(10 * 60 * 1000, "Anti-Spam Automático da CSF");
      
      const embed = buildCSFEmbed(
        "Membro Silenciado por Anti-Spam",
        `O membro ${member} foi silenciado automaticamente por **10 minutos** devido a spam frequente.`,
        CSFColors.DANGER,
        '🛡️'
      );
      await channel.send({ embeds: [embed] });

      // Loga a ação administrativa
      logSystemEvent(guild, buildCSFEmbed(
        "🛡️ Ação de Segurança: Timeout Automático",
        `**Usuário:** ${member} (${member.id})\n**Motivo:** Envio massivo de mensagens (Spam)\n**Punição:** Silenciamento por 10 minutos.`,
        CSFColors.DANGER
      ));
    } catch (err) {
      console.error("Erro ao aplicar penalidade de spam:", err);
    }
  }

  /**
   * Verifica se o Anti-Raid está ativado para barrar novas entradas.
   */
  handleMemberJoin(member) {
    const guildConfig = db.getGuildConfig(member.guild.id);
    if (guildConfig.antiRaid) {
      // Expulsa imediatamente e envia DM
      member.send({
        embeds: [buildCSFEmbed(
          "Servidor em Lockdown",
          `Olá! O servidor da **${BOT_CONFIG.LEAGUE_NAME}** está temporariamente em modo de segurança avançado (Lockdown). Sua entrada foi barrada para proteção do servidor. Tente novamente mais tarde.`,
          CSFColors.DANGER,
          '🔒'
        )]
      }).catch(() => {});

      member.kick("Anti-Raid / Lockdown Ativo").catch(err => console.error("Erro ao expulsar membro no Anti-Raid:", err));
      
      logSystemEvent(member.guild, buildCSFEmbed(
        "🔒 Segurança: Membro Barrado por Anti-Raid",
        `O usuário **${member.user.tag}** (${member.id}) tentou entrar no servidor mas foi expulso automaticamente pois o **Anti-Raid/Lockdown** está ativado!`,
        CSFColors.DANGER
      ));
      return true;
    }
    return false;
  }
}

const securityShield = new SecurityShield();

// ==========================================
// 5. HELPER DE REGISTRO DE LOGS DE SISTEMA
// ==========================================
/**
 * Função global para enviar logs formatados para o canal de logs configurado.
 */
async function logSystemEvent(guild, embed, type = 'general') {
  const guildConfig = db.getGuildConfig(guild.id);
  let channelId = guildConfig.logsChannelId;

  if (type === 'ban' && guildConfig.logsBanChannelId) channelId = guildConfig.logsBanChannelId;
  if (type === 'warn' && guildConfig.logsWarnChannelId) channelId = guildConfig.logsWarnChannelId;
  if (type === 'kick' && guildConfig.logsKickChannelId) channelId = guildConfig.logsKickChannelId;
  if (type === 'mute' && guildConfig.logsMuteChannelId) channelId = guildConfig.logsMuteChannelId;

  if (!channelId) return;

  const channel = guild.channels.cache.get(channelId);
  if (channel && channel.isTextBased()) {
    channel.send({ embeds: [embed] }).catch(() => {});
  }
}

// ==========================================
// 6. SISTEMA DE TICKETS
// ==========================================

// Constantes dos tickets (categorias)
const TICKET_CATEGORIES = {
  duvidas:     { label: 'Dúvidas',    description: 'Perguntas gerais sobre a liga ou o servidor.', emoji: '🤔' },
  parcerias:   { label: 'Parcerias',   description: 'Propostas de parceria e divulgações.',         emoji: '🤝' },
  denuncias:   { label: 'Denúncias',   description: 'Denunciar algum usuário do servidor.',         emoji: '🚨' },
  ownar_clube: { label: 'Ownar Clube', description: 'Solicitar ownership de um clube.',             emoji: '🏆' },
  outros:      { label: 'Outros',      description: 'Outros assuntos não listados acima.',          emoji: '📌' }
};

// Mapa em memória: channelId -> staffUserId (quem assumiu o ticket)
const ticketsAssumidos = new Map();

function getDonoIdFromTopic(topic) {
  if (!topic) return null;
  const match = topic.match(/ID:\s*(\d+)/);
  return match ? parseInt(match[1]) : null;
}

function buildTicketPanelEmbed(guild) {
  const embed = new EmbedBuilder()
    .setColor(CSFColors.PRIMARY)
    .setTitle('🎫 | Ajuda e Suporte')
    .setDescription(
      '# 🎫 | Ajuda e Suporte\n\n' +
      '**A equipe CSF estará sempre pronta para atender o seu ticket, ' +
      'portanto, precisamos que você tenha paciência e calma ao nos relatar.**\n\n' +
      '─\n\n' +
      '- 🤔 **Dúvidas** — Perguntas gerais sobre a liga ou o servidor\n' +
      '- 🤝 **Parcerias** — Propostas de parceria e divulgações\n' +
      '- 🚨 **Denúncias** — Denunciar algum usuário do servidor\n' +
      '- 🏆 **Ownar Clube** — Solicitar ownership de um clube\n' +
      '- 📌 **Outros** — Outros assuntos não listados acima\n\n' +
      '─\n\n' +
      '> ⏳ O horário de atendimento do seu ticket será de **8:00 às 22:00**, ' +
      'fora esse horário a equipe não tem obrigação de responde-lo.\n\n' +
      '*A equipe CSF agradece.*'
    )
    .setThumbnail(getGuildIconURL(guild, 256) || null)
    .setFooter({ text: formatCSFFooter() });

  return embed;
}

function buildTicketCriadoEmbed(categoriaKey, user) {
  const cat = TICKET_CATEGORIES[categoriaKey];
  const embed = new EmbedBuilder()
    .setColor(CSFColors.PRIMARY)
    .setTitle(`${cat.emoji} ${cat.label}`)
    .setDescription(
      `Olá ${user.toString()}! A equipe de suporte irá te atender em breve.\n\n` +
      `**Categoria:** ${cat.emoji} ${cat.label}\n` +
      `**Descrição:** ${cat.description}\n\n` +
      `Descreva sua situação com o máximo de detalhes possível.\n\n` +
      `⏰ Horário de atendimento: **08:00 às 22:00**`
    )
    .setThumbnail(getGuildIconURL(user.guild, 256) || null)
    .setFooter({ text: formatCSFFooter() })
    .setTimestamp();

  return embed;
}

function buildTicketAvaliacaoEmbed(nota, donoId, canalNome, comentario, guild) {
  const estrelas = '⭐'.repeat(nota) + '✩'.repeat(5 - nota);
  const descricao = ['Muito ruim 😞', 'Ruim 😕', 'Regular 😐', 'Bom 😊', 'Excelente! 🎉'][nota - 1];
  const cores = [0xFF4444, 0xFF8C00, 0xFFD700, 0x90EE90, 0x2ECC71];
  
  const embed = new EmbedBuilder()
    .setTitle('⭐ Nova Avaliação de Ticket')
    .setDescription(
      `**Ticket:** \`${canalNome}\`\n` +
      `**Usuário:** <@${donoId}>\n` +
      `**Nota:** ${estrelas}  \`${nota}/5\` — ${descricao}\n\n` +
      `**Comentário:**\n> ${comentario}`
    )
    .setColor(cores[nota - 1])
    .setFooter({ text: formatCSFFooter() })
    .setTimestamp();

  const guildIcon = getGuildIconURL(guild, 64);
  if (guildIcon) embed.setAuthor({ name: BOT_CONFIG.LEAGUE_NAME, iconURL: guildIcon });
  
  return embed;
}

async function criarCanalTicket(interaction, categoriaKey) {
  const guild = interaction.guild;
  const cat = TICKET_CATEGORIES[categoriaKey];
  const prefixo = categoriaKey.replace(/_/g, '-');
  const nomeCanal = `${prefixo}-${interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;

  const canalExistente = guild.channels.cache.find(ch => ch.name === nomeCanal && ch.type === ChannelType.GuildText);
  if (canalExistente) {
    await interaction.followUp({ content: `❌ Você já tem um ticket aberto em ${canalExistente.toString()}!`, ephemeral: true });
    return;
  }

  const config = db.getGuildConfig(guild.id);
  const categoriaId = config.ticketsCategoryId;
  if (!categoriaId) {
    await interaction.followUp({ content: '❌ Categoria de tickets não configurada. Use `/config canais` para definir.', ephemeral: true });
    return;
  }
  const categoria = guild.channels.cache.get(categoriaId);
  if (!categoria) {
    await interaction.followUp({ content: '❌ Categoria de tickets não encontrada.', ephemeral: true });
    return;
  }

  const supportRoleIds = config.supportRoleIds || [];
  const permissions = [
    { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
    { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
    { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ReadMessageHistory] }
  ];

  for (const roleId of supportRoleIds) {
    const role = guild.roles.cache.get(roleId);
    if (role) {
      permissions.push({ id: role.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] });
    }
  }

  const canalTicket = await guild.channels.create({
    name: nomeCanal,
    type: ChannelType.GuildText,
    parent: categoria.id,
    permissionOverwrites: permissions,
    topic: `Ticket de ${interaction.user.displayName} | Categoria: ${cat.label} | ID: ${interaction.user.id}`
  });

  const mencoes = supportRoleIds.map(id => `<@&${id}>`).join(' ');
  const embed = buildTicketCriadoEmbed(categoriaKey, interaction.user);
  
  const row = new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder().setCustomId('btn_fechar_ticket').setLabel('🔒 Fechar Ticket').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId('btn_painel_membro').setLabel('👤 Painel Membro').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('btn_painel_staff').setLabel('👮 Painel Staff').setStyle(ButtonStyle.Secondary)
    );

  await canalTicket.send({ content: `${interaction.user.toString()} ${mencoes}`, embeds: [embed], components: [row] });
  await interaction.followUp({ content: `✅ Ticket aberto em ${canalTicket.toString()}!`, ephemeral: true });
}

// ==========================================
// 7. DECLARAÇÃO DE COMANDOS SLASH (JSON) — CORRIGIDO
// ==========================================

const commandsData = [
  // 1. Configurações administrativas
  {
    name: 'config',
    description: 'Configurações administrativas gerais da liga CSF',
    options: [
      {
        name: 'status',
        description: 'Exibe a configuração atual de cargos e canais da liga',
        type: 1 // SUB_COMMAND
      },
      {
        name: 'cargos',
        description: 'Configura cargos da liga',
        type: 1,
        options: [
          { name: 'manager', description: 'Cargo oficial de Manager (Diretores de Times)', type: 8, required: true },
          { name: 'scrim_admin', description: 'Cargo oficial de Organizador de Scrims', type: 8, required: true },
          { name: 'autorizado', description: 'Cargo com permissão para config, security e administração do bot', type: 8, required: true }
        ]
      },
      {
        name: 'time-adicionar',
        description: 'Adiciona um cargo de time à lista autorizada para contratos',
        type: 1,
        options: [
          { name: 'cargo', description: 'Cargo do time (ex: Flamengo FC)', type: 8, required: true }
        ]
      },
      {
        name: 'time-remover',
        description: 'Remove um cargo de time da lista autorizada',
        type: 1,
        options: [
          { name: 'cargo', description: 'Cargo do time a remover', type: 8, required: true }
        ]
      },
      {
        name: 'canais',
        description: 'Configura os canais oficiais dos sistemas',
        type: 1,
        options: [
          { name: 'logs', description: 'Canal de logs gerais / logs_geral', type: 7, channel_types: [0] },
          { name: 'logs_ban', description: 'Canal de logs de ban', type: 7, channel_types: [0] },
          { name: 'logs_warn', description: 'Canal de logs de warn', type: 7, channel_types: [0] },
          { name: 'logs_kick', description: 'Canal de logs de kick', type: 7, channel_types: [0] },
          { name: 'logs_mute', description: 'Canal de logs de mute', type: 7, channel_types: [0] },
          { name: 'contracts', description: 'Canal de propostas de contrato', type: 7, channel_types: [0] },
          { name: 'transferencias', description: 'Canal de anúncios de transferências', type: 7, channel_types: [0] },
          { name: 'scrims', description: 'Canal para salas e registros de scrims', type: 7, channel_types: [0] },
          { name: 'freeagents', description: 'Canal do mural de free agents', type: 7, channel_types: [0] },
          { name: 'scouting', description: 'Canal de chamados de testes/scouting', type: 7, channel_types: [0] },
          { name: 'tickets_categoria', description: 'Categoria onde os tickets serão criados', type: 7, channel_types: [4] },
          { name: 'tickets_logs', description: 'Canal de logs de avaliações de tickets', type: 7, channel_types: [0] }
        ]
      },
      {
        name: 'suporte',
        description: 'Gerencia os cargos de suporte (staff que atende tickets)',
        type: 2, // SUB_COMMAND_GROUP
        options: [
          {
            name: 'adicionar',
            description: 'Adiciona um cargo de suporte',
            type: 1, // SUB_COMMAND
            options: [
              { name: 'cargo', description: 'Cargo a ser adicionado', type: 8, required: true }
            ]
          },
          {
            name: 'remover',
            description: 'Remove um cargo de suporte',
            type: 1, // SUB_COMMAND
            options: [
              { name: 'cargo', description: 'Cargo a ser removido', type: 8, required: true }
            ]
          },
          {
            name: 'listar',
            description: 'Lista os cargos de suporte atuais',
            type: 1 // SUB_COMMAND (sem options)
          }
        ]
      }
    ]
  },
  // 2. Sistema de Contratos
  {
    name: 'contract',
    description: 'Envia proposta de contrato para um jogador (Apenas Managers)',
    options: [
      { name: 'jogador', description: 'O jogador a receber a proposta', type: 6, required: true },
      { name: 'team', description: 'Cargo do time contratante (lista autorizada)', type: 8, required: true },
      { name: 'position', description: 'Posição do jogador (ex: Meio-Campo)', type: 3, required: true },
      { name: 'role', description: 'Cargo que o jogador receberá ao assinar', type: 3, required: true }
    ]
  },
  // 3. Sistema de Free Agents
  {
    name: 'freeagent',
    description: 'Registra-se no mural público de Free Agents',
    options: [
      { name: 'posicao', description: 'Sua posição (ex: Goleiro, Atacante)', type: 3, required: true },
      { name: 'plataforma', description: 'Plataforma que joga (ex: PC, Xbox, PS5)', type: 3, required: true },
      { name: 'experiencia', description: 'Nível de experiência (ex: Intermediário, Avançado)', type: 3, required: true }
    ]
  },
  // 4. Sistema de Scrims
  {
    name: 'scrim',
    description: 'Gerenciamento de treinos coletivos / Scrims',
    options: [
      {
        name: 'criar',
        description: 'Cria uma nova sala de Scrim para registro (Apenas Cargos Autorizados)',
        type: 1,
        options: [
          { name: 'titulo', description: 'Título ou Edição da Scrim (ex: Scrim de Elite A)', type: 3, required: true },
          { name: 'slots', description: 'Número total de slots de times (ex: 6)', type: 4, required: true },
          { name: 'horario', description: 'Horário de início (ex: 21:00h)', type: 3, required: true }
        ]
      },
    ]
  },
  // 5. Sistema de Scouting
  {
    name: 'scouting',
    description: 'Publica recrutamento no canal de scouting (Apenas Managers)',
    options: [
      { name: 'time', description: 'Cargo do time que está recrutando', type: 8, required: true },
      { name: 'posicao', description: 'Posição procurada (ex: cb, st)', type: 3, required: true },
      { name: 'sobre', description: 'Detalhes (ex: tier a+, experiência)', type: 3, required: true }
    ]
  },
  // 6. Sistema de Recomendações (Reccos)
  {
    name: 'recco',
    description: 'Recomendações e sistema de reputação de jogadores',
    options: [
      {
        name: 'enviar',
        description: 'Escreve uma recomendação/avaliação sobre o comportamento e habilidade de um jogador',
        type: 1,
        options: [
          { name: 'jogador', description: 'O jogador a ser avaliado', type: 6, required: true },
          { name: 'estrelas', description: 'Classificação de estrelas (1 a 5)', type: 4, required: true, min_value: 1, max_value: 5 },
          { name: 'feedback', description: 'Comentários sobre a postura e jogo do atleta', type: 3, required: true }
        ]
      },
      {
        name: 'listar',
        description: 'Lista todas as recomendações de um jogador específico',
        type: 1,
        options: [
          { name: 'jogador', description: 'Jogador para buscar reccos', type: 6, required: true }
        ]
      }
    ]
  },
  // 7. Moderação & Administração Completa
  {
    name: 'moderacao',
    description: 'Comandos administrativos de moderação (Dyno/Loritta Style)',
    options: [
      {
        name: 'warn',
        description: 'Aplica um aviso/advertência formal a um membro',
        type: 1,
        options: [
          { name: 'usuario', description: 'Membro que receberá a advertência', type: 6, required: true },
          { name: 'motivo', description: 'Motivo detalhado do aviso', type: 3, required: true }
        ]
      },
      {
        name: 'warns',
        description: 'Lista as advertências de um usuário específico',
        type: 1,
        options: [
          { name: 'usuario', description: 'Membro para consultar os warns', type: 6, required: true }
        ]
      },
      {
        name: 'warn_limpar',
        description: 'Limpa as advertências de um membro',
        type: 1,
        options: [
          { name: 'usuario', description: 'Membro para limpar warns', type: 6, required: true },
          { name: 'warn_id', description: 'ID específico do aviso ou digite "todos"', type: 3, required: true }
        ]
      },
      {
        name: 'ban',
        description: 'Bane permanentemente um membro do servidor',
        type: 1,
        options: [
          { name: 'usuario', description: 'Membro a ser banido', type: 6, required: true },
          { name: 'motivo', description: 'Motivo do banimento', type: 3, required: true },
          { name: 'apagar_dias', description: 'Número de dias de mensagens para apagar (0-7)', type: 4, required: false }
        ]
      },
      {
        name: 'kick',
        description: 'Expulsa um membro do servidor',
        type: 1,
        options: [
          { name: 'usuario', description: 'Membro a ser expulso', type: 6, required: true },
          { name: 'motivo', description: 'Motivo da expulsão', type: 3, required: true }
        ]
      },
      {
        name: 'mute',
        description: 'Aplica um silenciamento (Timeout) temporário a um membro',
        type: 1,
        options: [
          { name: 'usuario', description: 'Membro a ser silenciado', type: 6, required: true },
          { name: 'duracao', description: 'Duração (ex: 10m, 1h, 1d)', type: 3, required: true },
          { name: 'motivo', description: 'Motivo do silenciamento', type: 3, required: true }
        ]
      },
      {
        name: 'unmute',
        description: 'Remove o silenciamento (Timeout) de um membro',
        type: 1,
        options: [
          { name: 'usuario', description: 'Membro a ser desmutado', type: 6, required: true }
        ]
      },
      {
        name: 'purge',
        description: 'Limpa mensagens em massa no canal atual com opções avançadas',
        type: 1,
        options: [
          { name: 'quantidade', description: 'Número de mensagens para apagar (1-100)', type: 4, required: true, min_value: 1, max_value: 100 },
          { 
            name: 'filtro', 
            description: 'Tipo de filtro para remoção de mensagens', 
            type: 3, 
            choices: [
              { name: 'Tudo (Sem filtro)', value: 'todos' },
              { name: 'Apenas Bots', value: 'bots' },
              { name: 'Apenas com Imagens/Anexos', value: 'imagens' },
              { name: 'Apenas com Embeds', value: 'embeds' }
            ]
          }
        ]
      },
      {
        name: 'lockdown',
        description: 'Bloqueia ou desbloqueia o envio de mensagens de um canal para membros padrão',
        type: 1,
        options: [
          { name: 'canal', description: 'Canal a ser alterado', type: 7, channel_types: [0], required: true },
          { name: 'bloquear', description: 'Se deve bloquear (true) ou desbloquear (false)', type: 5, required: true }
        ]
      },
      {
        name: 'slowmode',
        description: 'Altera o modo lento (intervalo de mensagens) de um canal',
        type: 1,
        options: [
          { name: 'canal', description: 'Canal a ser alterado', type: 7, channel_types: [0], required: true },
          { name: 'segundos', description: 'Segundos de intervalo (0 para desativar)', type: 4, required: true }
        ]
      }
    ]
  },
  // 8. Sistema de Tickets
  {
    name: 'ticket',
    description: '🎫 Envia o painel de ticket no canal (Apenas Staff Autorizada)',
    options: [
      { name: 'canal', description: 'Canal onde o painel será enviado (padrão: canal atual)', type: 7, required: false, channel_types: [0] }
    ]
  },
  // 9. Painel e Ajustes de Segurança Avançada
  {
    name: 'security',
    description: 'Painel e controles de segurança avançada do servidor',
    options: [
      {
        name: 'painel',
        description: 'Exibe o status e configurações de segurança ativos do bot',
        type: 1
      },
      {
        name: 'antispam',
        description: 'Ativa ou desativa a proteção automática contra spam',
        type: 1,
        options: [
          { name: 'ativado', description: 'Status do anti-spam', type: 5, required: true }
        ]
      },
      {
        name: 'antiraid',
        description: 'Ativa ou desativa a barreira de segurança contra novos usuários (Lockdown)',
        type: 1,
        options: [
          { name: 'ativado', description: 'Status do anti-raid', type: 5, required: true }
        ]
      },
      {
        name: 'limites',
        description: 'Ajusta limites de gatilho do anti-spam',
        type: 1,
        options: [
          { name: 'mensagens', description: 'Quantidade limite de mensagens (ex: 5)', type: 4, required: true },
          { name: 'tempo_ms', description: 'Janela de tempo em milissegundos (ex: 5000)', type: 4, required: true }
        ]
      }
    ]
  }];

// ==========================================
// 8. SISTEMA DE AUTORIZAÇÕES / ROLES CHECKS
// ==========================================

function isUserAdmin(member) {
  return member.permissions.has(PermissionFlagsBits.Administrator);
}

function isUserManager(member) {
  if (isUserAdmin(member)) return true;
  const config = db.getGuildConfig(member.guild.id);
  if (!config.managerRoleId) return false;
  return member.roles.cache.has(config.managerRoleId);
}

function isUserScrimAdmin(member) {
  if (isUserAdmin(member) || isUserManager(member)) return true;
  const config = db.getGuildConfig(member.guild.id);
  if (!config.scrimAdminRoleId) return false;
  return member.roles.cache.has(config.scrimAdminRoleId);
}

function isUserAuthorized(member) {
  if (isUserAdmin(member)) return true;
  const config = db.getGuildConfig(member.guild.id);
  const ids = config.authorizedRoleIds || [];
  if (ids.length === 0) return false;
  return ids.some(roleId => member.roles.cache.has(roleId));
}

function isSupportStaff(member) {
  if (isUserAdmin(member)) return true;
  const config = db.getGuildConfig(member.guild.id);
  const supportIds = config.supportRoleIds || [];
  if (supportIds.length === 0) return false;
  return supportIds.some(roleId => member.roles.cache.has(roleId));
}

function isAuthorizedTeamRole(guildId, roleId) {
  const config = db.getGuildConfig(guildId);
  const ids = config.authorizedTeamRoleIds || [];
  return ids.includes(roleId);
}

/**
 * Restringe quem VÊ e usa /config, /security e /moderacao no servidor (cargos em authorizedRoleIds).
 * Admins do Discord continuam com acesso total pelo próprio Discord.
 */
async function syncRestrictedCommandPermissions(guild) {
  try {
    const token = getDiscordToken();
    if (!token) {
      console.warn(`⚠️ Token não configurado. Pulando sincronização de permissões para: ${guild.name}`);
      return;
    }

    const config = db.getGuildConfig(guild.id);
    const roleIds = [...new Set(config.authorizedRoleIds || [])];

    if (!guild.roles.cache.has(guild.id)) {
      await guild.roles.fetch().catch(() => {});
    }

    const permissions = [
      {
        id: guild.roles.everyone.id,
        type: ApplicationCommandPermissionType.Role,
        permission: false
      },
      ...roleIds.map(id => ({
        id,
        type: ApplicationCommandPermissionType.Role,
        permission: true
      }))
    ];

    const rest = new REST({ version: '10' }).setToken(token);
    const appCommands = await rest.get(Routes.applicationGuildCommands(client.user.id, guild.id));

    for (const commandName of BOT_CONFIG.RESTRICTED_COMMANDS) {
      const cmd = appCommands.find(c => c.name === commandName);
      if (!cmd) continue;

      await rest.put(Routes.applicationCommandPermissions(client.user.id, guild.id, cmd.id), {
        body: { permissions }
      });
    }

    console.log(`🔐 Permissões de comandos (${BOT_CONFIG.RESTRICTED_COMMANDS.join(', ')}) atualizadas em: ${guild.name}`);
  } catch (err) {
    console.error("Erro ao sincronizar permissões de comandos:", err.message);
    if (err.code === 50001 || err.status === 403) {
      console.error('   → Reconvide o bot com o scope applications.commands.permissions.update');
    }
  }
}

async function syncAllGuildsCommandPermissions() {
  for (const guild of client.guilds.cache.values()) {
    await syncRestrictedCommandPermissions(guild);
  }
}

// ==========================================
// 9. HELPER DE EMBED DE SCRIMS
// ==========================================

function buildCSFScrimEmbed(scrim) {
  let statusText = '🟢 **INSCRIÇÕES ABERTAS**';
  let color = CSFColors.SUCCESS;

  if (scrim.status === 'finished') {
    statusText = '🏁 **FINALIZADA**';
    color = CSFColors.GOLD;
  } else if (scrim.status === 'cancelled') {
    statusText = '❌ **CANCELADA**';
    color = CSFColors.DANGER;
  } else if (scrim.registeredTeams.length >= scrim.maxSlots) {
    statusText = '🔒 **SLOTS CHEIOS**';
    color = CSFColors.INFO;
  }

  let description = `🏆 **Scrim de Elite:** ${scrim.title}\n` +
                    `📅 **Horário Previsto:** ${scrim.time}\n` +
                    `🏁 **Status:** ${statusText}\n\n` +
                    `👥 **Vagas Preenchidas:** \`${scrim.registeredTeams.length}/${scrim.maxSlots}\`\n\n` +
                    `**Times Inscritos:**\n`;

  if (scrim.registeredTeams.length === 0) {
    description += "*Nenhum time registrado até o momento.*";
  } else {
    scrim.registeredTeams.forEach((t, idx) => {
      description += `**${idx + 1}.** \`${t.name}\` (Líder: <@${t.leaderId}>)\n`;
    });
  }

  if (scrim.status === 'finished') {
    description += `\n🏆 **Vencedor:** **${scrim.winner}**\n📊 **Placar Final:** \`${scrim.score}\``;
  }

  return new EmbedBuilder()
    .setTitle(`⚽ Treino Coletivo CSF - ID: \`${scrim.id}\``)
    .setDescription(description)
    .setColor(color)
    .setTimestamp(new Date(scrim.date))
    .setFooter({ text: 'CSF Scrim Series' });
}

// ==========================================
// 10. FUNÇÕES COMPLEMENTARES DE FREE AGENTS
// ==========================================

async function sendFreeAgentMural(channel) {
  const players = Object.values(db.data.free_agents);
  if (players.length === 0) return false;

  // Limpa mensagens antigas do mural (apenas as que são exclusivas do bot)
  const messages = await channel.messages.fetch({ limit: 20 });
  const botMessages = messages.filter(msg => msg.author.id === client.user.id);
  if (botMessages.size) {
    await channel.bulkDelete(botMessages).catch(err => console.error("Erro ao limpar mural:", err));
  }

  for (const p of players) {
    const userObj = await client.users.fetch(p.userId).catch(() => null);
    if (!userObj) continue;

    const pEmbed = buildFreeAgentEmbed(channel.guild, userObj, p);
    await channel.send({ embeds: [pEmbed] }).catch(() => {});
  }
  return true;
}

function updateFreeAgentMural(guild) {
  const config = db.getGuildConfig(guild.id);
  if (!config.freeagentsChannelId) return;

  const channel = guild.channels.cache.get(config.freeagentsChannelId);
  if (channel && channel.isTextBased()) {
    sendFreeAgentMural(channel).catch(err => console.log("Erro ao atualizar mural FA:", err));
  }
}

// ==========================================
// 11. ROUTER DE INTERAÇÕES E SISTEMAS
// ==========================================

client.on('interactionCreate', async interaction => {
  // ------------------------------------------
  // A. INTERAÇÕES DE COMANDOS SLASH
  // ------------------------------------------
  if (interaction.isChatInputCommand()) {
    const { commandName, options, guild, member, user } = interaction;
    if (!guild) return interaction.reply({ content: "Comandos só podem ser usados dentro de servidores.", ephemeral: true });

    // Cooldown Global anti-abuso de comandos
    const now = Date.now();
    const cooldownAmount = BOT_CONFIG.COMMAND_COOLDOWN_MS;
    if (client.cooldowns.has(user.id)) {
      const expirationTime = client.cooldowns.get(user.id) + cooldownAmount;
      if (now < expirationTime) {
        return interaction.reply({ content: "⚠️ Por favor, aguarde um momento antes de usar outro comando.", ephemeral: true });
      }
    }
    client.cooldowns.set(user.id, now);

    try {
      // 1. SISTEMA DE CONFIGURAÇÃO DENTRO DE INDEX
      if (commandName === 'config') {
        if (!isUserAuthorized(member)) {
          return interaction.reply({ content: "❌ Apenas cargos autorizados podem usar configurações do bot.", ephemeral: true });
        }

        const subGroup = options.getSubcommandGroup(false);
        const sub = options.getSubcommand();

        if (!subGroup && sub === 'status') {
          const config = db.getGuildConfig(guild.id);
          const teamList = (config.authorizedTeamRoleIds || []).map(id => `<@&${id}>`).join('\n') || '❌ *Nenhum time cadastrado*';
          const supportList = (config.supportRoleIds || []).map(id => `<@&${id}>`).join('\n') || '❌ *Nenhum cargo de suporte*';
          const embed = buildCSFEmbed(
            "Configurações Atuais - CSF",
            `Abaixo estão os cargos e canais oficiais registrados no banco de dados para esta liga:\n\n` +
            `**Cargos Oficiais:**\n` +
            `• 💼 Manager: ${config.managerRoleId ? `<@&${config.managerRoleId}>` : '❌ *Não Configurado*'}\n` +
            `• ⚽ Scrim Admin: ${config.scrimAdminRoleId ? `<@&${config.scrimAdminRoleId}>` : '❌ *Não Configurado*'}\n` +
            `• 🔐 Autorizado (config/security): ${(config.authorizedRoleIds || []).map(id => `<@&${id}>`).join(' ') || '❌ *Não Configurado*'}\n` +
            `• 🛡️ Suporte (tickets): ${supportList}\n\n` +
            `**Times Autorizados (contratos):**\n${teamList}\n\n` +
            `**Canais do Sistema:**\n` +
            `• 📋 Logs Gerais: ${config.logsChannelId ? `<#${config.logsChannelId}>` : '❌ *Não Configurado*'}\n` +
            `• 🚫 Logs de Ban: ${config.logsBanChannelId ? `<#${config.logsBanChannelId}>` : '❌ *Não Configurado*'}\n` +
            `• ⚠️ Logs de Warn: ${config.logsWarnChannelId ? `<#${config.logsWarnChannelId}>` : '❌ *Não Configurado*'}\n` +
            `• 👢 Logs de Kick: ${config.logsKickChannelId ? `<#${config.logsKickChannelId}>` : '❌ *Não Configurado*'}\n` +
            `• 🔇 Logs de Mute: ${config.logsMuteChannelId ? `<#${config.logsMuteChannelId}>` : '❌ *Não Configurado*'}\n` +
            `• ⚽ Canal Scrims: ${config.scrimsChannelId ? `<#${config.scrimsChannelId}>` : '❌ *Não Configurado*'}\n` +
            `• 🤝 Transferências: ${config.transfersChannelId ? `<#${config.transfersChannelId}>` : '❌ *Não Configurado*'}\n` +
            `• 📣 Free Agents Mural: ${config.freeagentsChannelId ? `<#${config.freeagentsChannelId}>` : '❌ *Não Configurado*'}\n` +
            `• 📝 Scouting: ${config.scoutingChannelId ? `<#${config.scoutingChannelId}>` : '❌ *Não Configurado*'}\n` +
            `• 🎫 Categoria Tickets: ${config.ticketsCategoryId ? `<#${config.ticketsCategoryId}>` : '❌ *Não Configurado*'}\n` +
            `• 📊 Logs Avaliações Tickets: ${config.ticketsLogsChannelId ? `<#${config.ticketsLogsChannelId}>` : '❌ *Não Configurado*'}`,
            CSFColors.PRIMARY,
            '⚙️',
            guild
          );
          return interaction.reply({ embeds: [embed], ephemeral: true });
        }

        if (!subGroup && sub === 'cargos') {
          const manager = options.getRole('manager');
          const scrimAdmin = options.getRole('scrim_admin');
          const autorizado = options.getRole('autorizado');
          const config = db.getGuildConfig(guild.id);
          const authorizedIds = [...(config.authorizedRoleIds || [])];
          if (!authorizedIds.includes(autorizado.id)) authorizedIds.push(autorizado.id);

          db.saveGuildConfig(guild.id, {
            managerRoleId: manager.id,
            scrimAdminRoleId: scrimAdmin.id,
            authorizedRoleIds: authorizedIds
          });

          await syncRestrictedCommandPermissions(guild);

          return interaction.reply({
            embeds: [buildCSFEmbed("Cargos Atualizados", `Cargos configurados com sucesso!\n💼 **Manager:** ${manager}\n⚽ **Scrim Admin:** ${scrimAdmin}\n🔐 **Autorizado:** ${autorizado}\n\n*Quem pode ver /config, /security e /moderacao foi atualizado.*`, CSFColors.SUCCESS, '⚙️', guild)],
            ephemeral: true
          });
        }

        if (!subGroup && sub === 'time-adicionar') {
          const cargo = options.getRole('cargo');
          const config = db.getGuildConfig(guild.id);
          const teamIds = [...(config.authorizedTeamRoleIds || [])];
          if (teamIds.includes(cargo.id)) {
            return interaction.reply({ content: `ℹ️ O cargo ${cargo} já está na lista de times autorizados.`, ephemeral: true });
          }
          teamIds.push(cargo.id);
          db.saveGuildConfig(guild.id, { authorizedTeamRoleIds: teamIds });
          return interaction.reply({
            embeds: [buildCSFEmbed("Time Autorizado", `O cargo ${cargo} foi adicionado à lista de times permitidos em contratos.`, CSFColors.SUCCESS, '⚽', guild)],
            ephemeral: true
          });
        }

        if (!subGroup && sub === 'time-remover') {
          const cargo = options.getRole('cargo');
          const config = db.getGuildConfig(guild.id);
          const teamIds = (config.authorizedTeamRoleIds || []).filter(id => id !== cargo.id);
          db.saveGuildConfig(guild.id, { authorizedTeamRoleIds: teamIds });
          return interaction.reply({
            embeds: [buildCSFEmbed("Time Removido", `O cargo ${cargo} foi removido da lista de times autorizados.`, CSFColors.INFO, '⚽', guild)],
            ephemeral: true
          });
        }

        if (!subGroup && sub === 'canais') {
          const logs = options.getChannel('logs');
          const logsBan = options.getChannel('logs_ban');
          const logsWarn = options.getChannel('logs_warn');
          const logsKick = options.getChannel('logs_kick');
          const logsMute = options.getChannel('logs_mute');
          const contracts = options.getChannel('contracts');
          const transfers = options.getChannel('transferencias');
          const scrims = options.getChannel('scrims');
          const freeagents = options.getChannel('freeagents');
          const scouting = options.getChannel('scouting');
          const ticketsCategoria = options.getChannel('tickets_categoria');
          const ticketsLogs = options.getChannel('tickets_logs');

          const update = {};
          if (logs) update.logsChannelId = logs.id;
          if (logsBan) update.logsBanChannelId = logsBan.id;
          if (logsWarn) update.logsWarnChannelId = logsWarn.id;
          if (logsKick) update.logsKickChannelId = logsKick.id;
          if (logsMute) update.logsMuteChannelId = logsMute.id;
          if (contracts) update.contractsChannelId = contracts.id;
          if (transfers) update.transfersChannelId = transfers.id;
          if (scrims) update.scrimsChannelId = scrims.id;
          if (freeagents) update.freeagentsChannelId = freeagents.id;
          if (scouting) update.scoutingChannelId = scouting.id;
          if (ticketsCategoria) update.ticketsCategoryId = ticketsCategoria.id;
          if (ticketsLogs) update.ticketsLogsChannelId = ticketsLogs.id;

          db.saveGuildConfig(guild.id, update);
          return interaction.reply({
            embeds: [buildCSFEmbed("Canais Atualizados", "Canais de sistemas da liga salvos com sucesso!", CSFColors.SUCCESS, '⚙️', guild)],
            ephemeral: true
          });
        }

        // Subcomando grupo "suporte"
        if (subGroup === 'suporte') {
          const config = db.getGuildConfig(guild.id);
          let supportIds = [...(config.supportRoleIds || [])];

          if (sub === 'adicionar') {
            const cargo = options.getRole('cargo');
            if (!supportIds.includes(cargo.id)) supportIds.push(cargo.id);
            db.saveGuildConfig(guild.id, { supportRoleIds: supportIds });
            return interaction.reply({ embeds: [buildCSFEmbed("Cargo de Suporte Adicionado", `O cargo ${cargo} agora pode atender tickets.`, CSFColors.SUCCESS, '🛡️', guild)], ephemeral: true });
          }
          else if (sub === 'remover') {
            const cargo = options.getRole('cargo');
            supportIds = supportIds.filter(id => id !== cargo.id);
            db.saveGuildConfig(guild.id, { supportRoleIds: supportIds });
            return interaction.reply({ embeds: [buildCSFEmbed("Cargo de Suporte Removido", `O cargo ${cargo} não tem mais permissão para atender tickets.`, CSFColors.INFO, '🛡️', guild)], ephemeral: true });
          }
          else if (sub === 'listar') {
            const lista = supportIds.map(id => `<@&${id}>`).join('\n') || '❌ Nenhum cargo de suporte configurado.';
            return interaction.reply({ embeds: [buildCSFEmbed("Cargos de Suporte", `**Cargos que podem atender tickets:**\n${lista}`, CSFColors.PRIMARY, '🛡️', guild)], ephemeral: true });
          }
        }
      }

      // 2. SISTEMA DE CONTRATOS
      if (commandName === 'contract') {
        if (!isUserManager(member)) {
          return interaction.reply({ content: "❌ Apenas managers oficiais da liga CSF podem propor contratos.", ephemeral: true });
        }

        const targetUser = options.getUser('jogador');
        const targetMember = await guild.members.fetch(targetUser.id).catch(() => null);
        if (!targetMember) return interaction.reply({ content: "❌ Jogador não encontrado no servidor.", ephemeral: true });

        const teamRole = options.getRole('team');
        const position = options.getString('position');
        const playerRoleName = options.getString('role');

        if (!isAuthorizedTeamRole(guild.id, teamRole.id)) {
          return interaction.reply({
            content: "❌ Este cargo de time não está na lista autorizada. Use `/config time-adicionar` para cadastrar times válidos.",
            ephemeral: true
          });
        }

        if (targetUser.bot) return interaction.reply({ content: "❌ Você não pode propor contrato para robôs.", ephemeral: true });

        const contractId = `C_${Date.now().toString().slice(-6)}`;

        db.data.contracts[contractId] = {
          id: contractId,
          guildId: guild.id,
          managerId: user.id,
          playerId: targetUser.id,
          position: position,
          teamRoleId: teamRole.id,
          team: teamRole.name,
          playerRoleName: playerRoleName,
          status: 'pending',
          date: new Date().toISOString()
        };
        db.save();

        const embed = buildContractProposalEmbed({
          guild,
          signeeUser: targetUser,
          signeeMember: targetMember,
          contractorUser: user,
          contract: db.data.contracts[contractId]
        });

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId(`contract_accept_${contractId}`).setLabel('Accept').setStyle(ButtonStyle.Success),
          new ButtonBuilder().setCustomId(`contract_decline_${contractId}`).setLabel('Reject').setStyle(ButtonStyle.Danger)
        );

        const config = db.getGuildConfig(guild.id);
        const channel = config.contractsChannelId ? guild.channels.cache.get(config.contractsChannelId) : interaction.channel;

        if (channel) {
          await channel.send({
            content: `${targetUser} um contrato foi proposto por ${user}.`,
            embeds: [embed],
            components: [row]
          });
          return interaction.reply({ content: `✅ Proposta enviada no canal ${channel}! ID: \`${contractId}\``, ephemeral: true });
        }
        return interaction.reply({ content: "❌ Canal de envio não configurado ou inacessível.", ephemeral: true });
      }

      // 3. SISTEMA DE FREE AGENTS
      if (commandName === 'freeagent') {
        const posicao = options.getString('posicao');
        const plataforma = options.getString('plataforma');
        const experiencia = options.getString('experiencia');

        db.data.free_agents[user.id] = {
          userId: user.id,
          username: user.username,
          tag: user.tag,
          position: posicao,
          platform: plataforma,
          experience: experiencia,
          date: new Date().toISOString()
        };
        db.save();

        const faData = db.data.free_agents[user.id];
        const embed = buildFreeAgentEmbed(guild, user, faData);

        updateFreeAgentMural(guild);
        return interaction.reply({
          content: '✅ Você foi registrado no mural de Free Agents.',
          embeds: [embed],
          ephemeral: true
        });
      }

      // 4. SISTEMA DE SCRIMS
      if (commandName === 'scrim') {
        const sub = options.getSubcommand();

        if (sub === 'criar') {
          if (!isUserScrimAdmin(member)) {
            return interaction.reply({ content: "❌ Apenas organizadores de scrim autorizados podem usar este comando.", ephemeral: true });
          }

          const titulo = options.getString('titulo');
          const slots = options.getInteger('slots');
          const horario = options.getString('horario');

          const scrimId = `S_${Date.now().toString().slice(-6)}`;

          db.data.scrims[scrimId] = {
            id: scrimId,
            guildId: guild.id,
            title: titulo,
            maxSlots: slots,
            registeredTeams: [],
            time: horario,
            status: 'open',
            date: new Date().toISOString()
          };
          db.save();

          const embed = buildCSFScrimEmbed(db.data.scrims[scrimId]);
          const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`scrim_join_${scrimId}`).setLabel('⚽ Registrar Time').setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId(`scrim_leave_${scrimId}`).setLabel('❌ Sair da Scrim').setStyle(ButtonStyle.Secondary)
          );

          const config = db.getGuildConfig(guild.id);
          const scrimsChannel = config.scrimsChannelId ? guild.channels.cache.get(config.scrimsChannelId) : interaction.channel;

          if (scrimsChannel) {
            const msg = await scrimsChannel.send({ embeds: [embed], components: [row] });
            db.data.scrims[scrimId].messageId = msg.id;
            db.data.scrims[scrimId].channelId = scrimsChannel.id;
            db.save();

            return interaction.reply({ content: `✅ Scrim criada com sucesso no canal ${scrimsChannel}! ID: \`${scrimId}\``, ephemeral: true });
          } else {
            return interaction.reply({ content: "❌ Canal de scrims não configurado ou inacessível.", ephemeral: true });
          }
        }
      }

      // 5. SCOUTING
      if (commandName === 'scouting') {
        if (!isUserManager(member)) {
          return interaction.reply({ content: "❌ Apenas managers podem publicar recrutamentos.", ephemeral: true });
        }

        const teamRole = options.getRole('time');
        const posicao = options.getString('posicao');
        const sobre = options.getString('sobre');

        if (!isAuthorizedTeamRole(guild.id, teamRole.id)) {
          return interaction.reply({
            content: "❌ Este cargo de time não está autorizado. Use `/config time-adicionar` para cadastrar.",
            ephemeral: true
          });
        }

        const scoutingId = `SC_${Date.now().toString().slice(-6)}`;
        db.data.scouting[scoutingId] = {
          id: scoutingId,
          guildId: guild.id,
          managerId: user.id,
          teamRoleId: teamRole.id,
          team: teamRole.name,
          position: posicao,
          about: sobre,
          date: new Date().toISOString()
        };
        db.save();

        const embed = buildScoutingEmbed(guild, user, teamRole, posicao, sobre);
        const config = db.getGuildConfig(guild.id);
        const scoutingChannel = config.scoutingChannelId ? guild.channels.cache.get(config.scoutingChannelId) : interaction.channel;

        if (scoutingChannel) {
          await scoutingChannel.send({ embeds: [embed] });
          return interaction.reply({ content: `✅ Recrutamento publicado em ${scoutingChannel}!`, ephemeral: true });
        }
        return interaction.reply({ content: "❌ Canal de scouting não configurado.", ephemeral: true });
      }

      // 6. SISTEMA DE RECOMENDAÇÕES (RECCOS)
      if (commandName === 'recco') {
        const sub = options.getSubcommand();

        if (sub === 'enviar') {
          const targetUser = options.getUser('jogador');
          const estrelas = options.getInteger('estrelas');
          const feedback = options.getString('feedback');

          if (targetUser.id === user.id) {
            return interaction.reply({ content: "❌ Você não pode recomendar a si mesmo.", ephemeral: true });
          }

          if (!db.data.reccos[targetUser.id]) {
            db.data.reccos[targetUser.id] = [];
          }

          db.data.reccos[targetUser.id].push({
            authorId: user.id,
            authorTag: user.tag,
            rating: estrelas,
            feedback: feedback,
            date: new Date().toISOString()
          });
          db.save();

          const starsStr = '⭐'.repeat(estrelas);
          const embed = buildCSFEmbed(
            "Recomendação de Atleta Registrada! 👍",
            `O jogador ${targetUser} recebeu uma nova recomendação da comunidade!\n\n` +
            `👤 **Enviada por:** ${user}\n` +
            `⭐ **Avaliação:** ${starsStr} (\`${estrelas}/5\` Estrelas)\n` +
            `💬 **Feedback:** ${feedback}`,
            CSFColors.SUCCESS,
            '🤝',
            guild
          );

          return interaction.reply({ embeds: [embed] });
        }

        if (sub === 'listar') {
          const targetUser = options.getUser('jogador');
          const reccos = db.data.reccos[targetUser.id] || [];

          if (reccos.length === 0) {
            return interaction.reply({ content: `📋 O jogador ${targetUser} ainda não possui nenhuma recomendação registrada na liga.`, ephemeral: true });
          }

          const avg = reccos.reduce((acc, curr) => acc + curr.rating, 0) / reccos.length;
          const starsAvg = '⭐'.repeat(Math.round(avg));

          let description = `Histórico de reccos recebidos por ${targetUser}:\n\n` +
                             `🏆 **Reputação Geral:** ${starsAvg} (\`${avg.toFixed(1)}/5.0\` estrelas)\n\n` +
                             `**Recomendações Recentes:**\n`;

          reccos.slice(-10).reverse().forEach((r, idx) => {
            description += `\n• **${'⭐'.repeat(r.rating)}** - por \`${r.authorTag}\`\n` +
                           `💬 *"${r.feedback}"*\n` +
                           `*Data:* <t:${Math.floor(new Date(r.date).getTime() / 1000)}:d>\n`;
          });

          const embed = buildCSFEmbed(
            `Recomendações (Reccos) - ${targetUser.username}`,
            description,
            CSFColors.GOLD,
            '🤝',
            guild
          );

          return interaction.reply({ embeds: [embed] });
        }
      }

      // 7. MODERAÇÃO E ADMINISTRAÇÃO
      if (commandName === 'moderacao') {
        if (!isUserAuthorized(member)) {
          return interaction.reply({ content: "❌ Apenas cargos autorizados podem usar moderação do bot.", ephemeral: true });
        }

        const sub = options.getSubcommand();

        if (sub === 'warn') {
          const targetUser = options.getUser('usuario');
          const motivo = options.getString('motivo');

          const targetMember = await guild.members.fetch(targetUser.id).catch(() => null);
          if (!targetMember) return interaction.reply({ content: "❌ Membro não encontrado no servidor.", ephemeral: true });

          if (targetMember.roles.highest.position >= member.roles.highest.position && guild.ownerId !== user.id) {
            return interaction.reply({ content: "❌ Você não tem permissão para advertir este usuário devido à hierarquia de cargos.", ephemeral: true });
          }

          const userProfile = db.getUser(targetUser.id);
          const warnId = `W_${Date.now().toString().slice(-6)}`;

          const newWarn = {
            id: warnId,
            reason: motivo,
            moderatorId: user.id,
            moderatorTag: user.tag,
            date: new Date().toISOString()
          };

          userProfile.warns.push(newWarn);
          db.saveUser(targetUser.id, userProfile);

          const warnCount = userProfile.warns.length;
          let autoActionText = '';
          if (warnCount % 3 === 0) {
            await targetMember.timeout(24 * 60 * 60 * 1000, "Limite de Advertências Atingido (3 Warns)").catch(() => {});
            autoActionText = `\n⚠️ **PUNIÇÃO DE SEGURANÇA:** O usuário atingiu \`${warnCount}\` advertências e foi silenciado (timeout) por **24 horas** automaticamente.`;
          }

          await targetUser.send({
            embeds: [buildCSFEmbed(
              "Advertência Recebida - CSF Mod 🛡️",
              `Você foi advertido no servidor da **${BOT_CONFIG.LEAGUE_NAME}**.\n\n` +
              `📝 **Motivo:** ${motivo}\n` +
              `👤 **Mod Responsável:** ${user.tag}${autoActionText}`,
              CSFColors.DANGER,
              '🛡️',
              guild
            )]
          }).catch(() => {});

          logSystemEvent(guild, buildCSFEmbed(
            "Advertência",
            `${user} advertiu ${targetUser}.\n📝 **Motivo:** ${motivo}${autoActionText}`,
            CSFColors.DANGER,
            '🛡️',
            guild
          ), 'warn');

          return interaction.reply({
            content: `✅ Você advertiu ${targetUser}. Motivo: ${motivo}`,
            flags: MessageFlags.Ephemeral
          });
        }

        if (sub === 'warns') {
          const targetUser = options.getUser('usuario');
          const userProfile = db.getUser(targetUser.id);
          const warns = userProfile.warns || [];

          if (warns.length === 0) {
            return interaction.reply({ content: `📋 O usuário ${targetUser} não possui nenhuma advertência ativa no banco de dados.`, ephemeral: true });
          }

          let description = `Histórico de advertências de ${targetUser}:\n\n`;
          warns.forEach((w, idx) => {
            description += `**${idx + 1}. ID: \`${w.id}\`**\n` +
                           `📝 *Motivo:* ${w.reason}\n` +
                           `👤 *Mod:* \`${w.moderatorTag}\`\n` +
                           `*Data:* <t:${Math.floor(new Date(w.date).getTime() / 1000)}:F>\n\n`;
          });

          const embed = buildCSFEmbed(
            `Advertências de ${targetUser.username}`,
            description,
            CSFColors.DANGER,
            '🛡️',
            guild
          );

          return interaction.reply({ embeds: [embed] });
        }

        if (sub === 'warn_limpar') {
          const targetUser = options.getUser('usuario');
          const warnId = options.getString('warn_id');

          const userProfile = db.getUser(targetUser.id);
          let warns = userProfile.warns || [];

          if (warns.length === 0) {
            return interaction.reply({ content: "❌ O usuário não possui advertências para limpar.", ephemeral: true });
          }

          if (warnId.toLowerCase() === 'todos') {
            userProfile.warns = [];
            db.saveUser(targetUser.id, userProfile);
            return interaction.reply({ content: `✅ Todas as advertências de ${targetUser} foram apagadas com sucesso.` });
          }

          const initialLen = warns.length;
          warns = warns.filter(w => w.id !== warnId);
          userProfile.warns = warns;
          db.saveUser(targetUser.id, userProfile);

          if (warns.length === initialLen) {
            return interaction.reply({ content: `❌ Nenhuma advertência encontrada com o ID \`${warnId}\` para este usuário.`, ephemeral: true });
          }

          return interaction.reply({ content: `✅ Advertência \`${warnId}\` removida com sucesso de ${targetUser}.` });
        }

        if (sub === 'ban') {
          const targetUser = options.getUser('usuario');
          const motivo = options.getString('motivo');
          const days = options.getInteger('apagar_dias') || 0;

          const targetMember = await guild.members.fetch(targetUser.id).catch(() => null);
          if (targetMember) {
            if (targetMember.roles.highest.position >= member.roles.highest.position && guild.ownerId !== user.id) {
              return interaction.reply({ content: "❌ Hierarquia de cargos inválida: você não pode banir este usuário.", ephemeral: true });
            }
            if (!targetMember.bannable) {
              return interaction.reply({ content: "❌ Eu não consigo banir este usuário. Ele pode ter cargos mais altos que eu.", ephemeral: true });
            }
          }

          await targetUser.send({
            embeds: [buildCSFEmbed("Você foi banido", `Você foi banido do servidor **Classic Soccer Federation**.\n\n📝 **Motivo:** ${motivo}`, CSFColors.DANGER, '🔨', guild)]
          }).catch(() => {});

          await guild.members.ban(targetUser.id, { reason: `${motivo} (Por: ${user.tag})`, deleteMessageSeconds: days * 24 * 60 * 60 }).catch(err => {
            return interaction.reply({ content: `❌ Falha ao banir usuário: ${err.message}`, ephemeral: true });
          });

          const embed = buildCSFEmbed(
            "Membro Banido com Sucesso",
            `O usuário **${targetUser.tag}** (${targetUser.id}) foi banido permanentemente.\n\n` +
            `📝 **Motivo:** ${motivo}\n` +
            `👤 **Moderador Responsável:** ${user}`,
            CSFColors.DANGER,
            '🔨',
            guild
          );

          logSystemEvent(guild, embed, 'ban');
          return interaction.reply({ embeds: [embed], ephemeral: true });
        }

        if (sub === 'kick') {
          const targetUser = options.getUser('usuario');
          const motivo = options.getString('motivo');

          const targetMember = await guild.members.fetch(targetUser.id).catch(() => null);
          if (!targetMember) return interaction.reply({ content: "❌ Membro não encontrado para expulsão.", ephemeral: true });

          if (targetMember.roles.highest.position >= member.roles.highest.position && guild.ownerId !== user.id) {
            return interaction.reply({ content: "❌ Hierarquia inválida: você não pode expulsar este usuário.", ephemeral: true });
          }
          if (!targetMember.kickable) {
            return interaction.reply({ content: "❌ Eu não possuo permissões administrativas para expulsar este usuário.", ephemeral: true });
          }

          await targetUser.send({
            embeds: [buildCSFEmbed("Você foi expulso", `Você foi expulso do servidor **Classic Soccer Federation**.\n\n📝 **Motivo:** ${motivo}`, CSFColors.DANGER, '👢', guild)]
          }).catch(() => {});

          await targetMember.kick(`${motivo} (Por: ${user.tag})`).catch(err => {
            return interaction.reply({ content: `❌ Falha ao expulsar: ${err.message}`, ephemeral: true });
          });

          const embed = buildCSFEmbed(
            "Membro Expulso com Sucesso",
            `O usuário **${targetUser.tag}** (${targetUser.id}) foi expulso do servidor.\n\n` +
            `📝 **Motivo:** ${motivo}\n` +
            `👤 **Moderador Responsável:** ${user}`,
            CSFColors.DANGER,
            '👢',
            guild
          );

          logSystemEvent(guild, embed, 'kick');
          return interaction.reply({ embeds: [embed] });
        }

        if (sub === 'mute') {
          const targetUser = options.getUser('usuario');
          const durationStr = options.getString('duracao');
          const motivo = options.getString('motivo');

          const targetMember = await guild.members.fetch(targetUser.id).catch(() => null);
          if (!targetMember) return interaction.reply({ content: "❌ Membro não encontrado.", ephemeral: true });

          if (targetMember.roles.highest.position >= member.roles.highest.position && guild.ownerId !== user.id) {
            return interaction.reply({ content: "❌ Hierarquia inválida: você não pode silenciar este usuário.", ephemeral: true });
          }

          let ms = 0;
          const match = durationStr.match(/^(\d+)([mhd])$/);
          if (!match) {
            return interaction.reply({ content: "❌ Formato de duração inválido! Use por exemplo: \`10m\`, \`2h\`, \`1d\`.", ephemeral: true });
          }
          const val = parseInt(match[1]);
          const unit = match[2];
          if (unit === 'm') ms = val * 60 * 1000;
          else if (unit === 'h') ms = val * 60 * 60 * 1000;
          else if (unit === 'd') ms = val * 24 * 60 * 60 * 1000;

          if (ms > 28 * 24 * 60 * 60 * 1000) {
            return interaction.reply({ content: "❌ O silenciamento máximo oficial do Discord é de 28 dias.", ephemeral: true });
          }

          await targetMember.timeout(ms, `${motivo} (Por: ${user.tag})`).catch(err => {
            return interaction.reply({ content: `❌ Falha ao aplicar timeout: ${err.message}`, ephemeral: true });
          });

          await targetUser.send({
            embeds: [buildCSFEmbed("Silenciamento Aplicado", `Você foi silenciado na **CSF** por **${durationStr}**.\n\n📝 **Motivo:** ${motivo}`, CSFColors.DANGER, '🔇', guild)]
          }).catch(() => {});

          const embed = buildCSFEmbed(
            "Membro Silenciado (Timeout)",
            `O usuário ${targetUser} foi silenciado com sucesso.\n\n` +
            `⏳ **Duração:** ${durationStr}\n` +
            `📝 **Motivo:** ${motivo}\n` +
            `👤 **Moderador:** ${user}`,
            CSFColors.DANGER,
            '🔇',
            guild
          );

          logSystemEvent(guild, embed, 'mute');
          return interaction.reply({ embeds: [embed] });
        }

        if (sub === 'unmute') {
          const targetUser = options.getUser('usuario');
          const targetMember = await guild.members.fetch(targetUser.id).catch(() => null);
          if (!targetMember) return interaction.reply({ content: "❌ Membro não encontrado.", ephemeral: true });

          if (!targetMember.communicationDisabledUntilTimestamp) {
            return interaction.reply({ content: "❌ Este membro não está silenciado no momento.", ephemeral: true });
          }

          await targetMember.timeout(null, `Silenciamento removido por ${user.tag}`).catch(err => {
            return interaction.reply({ content: `❌ Falha ao desmutar: ${err.message}`, ephemeral: true });
          });

          const embed = buildCSFEmbed(
            "Silenciamento Removido",
            `O silenciamento do usuário ${targetUser} foi removido com sucesso.\n\n` +
            `👤 **Moderador:** ${user}`,
            CSFColors.SUCCESS,
            '🔊',
            guild
          );

          logSystemEvent(guild, embed, 'mute');
          return interaction.reply({ embeds: [embed] });
        }

        if (sub === 'purge') {
          const amount = options.getInteger('quantidade');
          const filtro = options.getString('filtro') || 'todos';

          await interaction.deferReply({ ephemeral: true });

          const messages = await interaction.channel.messages.fetch({ limit: amount });
          let filtered = messages;

          if (filtro === 'bots') {
            filtered = messages.filter(m => m.author.bot);
          } else if (filtro === 'imagens') {
            filtered = messages.filter(m => m.attachments.size > 0);
          } else if (filtro === 'embeds') {
            filtered = messages.filter(m => m.embeds.length > 0);
          }

          if (filtered.size === 0) {
            return interaction.editReply({ content: "❌ Nenhuma mensagem correspondeu ao filtro selecionado." });
          }

          await interaction.channel.bulkDelete(filtered, true).catch(err => {
            return interaction.editReply({ content: `❌ Erro ao apagar mensagens: ${err.message}` });
          });

          return interaction.editReply({ content: `🧹 Canal limpo! Foram apagadas \`${filtered.size}\` mensagens com filtro: \`${filtro}\`.` });
        }

        if (sub === 'lockdown') {
          const channel = options.getChannel('canal');
          const lock = options.getBoolean('bloquear');

          await interaction.deferReply({ ephemeral: true });

          try {
            await channel.permissionOverwrites.edit(guild.roles.everyone, {
              SendMessages: !lock
            });

            const embed = buildCSFEmbed(
              lock ? "🔒 Canal Bloqueado (Lockdown)" : "🔓 Canal Desbloqueado",
              lock 
                ? `Este canal foi bloqueado temporariamente pela administração do servidor. Apenas membros autorizados podem enviar mensagens.`
                : `Este canal foi desbloqueado! Os membros agora podem voltar a enviar mensagens normalmente.`,
              lock ? CSFColors.DANGER : CSFColors.SUCCESS,
              lock ? '🔒' : '🔓',
              guild
            );

            await channel.send({ embeds: [embed] });
            return interaction.editReply({ content: `✅ Permissões do canal ${channel} alteradas com sucesso (Bloqueado: \`${lock}\`).` });
          } catch (err) {
            console.error("Erro ao aplicar lockdown:", err);
            return interaction.editReply({ content: `❌ Erro ao modificar canal: ${err.message}` });
          }
        }

        if (sub === 'slowmode') {
          const channel = options.getChannel('canal');
          const seconds = options.getInteger('segundos');

          await channel.setRateLimitPerUser(seconds).catch(err => {
            return interaction.reply({ content: `❌ Falha ao aplicar modo lento: ${err.message}`, ephemeral: true });
          });

          return interaction.reply({
            content: seconds === 0 
              ? `✅ Modo lento desativado com sucesso para o canal ${channel}.` 
              : `✅ Modo lento configurado para \`${seconds}\` segundos de intervalo no canal ${channel}.`,
            ephemeral: true
          });
        }
      }

      // 8. SISTEMA DE TICKETS (comando /ticket)
      if (commandName === 'ticket') {
        if (!isSupportStaff(member)) {
          return interaction.reply({ content: "❌ Apenas staff de suporte pode enviar o painel de tickets.", ephemeral: true });
        }

        const canal = options.getChannel('canal') || interaction.channel;
        const embed = buildTicketPanelEmbed(guild);
        
        const selectRow = new ActionRowBuilder()
          .addComponents(
            new StringSelectMenuBuilder()
              .setCustomId('ticket_select')
              .setPlaceholder('Selecione uma opção')
              .addOptions(Object.entries(TICKET_CATEGORIES).map(([key, cat]) => ({
                label: cat.label,
                description: cat.description,
                emoji: cat.emoji,
                value: key
              })))
          );
        
        await canal.send({ embeds: [embed], components: [selectRow] });
        return interaction.reply({ content: `✅ Painel de tickets enviado em ${canal.toString()}!`, ephemeral: true });
      }

      // 9. CONTROLES DE SEGURANÇA AVANÇADA
      if (commandName === 'security') {
        if (!isUserAuthorized(member)) {
          return interaction.reply({ content: "❌ Apenas cargos autorizados podem usar os controles de segurança.", ephemeral: true });
        }

        const sub = options.getSubcommand();
        const config = db.getGuildConfig(guild.id);

        if (sub === 'painel') {
          const embed = buildCSFEmbed(
            "Painel de Segurança Avançada - CSF Shield 🛡️",
            `Status atual do escudo de segurança contra abusos e ataques no servidor:\n\n` +
            `• **Anti-Spam Automático:** ${config.antiSpam ? '🟢 **ATIVADO**' : '🔴 *DESATIVADO*'}\n` +
            `  └ *Limite:* \`${config.spamLimit || 5} mensagens\` por \`${(config.spamWindowMs || 5000) / 1000} segundos\`\n` +
            `• **Anti-Raid / Lockdown de Entrada:** ${config.antiRaid ? '🔴 **LOCKDOWN ATIVO** (Ninguém consegue entrar)' : '🟢 *NORMAL* (Aberto)'}\n\n` +
            `*Altere as configurações usando os subcomandos oficiais do bot.*`,
            config.antiRaid ? CSFColors.DANGER : CSFColors.PRIMARY,
            '🛡️',
            guild
          );
          return interaction.reply({ embeds: [embed], ephemeral: true });
        }

        if (sub === 'antispam') {
          const val = options.getBoolean('ativado');
          db.saveGuildConfig(guild.id, { antiSpam: val });
          return interaction.reply({
            content: `🛡️ Proteção Anti-Spam alterada para: **${val ? 'ATIVADA 🟢' : 'DESATIVADA 🔴'}**`,
            ephemeral: true
          });
        }

        if (sub === 'antiraid') {
          const val = options.getBoolean('ativado');
          db.saveGuildConfig(guild.id, { antiRaid: val });
          return interaction.reply({
            content: val 
              ? `🚨 **ALERTA MÁXIMO:** Anti-Raid / Lockdown ativado com sucesso! Novas entradas de membros serão barradas automaticamente.`
              : `🛡️ Sistema de segurança de entrada retornado ao modo: **ABERTO/NORMAL 🟢**`,
            ephemeral: true
          });
        }

        if (sub === 'limites') {
          const msgLimit = options.getInteger('mensagens');
          const windowMs = options.getInteger('tempo_ms');

          db.saveGuildConfig(guild.id, {
            spamLimit: msgLimit,
            spamWindowMs: windowMs
          });

          return interaction.reply({
            content: `✅ Limites de Anti-Spam ajustados para: \`${msgLimit}\` mensagens a cada \`${windowMs / 1000}\` segundos.`,
            ephemeral: true
          });
        }
      }
    } catch (error) {
      console.error("Erro ao executar comando slash:", error);
      return interaction.reply({ content: "❌ Ocorreu um erro interno ao processar este comando.", ephemeral: true }).catch(() => {});
    }
  }

  // ------------------------------------------
  // B. INTERAÇÕES DE BOTÕES DE COMPONENTES
  // ------------------------------------------
  if (interaction.isButton()) {
    const { customId, guild, member, user, channel } = interaction;
    if (!guild) return;

    try {
      // 1. ACEITAR CONTRATO
      if (customId.startsWith('contract_accept_')) {
        const contractId = customId.split('contract_accept_')[1];
        const contract = db.data.contracts[contractId];

        if (!contract) {
          return interaction.reply({ content: "❌ Proposta de contrato não encontrada no banco de dados.", ephemeral: true });
        }

        if (user.id !== contract.playerId) {
          return interaction.reply({ content: "❌ Apenas o jogador que recebeu a proposta de contratação pode aceitá-la.", ephemeral: true });
        }

        if (contract.status !== 'pending') {
          return interaction.reply({ content: "❌ Esta proposta de contrato já foi respondida anteriormente.", ephemeral: true });
        }

        contract.status = 'accepted';
        contract.acceptedAt = new Date().toISOString();
        db.save();

        const targetMember = await guild.members.fetch(user.id).catch(() => null);
        if (targetMember && targetMember.manageable) {
          const cleanNick = targetMember.displayName.replace(/^\[.*?\]\s*/g, '');
          await targetMember.setNickname(`[${contract.team}] ${cleanNick}`).catch(err => console.log("Erro ao mudar apelido:", err));
        }

        if (targetMember) {
          if (contract.teamRoleId) {
            await targetMember.roles.add(contract.teamRoleId).catch(() => {});
          }
          if (contract.playerRoleName) {
            const playerRole = guild.roles.cache.find(r => r.name === contract.playerRoleName);
            if (playerRole) {
              await targetMember.roles.add(playerRole.id).catch(() => {});
            }
          }
        }

        if (db.data.free_agents[user.id]) {
          delete db.data.free_agents[user.id];
          db.save();
          updateFreeAgentMural(guild);
        }

        const contractorUser = await client.users.fetch(contract.managerId).catch(() => user);
        const signedAt = new Date(contract.acceptedAt);
        const transEmbed = buildContractAcceptedEmbed({
          signeeUser: user,
          contractorUser,
          contract,
          signedAt
        });

        await interaction.update({
          content: `${user} aceitou o contrato!`,
          embeds: [transEmbed],
          components: []
        });

        const config = db.getGuildConfig(guild.id);
        const transChannel = config.contractsChannelId ? guild.channels.cache.get(config.contractsChannelId) : null;
        if (transChannel && transChannel.id !== interaction.channelId) {
          transChannel.send({ embeds: [transEmbed] });
        }

        logSystemEvent(guild, buildCSFEmbed("Contrato Assinado", `O jogador ${user} aceitou proposta do time ${contract.team}. ID: ${contractId}`, CSFColors.SUCCESS, '📝', guild));
        return;
      }

      // 2. RECUSAR CONTRATO
      if (customId.startsWith('contract_decline_')) {
        const contractId = customId.split('contract_decline_')[1];
        const contract = db.data.contracts[contractId];

        if (!contract) {
          return interaction.reply({ content: "❌ Proposta não encontrada.", ephemeral: true });
        }

        if (user.id !== contract.playerId) {
          return interaction.reply({ content: "❌ Apenas o jogador que recebeu a proposta pode responder.", ephemeral: true });
        }

        if (contract.status !== 'pending') {
          return interaction.reply({ content: "❌ Esta proposta de contrato já foi respondida.", ephemeral: true });
        }

        contract.status = 'declined';
        contract.declinedAt = new Date().toISOString();
        db.save();

        const embed = buildContractDeclinedEmbed({ signeeUser: user, contract });

        await interaction.update({
          content: `${user} recusou o contrato.`,
          embeds: [embed],
          components: []
        });
        return;
      }

      // 3. REGISTRAR TIME EM SCRIM
      if (customId.startsWith('scrim_join_')) {
        const scrimId = customId.split('scrim_join_')[1];
        const scrim = db.data.scrims[scrimId];

        if (!scrim || scrim.status !== 'open') {
          return interaction.reply({ content: "❌ Esta scrim está encerrada, cancelada ou cheia.", ephemeral: true });
        }

        const isRegistered = scrim.registeredTeams.some(t => t.leaderId === user.id);
        if (isRegistered) {
          return interaction.reply({ content: "❌ Você ou seu time já estão inscritos nesta scrim! Caso queira sair, clique no botão de Sair.", ephemeral: true });
        }

        if (scrim.registeredTeams.length >= scrim.maxSlots) {
          return interaction.reply({ content: "❌ Infelizmente todos os slots desta scrim já foram preenchidos.", ephemeral: true });
        }

        const modal = new ModalBuilder()
          .setCustomId(`scrim_modal_${scrimId}`)
          .setTitle('Inscrição na Scrim CSF');

        const teamNameInput = new TextInputBuilder()
          .setCustomId('scrim_team_name')
          .setLabel('Nome do Time/Equipe')
          .setStyle(TextInputStyle.Short)
          .setPlaceholder('Ex: CSF Classic FC')
          .setRequired(true)
          .setMaxLength(50);

        const leaderTagInput = new TextInputBuilder()
          .setCustomId('scrim_leader_tag')
          .setLabel('WhatsApp ou Contato do Líder (Opcional)')
          .setStyle(TextInputStyle.Short)
          .setPlaceholder('Ex: @Capitao ou 11999999999')
          .setRequired(false)
          .setMaxLength(50);

        modal.addComponents(
          new ActionRowBuilder().addComponents(teamNameInput),
          new ActionRowBuilder().addComponents(leaderTagInput)
        );

        await interaction.showModal(modal);
        return;
      }

      // 4. SAIR DE SCRIM
      if (customId.startsWith('scrim_leave_')) {
        const scrimId = customId.split('scrim_leave_')[1];
        const scrim = db.data.scrims[scrimId];

        if (!scrim || scrim.status !== 'open') {
          return interaction.reply({ content: "❌ Scrim indisponível.", ephemeral: true });
        }

        const initialLen = scrim.registeredTeams.length;
        scrim.registeredTeams = scrim.registeredTeams.filter(t => t.leaderId !== user.id);
        db.save();

        if (scrim.registeredTeams.length === initialLen) {
          return interaction.reply({ content: "❌ Você não possui nenhum time registrado sob sua liderança nesta scrim.", ephemeral: true });
        }

        const updatedEmbed = buildCSFScrimEmbed(scrim);
        await interaction.update({ embeds: [updatedEmbed] });
        return;
      }

      // 5. BOTÕES DO SISTEMA DE TICKETS
      if (customId === 'btn_fechar_ticket') {
        if (!isSupportStaff(member)) {
          return interaction.reply({ content: "❌ Apenas a staff de suporte pode fechar o ticket!", ephemeral: true });
        }

        ticketsAssumidos.delete(channel.id);
        const donoId = getDonoIdFromTopic(channel.topic);
        const canalNome = channel.name;

        const embedFechamento = new EmbedBuilder()
          .setDescription(`🔒 Ticket fechado por ${user.toString()}.\nO canal será deletado em **5 segundos**.`)
          .setColor(CSFColors.DANGER);
        await interaction.reply({ embeds: [embedFechamento] });

        if (donoId) {
          try {
            const membro = await guild.members.fetch(donoId);
            if (membro) {
              const embedDM = new EmbedBuilder()
                .setTitle('🔒 Seu Ticket Foi Encerrado')
                .setDescription(
                  `**Ticket:** \`${canalNome}\`\n` +
                  `**Fechado por:** ${user.toString()}\n` +
                  `**Data:** ${new Date().toLocaleString('pt-BR')}\n\n` +
                  `⭐ **Como foi o nosso atendimento?**\n` +
                  `Clique em uma estrela abaixo e escreva o motivo da sua nota:`
                )
                .setColor(CSFColors.PRIMARY)
                .setThumbnail(getGuildIconURL(guild, 256) || null)
                .setFooter({ text: formatCSFFooter() });

              const row = new ActionRowBuilder()
                .addComponents(
                  new ButtonBuilder().setCustomId(`aval_1_${donoId}_${canalNome}`).setLabel('⭐ 1').setStyle(ButtonStyle.Danger),
                  new ButtonBuilder().setCustomId(`aval_2_${donoId}_${canalNome}`).setLabel('⭐ 2').setStyle(ButtonStyle.Danger),
                  new ButtonBuilder().setCustomId(`aval_3_${donoId}_${canalNome}`).setLabel('⭐ 3').setStyle(ButtonStyle.Secondary),
                  new ButtonBuilder().setCustomId(`aval_4_${donoId}_${canalNome}`).setLabel('⭐ 4').setStyle(ButtonStyle.Success),
                  new ButtonBuilder().setCustomId(`aval_5_${donoId}_${canalNome}`).setLabel('⭐ 5').setStyle(ButtonStyle.Success)
                );
              await membro.send({ embeds: [embedDM], components: [row] });
            }
          } catch (err) {}
        }

        setTimeout(async () => {
          await channel.delete(`Ticket fechado por ${user.tag}`).catch(() => {});
        }, 5000);
        return;
      }

      if (customId === 'btn_painel_membro') {
        if (isSupportStaff(member)) {
          return interaction.reply({ content: "❌ Este painel é exclusivo para membros!", ephemeral: true });
        }
        const embed = new EmbedBuilder()
          .setDescription('👤 **Painel Membro**\n\nUse as opções abaixo para interagir com a staff:')
          .setColor(CSFColors.INFO)
          .setFooter({ text: formatCSFFooter() });
        const selectRow = new ActionRowBuilder()
          .addComponents(
            new StringSelectMenuBuilder()
              .setCustomId('painel_membro_select')
              .setPlaceholder('Selecione o que deseja fazer')
              .addOptions([{ label: 'Notificar Staff', description: 'Envia um ping para quem está atendendo o ticket.', emoji: '🔔', value: 'notificar_staff' }])
          );
        await interaction.reply({ embeds: [embed], components: [selectRow], ephemeral: true });
        return;
      }

      if (customId === 'btn_painel_staff') {
        if (!isSupportStaff(member)) {
          return interaction.reply({ content: "❌ Este painel é exclusivo para a staff!", ephemeral: true });
        }
        const embed = new EmbedBuilder()
          .setDescription('👮 **Painel Staff**\n\nUse as opções abaixo para interagir com o membro:')
          .setColor(CSFColors.PRIMARY)
          .setFooter({ text: formatCSFFooter() });
        const selectRow = new ActionRowBuilder()
          .addComponents(
            new StringSelectMenuBuilder()
              .setCustomId('painel_staff_select')
              .setPlaceholder('Selecione o que deseja fazer')
              .addOptions([
                { label: 'Notificar Membro', description: 'Envia um ping para o membro no canal.', emoji: '📣', value: 'notificar_membro' },
                { label: 'Assumir Ticket', description: 'Marca você como responsável por este ticket.', emoji: '✋', value: 'assumir_ticket' }
              ])
          );
        await interaction.reply({ embeds: [embed], components: [selectRow], ephemeral: true });
        return;
      }

      if (customId.startsWith('aval_')) {
        const parts = customId.split('_');
        const nota = parseInt(parts[1]);
        const donoId = parseInt(parts[2]);
        const canalNome = parts.slice(3).join('_');

        const modal = new ModalBuilder()
          .setCustomId(`avaliacao_${nota}_${donoId}_${canalNome}`)
          .setTitle(`Avaliação — ${nota} ${'⭐'.repeat(nota)}`);

        const comentarioInput = new TextInputBuilder()
          .setCustomId('comentario')
          .setLabel('Por que você deu essa nota?')
          .setStyle(TextInputStyle.Paragraph)
          .setPlaceholder('Descreva brevemente sua experiência com o atendimento...')
          .setRequired(true)
          .setMaxLength(500);

        modal.addComponents(new ActionRowBuilder().addComponents(comentarioInput));
        await interaction.showModal(modal);
        return;
      }
    } catch (err) {
      console.error("Erro ao tratar clique de botão:", err);
    }
  }

  // ------------------------------------------
  // C. INTERAÇÕES DE SUBMISSÃO DE MODAIS
  // ------------------------------------------
  if (interaction.isModalSubmit()) {
    const { customId, fields, guild, user } = interaction;

    if (customId.startsWith('scrim_modal_')) {
      const scrimId = customId.split('scrim_modal_')[1];
      const scrim = db.data.scrims[scrimId];

      if (!scrim || scrim.status !== 'open') {
        return interaction.reply({ content: "❌ Esta scrim foi encerrada ou cancelada.", ephemeral: true });
      }

      const teamName = fields.getTextInputValue('scrim_team_name');
      const leaderTag = fields.getTextInputValue('scrim_leader_tag') || user.tag;

      scrim.registeredTeams.push({
        name: teamName,
        leaderId: user.id,
        leaderTag: leaderTag,
        date: new Date().toISOString()
      });
      db.save();

      const channel = guild.channels.cache.get(scrim.channelId);
      if (channel) {
        const msg = await channel.messages.fetch(scrim.messageId).catch(() => null);
        if (msg) {
          const updatedEmbed = buildCSFScrimEmbed(scrim);
          await msg.edit({ embeds: [updatedEmbed] }).catch(() => {});
        }
      }

      return interaction.reply({ content: `⚽ Seu time **${teamName}** foi inscrito na Scrim com sucesso!`, ephemeral: true });
    }

    if (customId.startsWith('avaliacao_')) {
      const parts = customId.split('_');
      const nota = parseInt(parts[1]);
      const donoId = parseInt(parts[2]);
      const canalNome = parts.slice(3).join('_');
      const comentario = fields.getTextInputValue('comentario');

      const embed = buildTicketAvaliacaoEmbed(nota, donoId, canalNome, comentario, guild);
      
      const config = db.getGuildConfig(guild.id);
      const logChannel = config.ticketsLogsChannelId ? guild.channels.cache.get(config.ticketsLogsChannelId) : null;
      if (logChannel) {
        await logChannel.send({ embeds: [embed] });
      } else {
        // Fallback para o canal de logs geral
        logSystemEvent(guild, embed);
      }

      return interaction.reply({ content: "✅ Obrigado pela sua avaliação!", ephemeral: true });
    }
  }

  // ------------------------------------------
  // D. INTERAÇÕES DE MENUS DE SELEÇÃO
  // ------------------------------------------
  if (interaction.isStringSelectMenu()) {
    const { customId, values, guild, member, user, channel } = interaction;
    if (!guild) return;

    if (customId === 'ticket_select') {
      const categoriaKey = values[0];
      await interaction.deferReply({ ephemeral: true });
      await criarCanalTicket(interaction, categoriaKey);
      return;
    }

    if (customId === 'painel_membro_select') {
      const value = values[0];
      if (value === 'notificar_staff') {
        if (ticketsAssumidos.has(channel.id)) {
          const staffId = ticketsAssumidos.get(channel.id);
          await interaction.reply({ content: `🔔 ${user.toString()} está chamando o responsável pelo ticket!\n<@${staffId}>, o membro precisa de você!`, ephemeral: false });
        } else {
          const config = db.getGuildConfig(guild.id);
          const supportIds = config.supportRoleIds || [];
          const mencoes = supportIds.map(id => `<@&${id}>`).join(' ');
          await interaction.reply({ content: `🔔 ${user.toString()} está chamando a staff!\n${mencoes}`, ephemeral: false });
        }
      }
      return;
    }

    if (customId === 'painel_staff_select') {
      const value = values[0];
      if (value === 'notificar_membro') {
        const donoId = getDonoIdFromTopic(channel.topic);
        const mencao = donoId ? `<@${donoId}>` : 'membro';
        await interaction.reply({ content: `📣 ${user.toString()} está chamando o ${mencao}!\n${mencao}, a staff precisa de você no ticket!`, ephemeral: false });
      } else if (value === 'assumir_ticket') {
        if (ticketsAssumidos.has(channel.id)) {
          const respId = ticketsAssumidos.get(channel.id);
          if (respId === user.id) {
            await interaction.reply({ content: '⚠️ Você já é o responsável por este ticket!', ephemeral: true });
          } else {
            await interaction.reply({ content: `⚠️ Este ticket já foi assumido por <@${respId}>!`, ephemeral: true });
          }
          return;
        }
        ticketsAssumidos.set(channel.id, user.id);
        const donoId = getDonoIdFromTopic(channel.topic);
        const mencao = donoId ? `<@${donoId}>` : '';
        await interaction.reply({ content: `✋ ${user.toString()} assumiu este ticket e irá te atender!\n${mencao} seu ticket agora está sendo atendido por ${user.toString()}.`, ephemeral: false });
      }
      return;
    }
  }
});

// ==========================================
// 12. SISTEMA COMPLETO DE LOGS DE EVENTOS
// ==========================================

// Log de mensagens deletadas
client.on('messageDelete', async message => {
  if (!message.guild || message.author?.bot) return;
  if (!message.author) return;

  const embed = buildCSFEmbed(
    "Mensagem Deletada 🗑️",
    `Uma mensagem foi excluída no canal ${message.channel}.\n\n` +
    `👤 **Autor:** ${message.author} (${message.author.tag})\n` +
    `📝 **Conteúdo Deletado:**\n\`\`\`\n${message.content || '[Sem conteúdo de texto/Apenas arquivo]'}\n\`\`\``,
    CSFColors.DANGER,
    '🗑️',
    message.guild
  );

  logSystemEvent(message.guild, embed);
});

// Log de mensagens editadas
client.on('messageUpdate', async (oldMessage, newMessage) => {
  if (!oldMessage.guild || oldMessage.author?.bot) return;
  if (!oldMessage.author) return;
  if (oldMessage.content === newMessage.content) return;

  const embed = buildCSFEmbed(
    "Mensagem Editada 📝",
    `Uma mensagem foi modificada no canal ${oldMessage.channel}.\n\n` +
    `👤 **Autor:** ${oldMessage.author} (${oldMessage.author.tag})\n` +
    `**Antes:**\n\`\`\`\n${oldMessage.content || '[Sem conteúdo]'}\n\`\`\`\n` +
    `**Depois:**\n\`\`\`\n${newMessage.content || '[Sem conteúdo]'}\n\`\`\``,
    CSFColors.INFO,
    '📝',
    oldMessage.guild
  );

  logSystemEvent(oldMessage.guild, embed);
});

// Segurança e Log: Entrada de Membro (Anti-Raid integrado)
client.on('guildMemberAdd', async member => {
  const blocked = securityShield.handleMemberJoin(member);
  if (blocked) return;

  const embed = buildCSFEmbed(
    "Novo Membro Registrado 👋",
    `Seja muito bem-vindo à liga **Classic Soccer Federation**!\n\n` +
    `👤 **Usuário:** ${member} (${member.user.tag})\n` +
    `🆔 **ID da Conta:** \`${member.id}\`\n` +
    `📅 **Criado em:** <t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`,
    CSFColors.SUCCESS,
    '👋',
    member.guild
  );

  logSystemEvent(member.guild, embed);
});

// Log: Saída de Membro
client.on('guildMemberRemove', async member => {
  const embed = buildCSFEmbed(
    "Membro Deixou o Servidor 🚪",
    `O usuário **${member.user.tag}** se desligou do servidor.\n\n` +
    `👤 **Membro:** ${member}\n` +
    `🆔 **ID:** \`${member.id}\``,
    CSFColors.DANGER,
    '🚪',
    member.guild
  );

  logSystemEvent(member.guild, embed);
});

// Monitoramento ativo do Anti-Spam
client.on('messageCreate', async message => {
  securityShield.handleMessage(message);
});

// ==========================================
// 13. SINCRONIZAÇÃO E LAUNCH DO BOT
// ==========================================

client.once('ready', async () => {
  console.log(`=============================================`);
  console.log(`🤖 Bot da CSF Online como ${client.user.tag}!`);
  console.log(`🛡️  Sistemas ativos, seguros e prontos.`);
  console.log(`=============================================`);

  client.user.setActivity(BOT_CONFIG.BOT_ACTIVITY, { type: 3 });

  try {
    const rest = new REST({ version: '10' }).setToken(getDiscordToken());
    console.log('🔄 Sincronizando e registrando slash commands globalmente...');

    await rest.put(
      Routes.applicationCommands(client.user.id),
      { body: commandsData }
    );

    console.log('✅ Todos os Slash Commands foram carregados e ativados com sucesso.');

    await syncAllGuildsCommandPermissions();
  } catch (error) {
    console.error('❌ Falha crítica ao registrar slash commands:', error);
  }
});

client.on('guildCreate', guild => {
  syncRestrictedCommandPermissions(guild).catch(() => {});
});

client.on('error', err => console.error("Erro interno do cliente Discord.js:", err));
client.on('shardError', err => console.error("Erro de conexão do Shard:", err));
process.on('unhandledRejection', reason => console.error("Unhandled Promise Rejection:", reason));

// Login do Bot
const token = getDiscordToken();
if (!token || token === 'SEU_DISCORD_TOKEN_AQUI') {
  console.error("❌ ERRO GRAVE: Configure DISCORD_TOKEN no topo (BOT_CONFIG) ou no arquivo .env");
  process.exit(1);
}

client.login(token);