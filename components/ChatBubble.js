// components/ChatBubble.js

import React from 'react';
import { StyleSheet, View, Animated } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const ChatBubble = ({ pan, panHandlers }) => {

  const animatedStyle = {
    transform: pan.getTranslateTransform(),
  };

  return (
    <Animated.View
      style={[styles.container, animatedStyle]}
      {...panHandlers}
    >
      <View style={styles.bubble}>
        {/* Gibag-o ang size sa icon gikan sa 30 ngadto sa 26 */}
        <Icon name="flower-outline" size={26} color="#FFFFFF" />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 80,
    right: 20,
    zIndex: 1001,
  },
  bubble: {
    backgroundColor: '#D81B60',
    // --- MGA KAUSABAN SA SIZE ---
    width: 50,          // gikan sa 60
    height: 50,         // gikan sa 60
    borderRadius: 25,   // gikan sa 30 (para lingin gihapon)
    // ----------------------------
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
});

export default ChatBubble;