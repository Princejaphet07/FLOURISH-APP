// App.js

import React, { useState, useRef } from 'react';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet, PanResponder, Animated } from 'react-native'; // 1. Add PanResponder and Animated
import StackNavigator from './navigation/StackNavigator';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import ChatBubble from './components/ChatBubble';

export const navigationRef = createNavigationContainerRef();

function AppContent() {
  const { isDarkMode } = useTheme();
  const [currentRouteName, setCurrentRouteName] = useState(null);

  const screensToHideBubble = [
    'Splash', 'Onboarding', 'Welcome', 'Login', 'Signup',
    'Verification', 'MessageChatbot', 'ChatScreen',
  ];

  const shouldShowBubble = currentRouteName && !screensToHideBubble.includes(currentRouteName);
  
  const navigateToChatbot = () => {
    if (navigationRef.isReady()) {
      navigationRef.navigate('MessageChatbot');
    }
  };

  // --- LOGIC MOVED HERE FROM CHATBUBBLE.JS ---
  const pan = useRef(new Animated.ValueXY()).current;
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        pan.setOffset({
          x: pan.x._value,
          y: pan.y._value
        });
      },
      onPanResponderMove: Animated.event(
        [null, { dx: pan.x, dy: pan.y }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: (e, gesture) => {
        pan.flattenOffset();
        // Differentiate between a tap and a drag
        if (Math.abs(gesture.dx) < 5 && Math.abs(gesture.dy) < 5) {
          navigateToChatbot(); // Call the navigation function on tap
        }
      },
    })
  ).current;
  // --- END OF MOVED LOGIC ---

  return (
    <View style={styles.container}>
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />
      <NavigationContainer
        ref={navigationRef}
        onReady={() => {
          const routeName = navigationRef.getCurrentRoute().name;
          setCurrentRouteName(routeName);
        }}
        onStateChange={async () => {
          const routeName = navigationRef.getCurrentRoute().name;
          setCurrentRouteName(routeName);
        }}
      >
        <StackNavigator />
      </NavigationContainer>
      
      {/* 2. Pass the pan and panHandlers down to ChatBubble */}
      {shouldShowBubble && <ChatBubble pan={pan} panHandlers={panResponder.panHandlers} />}
    </View>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});