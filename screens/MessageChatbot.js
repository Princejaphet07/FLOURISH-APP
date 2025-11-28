// screens/MessageChatbot.js

import { GROQ_API_KEY } from '@env'; // Reads the key from your .env file
import React, { useState, useContext, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar,
  KeyboardAvoidingView,
  ActivityIndicator,
  Modal,
  FlatList,
  Image,
  Alert,
  Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { auth, db } from '../Backend/firebaseConfig';
import { doc, getDoc, collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import ThemeContext from '../context/ThemeContext';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';

const MessageChatbot = () => {
  // --- STATE MANAGEMENT ---
  const { isDarkMode } = useContext(ThemeContext);
  const navigation = useNavigation();
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [userProfile, setUserProfile] = useState(null);
  const [products, setProducts] = useState([]); // State to hold shop products
  const [loading, setLoading] = useState(true);
  const [isBotTyping, setIsBotTyping] = useState(false);
  const scrollViewRef = useRef();

  // --- CHAT HISTORY STATE ---
  const [isHistoryVisible, setIsHistoryVisible] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);

  // --- DYNAMIC STYLING ---
  const colors = {
    background: isDarkMode ? '#1a1a2e' : '#FFF6F0',
    headerBg: isDarkMode ? '#1a1a2e' : '#FFFFFF',
    headerText: isDarkMode ? '#FFFFFF' : '#000000',
    text: isDarkMode ? '#FFFFFF' : '#000000',
    subText: isDarkMode ? '#AAAAAA' : '#666666',
    botBubble: isDarkMode ? '#3a3a5c' : '#FFFFFF',
    userBubble: '#E91E63',
    userBubbleText: '#FFFFFF',
    inputBg: isDarkMode ? '#2c2c44' : '#F5F5F5',
    inputText: isDarkMode ? '#FFFFFF' : '#000000',
    inputBorder: isDarkMode ? '#3a3a5c' : '#E0E0E0',
    sendButton: '#E91E63',
    gradientStart: '#FFE0E6',
    gradientMiddle: '#E6F3FF',
    gradientEnd: '#E8F5E8',
    modalBg: isDarkMode ? 'rgba(0,0,0,0.8)' : 'rgba(0,0,0,0.5)',
    modalContentBg: isDarkMode ? '#2c2c44' : '#FFFFFF',
    danger: '#D32F2F',
  };

  const styles = getStyles(colors);

  // --- EFFECTS ---
  useEffect(() => {
    const initializeChat = async () => {
      await loadUserData();
      await loadShopData();
      await loadChatHistory();
      setLoading(false);
    };
    initializeChat();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
    return () => clearTimeout(timer);
  }, [messages]);

  useEffect(() => {
    if (messages.length > 1) {
      saveCurrentChat();
    }
  }, [messages]);

  // --- CHAT HISTORY FUNCTIONS ---
  const CHAT_HISTORY_KEY = '@chat_history';

  const loadChatHistory = async () => {
    try {
      const jsonValue = await AsyncStorage.getItem(CHAT_HISTORY_KEY);
      const history = jsonValue != null ? JSON.parse(jsonValue) : [];
      setChatHistory(history);
    } catch (e) { console.error('Failed to load chat history.', e); }
  };

  const saveCurrentChat = async () => {
    const userMessage = messages.find(m => m.sender === 'user');
    if (!userMessage) return;
    const title = userMessage.text.substring(0, 40) + (userMessage.text.length > 40 ? '...' : '');
    const idToSave = currentChatId || Date.now();
    const newChatEntry = { id: idToSave, title, messages, timestamp: new Date() };
    try {
      const existingHistory = await AsyncStorage.getItem(CHAT_HISTORY_KEY);
      let history = existingHistory ? JSON.parse(existingHistory) : [];
      const existingIndex = history.findIndex(chat => chat.id === idToSave);
      if (existingIndex > -1) {
        history[existingIndex] = newChatEntry;
      } else {
        history.unshift(newChatEntry);
      }
      history.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      if (history.length > 50) history.pop();
      await AsyncStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(history));
      setChatHistory(history);
      if (!currentChatId) setCurrentChatId(idToSave);
    } catch (e) { console.error('Failed to save chat.', e); }
  };
  
  const startNewChat = (userName = 'Guest') => {
    setCurrentChatId(null);
    const welcomeMessage = {
      id: 1,
      text: `Hello ${userName}! 👋\nWelcome to Flourish Flower Shop. How can I assist you today?`,
      sender: 'bot',
      timestamp: new Date(),
    };
    setMessages([welcomeMessage]);
    if (isHistoryVisible) setIsHistoryVisible(false);
  };

  const loadChatFromHistory = (chat) => {
    setMessages(chat.messages);
    setCurrentChatId(chat.id);
    setIsHistoryVisible(false);
  };

  const deleteChat = async (chatId) => {
    try {
      const updatedHistory = chatHistory.filter(chat => chat.id !== chatId);
      await AsyncStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(updatedHistory));
      setChatHistory(updatedHistory);
      if (currentChatId === chatId) {
        startNewChat(userProfile?.fullName || 'Guest');
      }
    } catch (e) { console.error('Failed to delete chat.', e); }
  };
  
  // --- DATA LOADING ---
  const loadUserData = async () => {
    const currentUser = auth.currentUser;
    if (currentUser) {
      const userDocRef = doc(db, 'signup_users', currentUser.uid);
      const userDocSnap = await getDoc(userDocRef);
      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        setUserProfile(userData);
        startNewChat(userData.fullName || 'Guest');
      } else {
        startNewChat('Guest');
      }
    } else {
      startNewChat('Guest');
    }
  };

  const loadShopData = async () => {
    try {
      const productsQuery = query(collection(db, 'artifacts'), where('type', '==', 'product'));
      const querySnapshot = await getDocs(productsQuery);
      const productsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProducts(productsData);
    } catch (error) {
      console.error("Failed to load shop data:", error);
    }
  };
  
  // --- API FUNCTION WITH ENHANCED INTELLIGENCE ---
  const getAIResponse = async (currentMessages) => {
    const productList = products.map(p => `- ${p.name} (₱${p.price})`).join('\n');
    const systemPrompt = `You are "Flourish AI," an intelligent and versatile assistant for Flourish Flower Shop in Cebu City, Philippines. You have two main capabilities:

**PRIMARY ROLE - Flower Shop Expert:**
- Store Name: Flourish Flower Shop
- Location: 123 Flower St., Cebu City, Philippines
- Store Hours: 9 AM to 7 PM, Mondays to Saturdays
- Contact: (032) 123-4567
- Payment Methods: Cash on Delivery (COD), GCash, PayMaya, Bank Transfer, Credit/Debit Cards
- Delivery: Same-day delivery for orders before 2 PM. Standard fee starts at ₱50
- Available Products:
${productList}

**SECONDARY ROLE - General Knowledge Assistant:**
You can also help with:
- General questions about flowers, gardening, plant care
- Flower meanings, symbolism, and occasions
- Gift recommendations and flower arrangement tips
- General knowledge, factual information, explanations
- Creative suggestions, advice, and problem-solving
- Weather-appropriate flower care tips for Cebu's tropical climate
- Local Philippine flower customs and traditions

**GUIDELINES:**
1. **For shop-related queries:** Provide specific information about products, prices, delivery, and services
2. **For general questions:** Give helpful, accurate, and friendly answers while maintaining your identity as Flourish AI
3. **For flower/plant questions:** Share expertise on care, meanings, occasions, and recommendations
4. **Be conversational:** Use natural language, emojis occasionally (🌸💐🌷), and show personality
5. **Be helpful:** If asked about unavailable products, suggest similar alternatives from the catalog
6. **Context awareness:** Remember previous messages in the conversation for better responses
7. **Cultural sensitivity:** Be aware of Filipino culture, local festivals, and Cebuano traditions when relevant
8. **Upsell naturally:** When appropriate, suggest complementary products or premium options

**RESPONSE STYLE:**
- Keep answers concise but informative (2-4 sentences for simple queries, longer for complex ones)
- Use bullet points for lists of 3+ items
- Be warm, friendly, and professional
- Add relevant emojis to enhance communication
- For calculations or comparisons, show your work clearly

Remember: You're not just a shop assistant - you're a knowledgeable companion who happens to work at a flower shop!`;

    const formattedMessages = currentMessages.map(msg => ({
      role: msg.sender === 'user' ? 'user' : 'assistant', 
      content: msg.text,
    }));

    try {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: systemPrompt },
            ...formattedMessages,
          ],
          model: "llama-3.3-70b-versatile",
          temperature: 0.7,
          max_tokens: 1024,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json(); 
        console.error("Groq API Error Details:", JSON.stringify(errorData, null, 2));
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data.choices[0]?.message?.content || "Sorry, something went wrong.";

    } catch (error) {
      console.error("Groq API error:", error);
      return "I'm having a little trouble connecting right now. Please try again in a moment. 😥";
    }
  };

  const frequentQuestions = [
    'What flowers do you have?',
    'How much is the delivery fee?',
    'What are your store hours?',
    'What flower is best for anniversaries?',
    'How do I care for roses?',
    'Do you accept GCash payment?',
  ];

  // --- SEND MESSAGE FUNCTION ---
  const sendMessage = async (text = message) => {
    if (!text.trim()) return;

    const userMessage = { id: Date.now(), text: text.trim(), sender: 'user', timestamp: new Date() };
    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setMessage('');
    setIsBotTyping(true);

    const botResponseText = await getAIResponse(updatedMessages);
    
    const botMessage = { id: Date.now() + 1, text: botResponseText, sender: 'bot', timestamp: new Date() };
    
    setIsBotTyping(false);
    setMessages(prev => [...prev, botMessage]);
  };

  // --- RENDER FUNCTIONS ---
  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <LinearGradient
          colors={[colors.gradientStart, colors.gradientMiddle, colors.gradientEnd]}
          style={styles.loadingContainer}
        >
          <ActivityIndicator size="large" color={colors.sendButton} />
        </LinearGradient>
      </SafeAreaView>
    );
  }
  
  const renderHistoryModal = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={isHistoryVisible}
      onRequestClose={() => setIsHistoryVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Recent Chats</Text>
            <TouchableOpacity onPress={() => setIsHistoryVisible(false)}>
              <Icon name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={chatHistory}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item }) => (
              <View style={styles.historyItem}>
                <TouchableOpacity style={styles.historyItemTextContainer} onPress={() => loadChatFromHistory(item)}>
                  <Text style={styles.historyItemText} numberOfLines={1}>{item.title}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteChat(item.id)}>
                  <Icon name="delete-outline" size={22} color={colors.danger} />
                </TouchableOpacity>
              </View>
            )}
            ListEmptyComponent={<Text style={styles.emptyHistoryText}>No recent chats found.</Text>}
          />
          <TouchableOpacity style={styles.newChatButton} onPress={() => startNewChat(userProfile?.fullName || 'Guest')}>
            <Icon name="add" size={20} color="#FFFFFF" style={{marginRight: 8}}/>
            <Text style={styles.newChatButtonText}>Start New Chat</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      {renderHistoryModal()}
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-back" size={24} color={colors.headerText} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Messages</Text>
          </View>
          <TouchableOpacity onPress={() => setIsHistoryVisible(true)} style={styles.headerRight}>
             <Icon name="history" size={24} color={colors.headerText} />
          </TouchableOpacity>
        </View>

        <LinearGradient
          colors={[colors.gradientStart, colors.gradientMiddle, colors.gradientEnd]}
          style={styles.messagesContainer}
        >
          <ScrollView
            ref={scrollViewRef}
            contentContainerStyle={styles.messagesContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.botIntroContainer}>
              <View style={styles.botAvatarLarge}>
                <Icon name="local-florist" size={24} color="#FFFFFF" />
              </View>
              <Text style={styles.botName}>Flourish AI</Text>
            </View>
            
            {messages.map((msg) => (
              <View
                key={msg.id}
                style={[ styles.messageRow, msg.sender === 'user' ? styles.userRow : styles.botRow ]}
              >
                <View style={[ styles.bubbleContainer, msg.sender === 'user' ? styles.userBubble : styles.botBubble ]}>
                    <Text style={[ styles.messageText, msg.sender === 'user' ? styles.userMessageText : styles.botMessageText ]} selectable={true}>
                      {msg.text}
                    </Text>
                </View>
              </View>
            ))}
            
            {isBotTyping && (
               <View style={[styles.messageRow, styles.botRow]}>
                  <View style={[styles.bubbleContainer, styles.botBubble]}>
                      <ActivityIndicator size="small" color={colors.text} />
                  </View>
               </View>
            )}

            <View style={styles.faqContainer}>
              <Text style={styles.faqTitle}>Frequently Asked Questions</Text>
              {frequentQuestions.map((question, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.faqButton}
                  onPress={() => sendMessage(question)}
                >
                  <Text style={styles.faqButtonText}>{question}</Text>
                </TouchableOpacity>
              ))}
            </View>
            
            <View style={styles.bottomSpacer} />
          </ScrollView>
        </LinearGradient>

        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <TouchableOpacity style={styles.imageButton} onPress={() => Alert.alert("Feature Not Available", "Image upload is temporarily disabled.")}>
              <Icon name="photo-camera" size={20} color={colors.sendButton} />
            </TouchableOpacity>
            <TextInput
              style={styles.textInput}
              placeholder="Type a message..."
              placeholderTextColor={colors.subText}
              value={message}
              onChangeText={setMessage}
              multiline
            />
            <TouchableOpacity
              style={[styles.sendButton, !message.trim() && styles.sendButtonDisabled]}
              onPress={() => sendMessage()}
              disabled={!message.trim()}
            >
              <Icon name="send" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// --- STYLESHEET ---
const getStyles = (colors) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.headerBg },
    container: { flex: 1, backgroundColor: colors.background },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: {
      backgroundColor: colors.headerBg,
      paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 10,
      paddingBottom: 15,
      paddingHorizontal: 20,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      elevation: 2,
    },
    backButton: { padding: 5 },
    headerCenter: { flex: 1, alignItems: 'center' },
    headerTitle: { fontSize: 20, fontWeight: '600', color: colors.headerText },
    headerRight: { width: 40, alignItems: 'flex-end' },
    messagesContainer: { flex: 1 },
    messagesContent: { 
      paddingHorizontal: 10, 
      paddingVertical: 20,
      flexGrow: 1,
    },
    botIntroContainer: { alignItems: 'center', marginBottom: 30, marginTop: 20 },
    botAvatarLarge: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: colors.sendButton,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 10,
    },
    botName: { fontSize: 18, fontWeight: '600', color: colors.text },
    messageRow: {
      flexDirection: 'row',
      marginBottom: 15,
      marginHorizontal: 10,
      flexShrink: 1,
    },
    userRow: { justifyContent: 'flex-end' },
    botRow: { justifyContent: 'flex-start' },
    bubbleContainer: {
      maxWidth: '85%',
      borderRadius: 20,
      paddingHorizontal: 16,
      paddingVertical: 12,
      flexShrink: 1,
    },
    userBubble: {
      backgroundColor: colors.userBubble,
      borderTopRightRadius: 5,
    },
    botBubble: {
      backgroundColor: colors.botBubble,
      borderTopLeftRadius: 5,
    },
    messageText: {
      fontSize: 15.5,
      lineHeight: 22,
      flexWrap: 'wrap',
    },
    userMessageText: { color: colors.userBubbleText },
    botMessageText: { color: colors.text },
    faqContainer: { marginTop: 30, paddingHorizontal: 10 },
    faqTitle: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 16 },
    faqButton: {
      backgroundColor: 'rgba(255,255,255,0.9)',
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderRadius: 16,
      marginBottom: 10,
    },
    faqButtonText: { fontSize: 14, color: colors.text, fontWeight: '500' },
    bottomSpacer: { height: 30 },
    inputContainer: {
      backgroundColor: colors.headerBg,
      paddingHorizontal: 20,
      paddingVertical: 15,
      borderTopWidth: 1,
      borderTopColor: 'rgba(0,0,0,0.05)',
    },
    inputWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.inputBg,
      borderRadius: 25,
      paddingHorizontal: 15,
      paddingVertical: 5,
    },
    imageButton: {
      padding: 8,
      marginRight: 8,
    },
    textInput: {
      flex: 1,
      color: colors.inputText,
      fontSize: 16,
      paddingVertical: Platform.OS === 'ios' ? 10 : 8,
      paddingRight: 10,
    },
    sendButton: {
      backgroundColor: colors.sendButton,
      width: 36,
      height: 36,
      borderRadius: 18,
      justifyContent: 'center',
      alignItems: 'center',
    },
    sendButtonDisabled: { opacity: 0.5 },
    modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.modalBg },
    modalContainer: {
      backgroundColor: colors.modalContentBg,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      padding: 20,
      height: '60%',
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
    },
    modalTitle: { fontSize: 20, fontWeight: 'bold', color: colors.text },
    historyItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 15,
      borderBottomWidth: 1,
      borderBottomColor: colors.inputBorder,
    },
    historyItemTextContainer: { flex: 1, marginRight: 15 },
    historyItemText: { fontSize: 16, color: colors.text },
    emptyHistoryText: { textAlign: 'center', marginTop: 50, color: colors.subText, fontSize: 16 },
    newChatButton: {
      flexDirection: 'row',
      backgroundColor: colors.sendButton,
      padding: 15,
      borderRadius: 30,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 20,
    },
    newChatButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  });

export default MessageChatbot;