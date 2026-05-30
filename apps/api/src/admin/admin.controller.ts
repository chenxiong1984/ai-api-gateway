import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, NotFoundException, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { BalanceTransactionType, ModelChannelStatus, ModelStatus, Prisma, ProviderStatus, RequestStatus, UserRole, UserStatus } from '@prisma/client';
import { AdminGuard } from '../auth/admin.guard';
import { CurrentUser, type AuthenticatedUser } from '../auth/current-user.decorator';
import { JwtGuard } from '../auth/jwt.guard';
import { encryptProviderSecret, maskProviderSecret } from '../common/crypto';
import { PrismaService } from '../prisma/prisma.service';

type RecordBody = Record<string, unknown>;
const asString = (value: unknown, field: string, required = true) => {
  if (value === undefined && !required) return undefined;
  if (typeof value !== 'string' || !value.trim()) throw new BadRequestException(`${field} is required`);
  return value.trim();
};
const asNumber = (value: unknown, field: string, fallback?: number) => {
  if (value === undefined && fallback !== undefined) return fallback;
  const result = Number(value);
  if (!Number.isFinite(result)) throw new BadRequestException(`${field} must be a number`);
  return result;
};
const status = <T extends string>(value: unknown, values: T[], fallback?: T): T => {
  if (value === undefined && fallback) return fallback;
  if (!values.includes(value as T)) throw new BadRequestException(`status must be one of: ${values.join(', ')}`);
  return value as T;
};
const optional = <T>(value: T | undefined) => value === undefined ? undefined : value;

@Controller('admin')
@UseGuards(JwtGuard, AdminGuard)
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  overview() { return { modules: ['models', 'providers', 'channels', 'logs', 'users', 'billing'], status: 'ready' }; }

  @Get('users')
  async users(@Query() query: Record<string, string | undefined>) {
    const { page, pageSize } = this.pagination(query);
    const where: Prisma.UserWhereInput = { email: query.email ? { contains: query.email, mode: 'insensitive' } : undefined, role: query.role ? status(query.role, Object.values(UserRole)) : undefined, status: query.status ? status(query.status, Object.values(UserStatus)) : undefined };
    const [items, total] = await this.prisma.$transaction([this.prisma.user.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.user.count({ where })]);
    return { items: items.map(this.user), pagination: { page, pageSize, total } };
  }

  @Get('users/:id')
  async getUser(@Param('id') id: string) { return this.user(await this.requireUser(id)); }

  @Patch('users/:id')
  async updateUser(@CurrentUser() admin: AuthenticatedUser, @Param('id') id: string, @Body() body: RecordBody) {
    const target = await this.requireUser(id);
    const role = body.role === undefined ? undefined : status(body.role, Object.values(UserRole));
    if (admin.id === target.id && role === UserRole.USER) throw new ForbiddenException('Administrators cannot demote themselves to USER');
    const userStatus = body.status === undefined ? undefined : status(body.status, Object.values(UserStatus));
    const name = body.name === undefined ? undefined : asString(body.name, 'name');
    return this.user(await this.prisma.user.update({ where: { id }, data: { role, status: userStatus, name } }));
  }

  @Post('users/:id/balance-adjustments')
  async adjustBalance(@CurrentUser() admin: AuthenticatedUser, @Param('id') id: string, @Body() body: RecordBody) {
    await this.requireUser(id);
    const amountText = asString(body.amount, 'amount')!;
    if (!/^[+-]?\d+(?:\.\d+)?$/.test(amountText)) throw new BadRequestException('amount must be a decimal');
    const amount = new Prisma.Decimal(amountText);
    if (!amount.isFinite() || amount.isZero()) throw new BadRequestException('amount must be a non-zero decimal');
    const type = status(body.type, Object.values(BalanceTransactionType));
    const description = asString(body.description, 'description', false);
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ balance: Prisma.Decimal }>>`SELECT balance FROM "User" WHERE id = ${id} FOR UPDATE`;
      if (!rows[0]) throw new NotFoundException('User not found');
      const balance = new Prisma.Decimal(rows[0].balance).plus(amount);
      if (balance.isNegative()) throw new BadRequestException('Balance cannot be negative');
      await tx.user.update({ where: { id }, data: { balance } });
      const transaction = await tx.balanceTransaction.create({ data: { userId: id, type, amount, balanceAfter: balance, description } });
      await tx.adminOperationLog.create({ data: { adminUserId: admin.id, action: 'BALANCE_ADJUSTMENT', resource: `User:${id}`, detail: { transactionId: transaction.id, type, amount: amount.toString(), balanceAfter: balance.toString(), description } } });
      return { userId: id, balance: balance.toString(), transaction: { ...transaction, amount: transaction.amount.toString(), balanceAfter: transaction.balanceAfter.toString(), createdAt: transaction.createdAt.toISOString() } };
    });
  }

  @Get('request-logs')
  async requestLogs(@Query() query: Record<string, string | undefined>) {
    const { page, pageSize } = this.pagination(query);
    const where: Prisma.RequestLogWhereInput = { userId: query.userId || undefined, apiKeyId: query.apiKeyId || undefined, modelSlug: query.modelSlug || undefined, status: query.status ? status(query.status, Object.values(RequestStatus)) : undefined, createdAt: this.dateRange(query) };
    const [items, total] = await this.prisma.$transaction([this.prisma.requestLog.findMany({ where, include: { user: { select: { email: true } }, apiKey: { select: { name: true, keyPrefix: true } } }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.requestLog.count({ where })]);
    const providerIds = [...new Set(items.map((item) => item.providerId).filter((id): id is string => Boolean(id)))];
    const channelIds = [...new Set(items.map((item) => item.channelId).filter((id): id is string => Boolean(id)))];
    const [providers, channels] = await Promise.all([this.prisma.provider.findMany({ where: { id: { in: providerIds } }, select: { id: true, name: true } }), this.prisma.modelChannel.findMany({ where: { id: { in: channelIds } }, select: { id: true, upstreamModelName: true } })]);
    const providerNames = new Map(providers.map((item) => [item.id, item.name])); const channelNames = new Map(channels.map((item) => [item.id, item.upstreamModelName]));
    return { items: items.map((item) => ({ requestId: item.requestId, userEmail: item.user?.email ?? null, apiKey: item.apiKey ? { id: item.apiKeyId, name: item.apiKey.name, prefix: item.apiKey.keyPrefix } : null, modelSlug: item.modelSlug, provider: item.providerId ? providerNames.get(item.providerId) ?? item.providerId : null, channel: item.channelId ? channelNames.get(item.channelId) ?? item.channelId : null, status: item.status, httpStatus: item.httpStatus, inputTokens: item.inputTokens, outputTokens: item.outputTokens, totalTokens: item.totalTokens, cost: item.cost.toString(), latencyMs: item.latencyMs, errorCode: item.errorCode, createdAt: item.createdAt.toISOString() })), pagination: { page, pageSize, total } };
  }

  @Get('balance-transactions')
  async balanceTransactions(@Query() query: Record<string, string | undefined>) {
    const { page, pageSize } = this.pagination(query);
    const where: Prisma.BalanceTransactionWhereInput = { userId: query.userId || undefined, type: query.type ? status(query.type, Object.values(BalanceTransactionType)) : undefined, createdAt: this.dateRange(query) };
    const [items, total] = await this.prisma.$transaction([this.prisma.balanceTransaction.findMany({ where, include: { user: { select: { email: true } } }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.balanceTransaction.count({ where })]);
    return { items: items.map((item) => ({ id: item.id, userId: item.userId, userEmail: item.user.email, type: item.type, amount: item.amount.toString(), balanceAfter: item.balanceAfter.toString(), description: item.description, createdAt: item.createdAt.toISOString() })), pagination: { page, pageSize, total } };
  }

  @Get('providers')
  async providers() { return (await this.prisma.provider.findMany({ orderBy: [{ priority: 'asc' }, { name: 'asc' }] })).map(this.provider); }

  @Post('providers')
  async createProvider(@Body() body: RecordBody) {
    return this.provider(await this.prisma.provider.create({ data: this.providerData(body, false) as Prisma.ProviderUncheckedCreateInput }));
  }

  @Patch('providers/:id')
  async updateProvider(@Param('id') id: string, @Body() body: RecordBody) {
    await this.requireProvider(id);
    return this.provider(await this.prisma.provider.update({ where: { id }, data: this.providerData(body, true) }));
  }

  @Delete('providers/:id')
  async deleteProvider(@Param('id') id: string) {
    await this.requireProvider(id);
    const channel = await this.prisma.modelChannel.findFirst({ where: { providerId: id } });
    if (channel) return this.provider(await this.prisma.provider.update({ where: { id }, data: { status: ProviderStatus.DISABLED } }));
    return this.provider(await this.prisma.provider.delete({ where: { id } }));
  }

  @Get('models')
  async models() { return (await this.prisma.aiModel.findMany({ orderBy: [{ sortOrder: 'asc' }, { slug: 'asc' }] })).map(this.model); }

  @Post('models')
  async createModel(@Body() body: RecordBody) { return this.model(await this.prisma.aiModel.create({ data: this.modelData(body, false) as Prisma.AiModelUncheckedCreateInput })); }

  @Patch('models/:id')
  async updateModel(@Param('id') id: string, @Body() body: RecordBody) {
    await this.requireModel(id);
    return this.model(await this.prisma.aiModel.update({ where: { id }, data: this.modelData(body, true) }));
  }

  @Delete('models/:id')
  async deleteModel(@Param('id') id: string) {
    await this.requireModel(id);
    return this.model(await this.prisma.aiModel.update({ where: { id }, data: { status: ModelStatus.DISABLED } }));
  }

  @Get('model-channels')
  async channels() {
    const channels = await this.prisma.modelChannel.findMany({ include: { model: true, provider: true }, orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }] });
    return channels.map(this.channel);
  }

  @Post('model-channels')
  async createChannel(@Body() body: RecordBody) {
    const data = this.channelData(body, false);
    await Promise.all([this.requireModel(data.modelId!), this.requireProvider(data.providerId!)]);
    return this.channel(await this.prisma.modelChannel.create({ data: data as Prisma.ModelChannelUncheckedCreateInput, include: { model: true, provider: true } }));
  }

  @Patch('model-channels/:id')
  async updateChannel(@Param('id') id: string, @Body() body: RecordBody) {
    const data = this.channelData(body, true);
    const channel = await this.prisma.modelChannel.findUnique({ where: { id } });
    if (!channel) throw new NotFoundException('Model channel not found');
    if (data.modelId) await this.requireModel(data.modelId);
    if (data.providerId) await this.requireProvider(data.providerId);
    return this.channel(await this.prisma.modelChannel.update({ where: { id }, data, include: { model: true, provider: true } }));
  }

  @Delete('model-channels/:id')
  async deleteChannel(@Param('id') id: string) {
    const channel = await this.prisma.modelChannel.findUnique({ where: { id } });
    if (!channel) throw new NotFoundException('Model channel not found');
    return this.channel(await this.prisma.modelChannel.update({ where: { id }, data: { status: ModelChannelStatus.DISABLED, enabled: false }, include: { model: true, provider: true } }));
  }

  private provider = (item: { id: string; name: string; baseUrl: string; apiKey: string | null; status: ProviderStatus; priority: number; timeoutMs: number; maxRetries: number; createdAt: Date; updatedAt: Date }) => ({ ...item, apiKey: undefined, maskedApiKey: maskProviderSecret(item.apiKey) });
  private model = (item: { id: string; slug: string; name: string; displayName: string; providerName: string; description: string | null; contextLength: number; inputPricePer1M: Prisma.Decimal; outputPricePer1M: Prisma.Decimal; cachedInputPricePer1M: Prisma.Decimal | null; capabilities: string[]; status: ModelStatus; sortOrder: number }) => ({ id: item.id, slug: item.slug, name: item.name, displayName: item.displayName, providerName: item.providerName, description: item.description, contextWindow: item.contextLength, inputPrice: Number(item.inputPricePer1M), outputPrice: Number(item.outputPricePer1M), cachedInputPrice: item.cachedInputPricePer1M === null ? null : Number(item.cachedInputPricePer1M), capabilities: item.capabilities, status: item.status, sortOrder: item.sortOrder });
  private channel = (item: { id: string; modelId: string; providerId: string; upstreamModelName: string; priority: number; weight: number; status: ModelChannelStatus; model: { slug: string; displayName: string }; provider: { name: string } }) => ({ id: item.id, modelId: item.modelId, providerId: item.providerId, model: item.model, provider: item.provider, upstreamModelName: item.upstreamModelName, priority: item.priority, weight: item.weight, status: item.status });

  private providerData(body: RecordBody, patch: boolean): Prisma.ProviderUncheckedCreateInput | Prisma.ProviderUncheckedUpdateInput {
    const apiKey = typeof body.apiKey === 'string' && body.apiKey.trim() ? encryptProviderSecret(body.apiKey.trim()) : undefined;
    return { name: patch ? optional(asString(body.name, 'name', false)) : asString(body.name, 'name'), baseUrl: patch ? optional(asString(body.baseUrl, 'baseUrl', false)) : asString(body.baseUrl, 'baseUrl'), apiKey, status: patch ? (body.status === undefined ? undefined : status(body.status, Object.values(ProviderStatus))) : status(body.status, Object.values(ProviderStatus), ProviderStatus.ACTIVE), priority: patch && body.priority === undefined ? undefined : asNumber(body.priority, 'priority', 100), timeoutMs: patch && body.timeoutMs === undefined ? undefined : asNumber(body.timeoutMs, 'timeoutMs', 30000), maxRetries: patch && body.maxRetries === undefined ? undefined : asNumber(body.maxRetries, 'maxRetries', 0) };
  }
  private modelData(body: RecordBody, patch: boolean): Prisma.AiModelUncheckedCreateInput | Prisma.AiModelUncheckedUpdateInput {
    const required = !patch;
    const capabilities = body.capabilities === undefined && patch ? undefined : body.capabilities;
    if (capabilities !== undefined && (!Array.isArray(capabilities) || capabilities.some((value) => typeof value !== 'string'))) throw new BadRequestException('capabilities must be a JSON string array');
    return { slug: asString(body.slug, 'slug', required), name: asString(body.name, 'name', required), displayName: asString(body.displayName, 'displayName', required), providerName: asString(body.providerName, 'providerName', required), description: body.description === undefined ? undefined : String(body.description).trim() || null, contextLength: body.contextWindow === undefined && patch ? undefined : asNumber(body.contextWindow, 'contextWindow'), inputPricePer1M: body.inputPrice === undefined && patch ? undefined : asNumber(body.inputPrice, 'inputPrice'), outputPricePer1M: body.outputPrice === undefined && patch ? undefined : asNumber(body.outputPrice, 'outputPrice'), cachedInputPricePer1M: body.cachedInputPrice === undefined ? undefined : body.cachedInputPrice === null || body.cachedInputPrice === '' ? null : asNumber(body.cachedInputPrice, 'cachedInputPrice'), capabilities: capabilities as string[] | undefined, status: patch ? (body.status === undefined ? undefined : status(body.status, Object.values(ModelStatus))) : status(body.status, Object.values(ModelStatus), ModelStatus.ACTIVE), sortOrder: patch && body.sortOrder === undefined ? undefined : asNumber(body.sortOrder, 'sortOrder', 100) };
  }
  private channelData(body: RecordBody, patch: boolean): Prisma.ModelChannelUncheckedUpdateInput & { modelId?: string; providerId?: string } {
    const required = !patch;
    const upstreamModelName = asString(body.upstreamModelName, 'upstreamModelName', required);
    const channelStatus = patch ? (body.status === undefined ? undefined : status(body.status, Object.values(ModelChannelStatus))) : status(body.status, Object.values(ModelChannelStatus), ModelChannelStatus.ACTIVE);
    return { modelId: asString(body.modelId, 'modelId', required), providerId: asString(body.providerId, 'providerId', required), upstreamModelName, providerModelId: upstreamModelName, priority: patch && body.priority === undefined ? undefined : asNumber(body.priority, 'priority', 100), weight: patch && body.weight === undefined ? undefined : asNumber(body.weight, 'weight', 100), status: channelStatus, enabled: channelStatus === undefined ? undefined : channelStatus === ModelChannelStatus.ACTIVE };
  }
  private user = (item: { id: string; email: string; name: string | null; role: UserRole; status: UserStatus; balance: Prisma.Decimal; createdAt: Date; updatedAt: Date }) => ({ id: item.id, email: item.email, name: item.name, role: item.role, status: item.status, balance: item.balance.toString(), createdAt: item.createdAt.toISOString(), updatedAt: item.updatedAt.toISOString() });
  private pagination(query: Record<string, string | undefined>) { return { page: Math.max(1, Number.parseInt(query.page ?? '1', 10) || 1), pageSize: Math.min(100, Math.max(1, Number.parseInt(query.pageSize ?? '20', 10) || 20)) }; }
  private dateRange(query: Record<string, string | undefined>) { const parse = (value?: string) => { if (!value) return undefined; const date = new Date(value); if (Number.isNaN(date.getTime())) throw new BadRequestException('Dates must use a valid ISO 8601 format'); return date; }; const range = { gte: parse(query.startDate), lte: parse(query.endDate) }; return range.gte || range.lte ? range : undefined; }
  private async requireUser(id: string) { const item = await this.prisma.user.findUnique({ where: { id } }); if (!item) throw new NotFoundException('User not found'); return item; }
  private async requireProvider(id: string) { const item = await this.prisma.provider.findUnique({ where: { id } }); if (!item) throw new NotFoundException('Provider not found'); return item; }
  private async requireModel(id: string) { const item = await this.prisma.aiModel.findUnique({ where: { id } }); if (!item) throw new NotFoundException('Model not found'); return item; }
}
