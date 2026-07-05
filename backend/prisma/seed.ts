import { PrismaClient, UserRole, ChannelType, ConnectionMode, ChannelStatus, DialogStatus, MessageDirection, MessageStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// Нейтральные демо-данные (условный интернет-магазин) — для портфолио и локального тестирования.
async function main() {
  console.log('🌱 Seeding database...');

  // --- Пользователи ---
  const adminPass = await bcrypt.hash('admin123', 10);
  const opPass = await bcrypt.hash('operator123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      passwordHash: adminPass,
      fullName: 'Администратор',
      role: UserRole.ADMIN,
    },
  });

  const operator = await prisma.user.upsert({
    where: { email: 'operator@example.com' },
    update: {},
    create: {
      email: 'operator@example.com',
      passwordHash: opPass,
      fullName: 'Иван Операторов',
      role: UserRole.OPERATOR,
    },
  });

  console.log(`  ✓ Users: admin=${admin.email}, operator=${operator.email}`);

  // --- Каналы (в режиме MOCK — помечены как ACTIVE для демонстрации) ---
  const channels = await Promise.all([
    prisma.channel.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        type: ChannelType.WHATSAPP,
        name: 'WhatsApp (основной)',
        mode: ConnectionMode.BOT,
        status: ChannelStatus.ACTIVE,
        externalId: 'whatsapp-bot-1',
      },
    }),
    prisma.channel.upsert({
      where: { id: 2 },
      update: {},
      create: {
        id: 2,
        type: ChannelType.TELEGRAM,
        name: 'Telegram (бот)',
        mode: ConnectionMode.BOT,
        status: ChannelStatus.ACTIVE,
        externalId: 'telegram-bot-1',
      },
    }),
    prisma.channel.upsert({
      where: { id: 3 },
      update: {},
      create: {
        id: 3,
        type: ChannelType.MAX,
        name: 'MAX (бот)',
        mode: ConnectionMode.BOT,
        status: ChannelStatus.ACTIVE,
        externalId: 'max-bot-1',
      },
    }),
  ]);
  console.log(`  ✓ Channels: ${channels.length} created`);

  // --- Контакты ---
  const contacts = await Promise.all([
    prisma.contact.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        name: 'Анна Петрова',
        phone: '+79001234567',
        externalIds: { whatsapp: '79001234567' },
        note: 'Постоянный клиент, интересуется условиями доставки',
      },
    }),
    prisma.contact.upsert({
      where: { id: 2 },
      update: {},
      create: {
        id: 2,
        name: 'Сергей Иванов',
        phone: '+79027654321',
        externalIds: { telegram: 'sergey_iv' },
        note: 'Вопрос по возврату товара',
      },
    }),
    prisma.contact.upsert({
      where: { id: 3 },
      update: {},
      create: {
        id: 3,
        name: 'ООО «Технопром»',
        phone: '+74951234567',
        externalIds: { max: 'technoprom' },
        note: 'Оптовый заказ, несколько позиций',
      },
    }),
  ]);
  console.log(`  ✓ Contacts: ${contacts.length} created`);

  // --- Диалоги ---
  const dialogs = await Promise.all([
    prisma.dialog.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        channelId: channels[0].id,
        contactId: contacts[0].id,
        externalChatId: 'wa-79001234567',
        status: DialogStatus.PENDING,
        lastMessageAt: new Date(Date.now() - 1000 * 60 * 5),
      },
    }),
    prisma.dialog.upsert({
      where: { id: 2 },
      update: {},
      create: {
        id: 2,
        channelId: channels[1].id,
        contactId: contacts[1].id,
        externalChatId: 'tg-sergey_iv',
        status: DialogStatus.OPEN,
        lastMessageAt: new Date(Date.now() - 1000 * 60 * 60),
      },
    }),
    prisma.dialog.upsert({
      where: { id: 3 },
      update: {},
      create: {
        id: 3,
        channelId: channels[2].id,
        contactId: contacts[2].id,
        externalChatId: 'max-technoprom',
        status: DialogStatus.OPEN,
        lastMessageAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
      },
    }),
  ]);
  console.log(`  ✓ Dialogs: ${dialogs.length} created`);

  // --- Теги / ярлыки ---
  const tags = await Promise.all([
    prisma.tag.upsert({ where: { id: 1 }, update: {}, create: { id: 1, name: 'Важно', color: '#ef4444' } }),
    prisma.tag.upsert({ where: { id: 2 }, update: {}, create: { id: 2, name: 'Заказ', color: '#3b82f6' } }),
    prisma.tag.upsert({ where: { id: 3 }, update: {}, create: { id: 3, name: 'Опт', color: '#22c55e' } }),
  ]);
  await prisma.dialogTag.upsert({ where: { dialogId_tagId: { dialogId: 1, tagId: 1 } }, update: {}, create: { dialogId: 1, tagId: 1 } });
  await prisma.dialogTag.upsert({ where: { dialogId_tagId: { dialogId: 1, tagId: 2 } }, update: {}, create: { dialogId: 1, tagId: 2 } });
  await prisma.dialogTag.upsert({ where: { dialogId_tagId: { dialogId: 3, tagId: 3 } }, update: {}, create: { dialogId: 3, tagId: 3 } });
  console.log(`  ✓ Tags: ${tags.length} created`);

  // --- Папки ---
  await prisma.folder.upsert({ where: { id: 1 }, update: {}, create: { id: 1, name: 'Входящие', sortOrder: 0 } });
  await prisma.folder.upsert({ where: { id: 2 }, update: {}, create: { id: 2, name: 'Активные заказы', sortOrder: 1 } });
  await prisma.dialogFolderItem.upsert({ where: { dialogId_folderId: { dialogId: 1, folderId: 2 } }, update: {}, create: { dialogId: 1, folderId: 2 } });
  await prisma.dialogFolderItem.upsert({ where: { dialogId_folderId: { dialogId: 2, folderId: 2 } }, update: {}, create: { dialogId: 2, folderId: 2 } });
  console.log(`  ✓ Folders created`);

  // --- Шаблоны быстрых ответов ---
  const templates = [
    { title: 'Приветствие', body: 'Здравствуйте, {{name}}! Спасибо за обращение. Чем могу помочь?', category: 'Общие', shortcut: '/privet' },
    { title: 'Условия доставки', body: 'Доставка по городу — 1-2 дня, бесплатно от 3000 ₽. Уточните, пожалуйста, адрес доставки.', category: 'Доставка', shortcut: '/dostavka' },
    { title: 'Наличие товара', body: 'Уточните, пожалуйста, артикул или наименование товара — проверю наличие на складе.', category: 'Товары', shortcut: '/nalichie' },
    { title: 'Перезвоним', body: 'Передал ваш запрос специалисту. Свяжемся с вами в течение часа.', category: 'Общие', shortcut: '/callback' },
    { title: 'Спасибо за заказ', body: '{{name}}, благодарим за заказ! Если появятся вопросы — пишите.', category: 'Общие', shortcut: '/spasibo' },
  ];
  for (const t of templates) {
    const existing = await prisma.template.findFirst({ where: { shortcut: t.shortcut } });
    if (!existing) {
      await prisma.template.create({ data: t });
    }
  }
  console.log(`  ✓ Templates: ${templates.length} created`);

  // --- Тестовые сообщения в диалогах ---
  const msgs = [
    { dialogId: 1, channelId: 1, direction: MessageDirection.INBOUND, text: 'Здравствуйте! Подскажите стоимость доставки?', status: MessageStatus.READ, minutesAgo: 60 },
    { dialogId: 1, channelId: 1, direction: MessageDirection.OUTBOUND, authorId: operator.id, text: 'Добрый день, Анна! Уточните, пожалуйста, город доставки?', status: MessageStatus.READ, minutesAgo: 50 },
    { dialogId: 1, channelId: 1, direction: MessageDirection.INBOUND, text: 'Москва', status: MessageStatus.DELIVERED, minutesAgo: 5 },
    { dialogId: 2, channelId: 2, direction: MessageDirection.INBOUND, text: 'Здравствуйте, хочу оформить возврат товара', status: MessageStatus.READ, minutesAgo: 120 },
    { dialogId: 2, channelId: 2, direction: MessageDirection.OUTBOUND, authorId: operator.id, text: 'Здравствуйте, Сергей! Подскажите номер заказа?', status: MessageStatus.READ, minutesAgo: 110 },
    { dialogId: 3, channelId: 3, direction: MessageDirection.INBOUND, text: 'Добрый день! Хотим сделать оптовый заказ', status: MessageStatus.READ, minutesAgo: 1440 },
  ];
  for (const m of msgs) {
    await prisma.message.create({
      data: {
        dialogId: m.dialogId,
        channelId: m.channelId,
        direction: m.direction,
        authorId: m.authorId || null,
        text: m.text,
        status: m.status,
        createdAt: new Date(Date.now() - 1000 * 60 * m.minutesAgo),
      },
    });
  }
  console.log(`  ✓ Messages: ${msgs.length} created`);

  console.log('\n✅ Seed completed!');
  console.log('   Login as admin:     admin@example.com / admin123');
  console.log('   Login as operator:  operator@example.com / operator123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
