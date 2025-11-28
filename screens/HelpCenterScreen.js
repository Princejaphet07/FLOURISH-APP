// screens/HelpCenterScreen.js

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  LayoutAnimation,
  Platform,
  UIManager,
  TextInput,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme } from '../context/ThemeContext'; // Assuming you have this context

// Enable LayoutAnimation for Android
if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

const FAQ_DATA = [
  {
    category: 'Account Management',
    icon: 'account-circle-outline',
    questions: [
      {
        question: 'How do I reset my password?',
        answer: 'You can reset your password by going to the login screen and tapping on "Forgot Password". Follow the instructions sent to your email to create a new one.',
      },
      {
        question: 'How can I update my profile information?',
        answer: 'Navigate to the Settings screen, then tap on "Edit Profile". You can update your name, email, and other personal details there.',
      },
       {
        question: 'Is my personal information secure?',
        answer: 'Yes, we take data security very seriously. All your data is encrypted and stored securely. Please refer to our Privacy Policy for more details.',
      },
    ],
  },
  {
    category: 'Orders & Payments',
    icon: 'credit-card-outline',
    questions: [
      {
        question: 'What payment methods do you accept?',
        answer: 'We accept major credit cards (Visa, MasterCard, American Express) and PayPal. We are working on adding more payment options soon.',
      },
      {
        question: 'How can I track my order?',
        answer: 'Once your order is shipped, you will receive an email with a tracking number. You can also find your order status in the "My Orders" section of the app.',
      },
      {
        question: 'Can I cancel my order?',
        answer: 'You can cancel your order within 30 minutes of placing it. Go to "My Orders", select the order you wish to cancel, and tap the "Cancel Order" button. If the option is not available, it means the order is already being processed.',
      }
    ],
  },
  {
    category: 'App Features',
    icon: 'cellphone-cog',
    questions: [
        {
            question: 'How do I turn on dark mode?',
            answer: 'Go to the Settings screen. You will find a "Theme" option with a toggle switch to enable or disable dark mode.'
        },
        {
            question: 'How does the chatbot work?',
            answer: 'Our chatbot is available 24/7 to assist you with common queries. You can access it by tapping the chat icon. For complex issues, it can connect you to a live agent during business hours.'
        }
    ]
  }
];

const FaqItem = ({ question, answer, isDarkMode, theme }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExpanded(!isExpanded);
  };

  const styles = getStyles(isDarkMode, theme);

  return (
    <View style={styles.faqContainer}>
      <TouchableOpacity style={styles.questionButton} onPress={toggleExpand}>
        <Text style={styles.questionText}>{question}</Text>
        <Icon name={isExpanded ? 'chevron-up' : 'chevron-down'} size={24} color={theme.colors.textSecondary} />
      </TouchableOpacity>
      {isExpanded && (
        <View style={styles.answerContainer}>
          <Text style={styles.answerText}>{answer}</Text>
        </View>
      )}
    </View>
  );
};

const HelpCenterScreen = ({ navigation }) => {
  const { isDarkMode, theme } = useTheme();
  const styles = getStyles(isDarkMode, theme);

  const [searchQuery, setSearchQuery] = useState('');
  const [filteredData, setFilteredData] = useState(FAQ_DATA);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredData(FAQ_DATA);
      return;
    }

    const lowercasedQuery = searchQuery.toLowerCase();
    const filtered = FAQ_DATA.map(section => {
      const filteredQuestions = section.questions.filter(
        faq =>
          faq.question.toLowerCase().includes(lowercasedQuery) ||
          faq.answer.toLowerCase().includes(lowercasedQuery)
      );
      return { ...section, questions: filteredQuestions };
    }).filter(section => section.questions.length > 0);

    setFilteredData(filtered);
  }, [searchQuery]);
  
  const totalFaqs = FAQ_DATA.reduce((sum, section) => sum + section.questions.length, 0);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
              <Icon name="arrow-left" size={28} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.title}>Help Center</Text>
          <View style={{width: 28}} /> 
      </View>
      
      <ScrollView 
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.searchContainer}>
          <Icon name="magnify" size={22} color={theme.colors.textSecondary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search for questions..."
            placeholderTextColor={theme.colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Icon name="close-circle" size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {filteredData.length > 0 ? (
          filteredData.map((section, index) => (
            <View key={index} style={styles.section}>
              <View style={styles.sectionHeader}>
                <Icon name={section.icon} size={22} color={theme.colors.primary} />
                <Text style={styles.sectionTitle}>{section.category}</Text>
              </View>
              {section.questions.map((faq, qIndex) => (
                <FaqItem 
                  key={qIndex} 
                  question={faq.question} 
                  answer={faq.answer} 
                  isDarkMode={isDarkMode}
                  theme={theme}
                />
              ))}
            </View>
          ))
        ) : (
          <View style={styles.noResultsContainer}>
            <Icon name="comment-question-outline" size={60} color={theme.colors.textSecondary} />
            <Text style={styles.noResultsTitle}>No results found</Text>
            <Text style={styles.noResultsText}>
              Sorry, we couldn't find any answers for "{searchQuery}". Please try different keywords.
            </Text>
          </View>
        )}
        
        <View style={styles.contactCard}>
            <Icon name="chat-question-outline" size={32} color={theme.colors.primary} />
            <View style={styles.contactTextContainer}>
                <Text style={styles.contactTitle}>Still need help?</Text>
                <Text style={styles.contactSubtitle}>Can't find the answer you are looking for?</Text>
            </View>
            <TouchableOpacity 
              style={styles.contactButton} 
              onPress={() => navigation.navigate('MessageChatbot')}
            >
                <Text style={styles.contactButtonText}>Contact Us</Text>
            </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const getStyles = (isDarkMode, theme) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: isDarkMode ? '#1a1a2e' : '#F7E9E9',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 20 : 10,
    paddingBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  container: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    borderRadius: 12,
    paddingHorizontal: 15,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: isDarkMode ? '#444' : '#E0E0E0',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    height: 50,
    color: theme.colors.text,
    fontSize: 16,
  },
  section: {
    marginBottom: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    paddingHorizontal: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
    marginLeft: 10,
  },
  faqContainer: {
    backgroundColor: theme.colors.card,
    borderRadius: 10,
    marginBottom: 12,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    overflow: 'hidden',
  },
  questionButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
  },
  questionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: theme.colors.text,
    marginRight: 10,
  },
  answerContainer: {
    paddingHorizontal: 15,
    paddingBottom: 15,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: isDarkMode ? '#3a3a5a' : '#f0f0f0',
  },
  answerText: {
    fontSize: 15,
    color: theme.colors.textSecondary,
    lineHeight: 22,
  },
  noResultsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  noResultsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: 20,
    marginBottom: 10,
  },
  noResultsText: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 30,
    lineHeight: 22,
  },
  contactCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 12,
    padding: 20,
    marginTop: 20,
    alignItems: 'center',
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  contactTextContainer: {
    marginVertical: 15,
    alignItems: 'center',
  },
  contactTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  contactSubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  contactButton: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 25,
  },
  contactButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default HelpCenterScreen;

 