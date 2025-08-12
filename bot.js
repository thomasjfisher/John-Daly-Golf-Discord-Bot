require('dotenv').config();

const { Client, GatewayIntentBits, ChannelType } = require('discord.js');
const cron = require('node-cron');

// Create a new Discord client
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

// Configuration - Uses environment variables for cloud hosting
const CONFIG = {
    BOT_TOKEN: process.env.BOT_TOKEN,
    CHANNEL_ID: process.env.CHANNEL_ID,
    USER_IDS: process.env.USER_IDS ? process.env.USER_IDS.split(',') : [],
    GOLF_URL: 'https://kindahardgolf.com/',
    TIMEZONE: 'Australia/Melbourne'
};

// Function to format today's date as DD/MM (Australian format)
function getTodaysDate() {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${day}/${month}`;
}

// Function to create the daily thread
async function createDailyThread(isTest = false) {
    try {
        // Get the channel
        const channel = await client.channels.fetch(CONFIG.CHANNEL_ID);
        
        if (!channel) {
            console.error('Channel not found!');
            return;
        }

        // Create thread name with today's date
        const threadName = getTodaysDate();
        
        // Create the thread
        const thread = await channel.threads.create({
            name: threadName,
            type: ChannelType.PublicThread,
            reason: 'Daily golf game thread'
        });

        let message;
        if (isTest) {
            // Test message without mentions
            message = `🏌️ Daily golf time! Let's play: ${CONFIG.GOLF_URL}`;
        } else {
            // Regular message with mentions
            const mentions = CONFIG.USER_IDS.map(id => `<@${id}>`).join(' ');
            message = `${mentions}\n\n🏌️ Daily golf time! Let's play: ${CONFIG.GOLF_URL}`;
        }
        
        // Send the message
        await thread.send(message);
        
        console.log(`✅ Created ${isTest ? 'test ' : ''}thread: ${threadName}`);
        
    } catch (error) {
        console.error('Error creating daily thread:', error);
    }
}

// Bot ready event
client.once('ready', () => {
    console.log(`🤖 Bot is ready! Logged in as ${client.user.tag}`);
    console.log(`📅 Scheduled to create threads daily at 2:00 PM (${CONFIG.TIMEZONE})`);
});

// Schedule the daily thread creation for 2:00 PM
// Cron format: second minute hour day month weekday
cron.schedule('0 0 14 * * *', () => {
    console.log('⏰ Time to create daily thread!');
    createDailyThread();
}, {
    timezone: CONFIG.TIMEZONE
});

// Optional: Command to manually create a thread (for testing)
client.on('messageCreate', async (message) => {
    // Ignore messages from bots
    if (message.author.bot) return;
    
    // Check if message is the test command
    if (message.content.toLowerCase() === '!testthread') {
        // Only allow certain users to run this command (optional)
        if (CONFIG.USER_IDS.includes(message.author.id)) {
            await createDailyThread(true); // Pass true for test mode
            await message.reply('✅ Test thread created (no mentions)!');
        } else {
            await message.reply('❌ You do not have permission to use this command.');
        }
    }
});

// Error handling
client.on('error', (error) => {
    console.error('Discord client error:', error);
});

process.on('unhandledRejection', (error) => {
    console.error('Unhandled promise rejection:', error);
});

// Login to Discord
client.login(CONFIG.BOT_TOKEN);