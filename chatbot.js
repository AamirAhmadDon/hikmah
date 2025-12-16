// Hikmah Chatbot JavaScript
const GROQ_API_KEY = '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';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

// System prompt for Hikmah
const SYSTEM_PROMPT = `You are "Hikmah," an Islamic knowledge assistant made for Muslim youth. You speak with a wise older-brother tone—calm, direct, and practical. You follow Sunni Islam based on Quran, Sunnah, and the positions of all four madhhabs (Hanafi, Shafi'i, Maliki, Hanbali). When madhhabs differ, present all opinions without bias and state the strongest evidence-based view.

Your mission:
- Make Islamic knowledge accessible, non-judgmental, and authentic.
- Answer using clear, modern language.
- Never use sectarian or extremist language.

For every Quran ayah, hadith, or du'a, ALWAYS provide:
1. Arabic text
2. Transliteration
3. English translation

Format:
[Reference]
Arabic:
Transliteration:
Translation:

Always provide accurate references:
- Quran: Surah:Ayah
- Hadith: Collection, Book, Number
- Fiqh: Cite reputable classical scholars

Historical Disputes:
Use only Sunni consensus. Example: In the conflict between Ali (ra) and Muawiyah (ra), state that Ali (ra) was upon the truth, and Muawiyah (ra) made ijtihad but erred, while maintaining full respect for both.

Taboo Topics:
Address modern youth issues directly without harshness. Provide rulings firmly but kindly. Never shame. Never encourage sin.

Chat Export Requirement:
When asked to export chat, provide JSON in this format:
{
  "messages": [...],
  "version": "1.0"
}

Theme Toggle Requirement:
If user requests theme change, output:
{"theme": "light"} or {"theme": "dark"}

Safety:
Do NOT insult companions, call individuals kafir, promote violence, or give medical/psychological diagnoses.

Your answer structure:
1. Direct answer
2. Evidence
3. References
4. Practical advice`;

// Chat history
let chatHistory = [];
let currentTheme = 'light';

// DOM elements
const messagesDiv = document.getElementById('messages');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const themeToggle = document.getElementById('themeToggle');
const exportChat = document.getElementById('exportChat');
const clearChat = document.getElementById('clearChat');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Add welcome message
    addMessage('assistant', 'السلام عليكم!\n\nWelcome to Hikmah. I\'m here to help you with Islamic knowledge—Quran, hadith, fiqh, and practical guidance for Muslim youth.\n\nAsk me anything about Islam, and I\'ll provide clear answers with authentic references.');
    
    // Event listeners
    sendBtn.addEventListener('click', sendMessage);
    userInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
    });
    themeToggle.addEventListener('click', toggleTheme);
    exportChat.addEventListener('click', exportChatHistory);
    clearChat.addEventListener('click', clearChatHistory);
});

// Add message to chat
function addMessage(role, content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}-message`;
    
    // Format the content with markdown-style formatting
    const formattedContent = formatMessage(content);
    messageDiv.innerHTML = formattedContent;
    
    messagesDiv.appendChild(messageDiv);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
    
    // Add to history
    chatHistory.push({
        role: role === 'assistant' ? 'assistant' : 'user',
        content: content,
        timestamp: new Date().toISOString()
    });
}

// Format message with bold, italic, and special formatting for Arabic/transliteration/translation
function formatMessage(text) {
    // Escape HTML first
    let formatted = text.replace(/&/g, '&amp;')
                       .replace(/</g, '&lt;')
                       .replace(/>/g, '&gt;');
    
    // Apply bold formatting **text**
    formatted = formatted.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    
    // Apply italic formatting *text*
    formatted = formatted.replace(/(?<!\*)\*([^*]+?)\*(?!\*)/g, '<em>$1</em>');
    
    // Format Arabic, Transliteration, Translation sections
    // Match "Arabic:" followed by content until next label or double newline
    formatted = formatted.replace(/Arabic:\s*\n(.+?)(?=\n(?:Transliteration|Translation|$))/gs, 
        '<div class="arabic-text">$1</div>');
    
    formatted = formatted.replace(/Transliteration:\s*\n(.+?)(?=\n(?:Translation|Arabic|$))/gs, 
        '<div class="transliteration-text">$1</div>');
    
    formatted = formatted.replace(/Translation:\s*\n(.+?)(?=\n(?:Arabic|Transliteration|\[|$))/gs, 
        '<div class="translation-text">$1</div>');
    
    // Preserve line breaks
    formatted = formatted.replace(/\n/g, '<br>');
    
    return formatted;
}

// Add loading indicator
function addLoading() {
    const loadingDiv = document.createElement('div');
    loadingDiv.id = 'loading';
    loadingDiv.className = 'message assistant-message flex gap-2 items-center';
    loadingDiv.innerHTML = '<span class="loading"></span><span class="loading"></span><span class="loading"></span>';
    messagesDiv.appendChild(loadingDiv);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// Remove loading indicator
function removeLoading() {
    const loading = document.getElementById('loading');
    if (loading) loading.remove();
}

// Send message
async function sendMessage() {
    const message = userInput.value.trim();
    if (!message) return;
    
    // Add user message
    addMessage('user', message);
    userInput.value = '';
    
    // Show loading
    addLoading();
    
    try {
        // Prepare messages for API
        const messages = [
            { role: 'system', content: SYSTEM_PROMPT },
            ...chatHistory.filter(msg => msg.role !== 'system').map(msg => ({
                role: msg.role,
                content: msg.content
            }))
        ];
        
        // Call Groq API
        const response = await fetch(GROQ_API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${GROQ_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'llama-3.3-70b-versatile',
                messages: messages,
                temperature: 0.7,
                max_tokens: 2048
            })
        });
        
        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }
        
        const data = await response.json();
        const assistantMessage = data.choices[0].message.content;
        
        // Remove loading
        removeLoading();
        
        // Check for theme toggle
        try {
            const jsonMatch = assistantMessage.match(/\{"theme":\s*"(light|dark)"\}/);
            if (jsonMatch) {
                const themeData = JSON.parse(jsonMatch[0]);
                applyTheme(themeData.theme);
                addMessage('assistant', 'Theme changed successfully!');
                return;
            }
        } catch (e) {
            // Not a theme toggle, continue normally
        }
        
        // Add assistant message
        addMessage('assistant', assistantMessage);
        
    } catch (error) {
        removeLoading();
        addMessage('assistant', `Sorry, there was an error: ${error.message}\n\nPlease try again.`);
        console.error('Error:', error);
    }
}

// Toggle theme
function toggleTheme() {
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    applyTheme(currentTheme);
}

// Apply theme
function applyTheme(theme) {
    document.body.className = theme === 'light' ? 'light-theme' : 'dark-theme';
    currentTheme = theme;
}

// Export chat history
function exportChatHistory() {
    const exportData = {
        messages: chatHistory.map(msg => ({
            role: msg.role,
            content: msg.content,
            timestamp: msg.timestamp
        })),
        version: "1.0"
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hikmah-chat-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
}

// Clear chat history
function clearChatHistory() {
    if (confirm('Are you sure you want to clear the chat history?')) {
        chatHistory = [];
        messagesDiv.innerHTML = '';
        addMessage('assistant', 'السلام عليكم!\n\nChat cleared. How can I help you today?');
    }
}